const express = require('express');
const router = express.Router();
const Notice = require('../models/Notice');
const { authenticate, authorize, auditLog } = require('../middleware/auth');

// Create Notice (Admin/Teacher) - REAL-TIME
router.post('/', authenticate, authorize('admin', 'teacher'), auditLog('CREATE_NOTICE', 'NOTICE'), async (req, res) => {
  try {
    const { title, content, audience, priority, expiryDate, attachments } = req.body;
    const io = req.app.get('io');

    const notice = await Notice.create({
      title,
      content,
      createdBy: req.user._id,
      audience,
      priority,
      expiryDate,
      attachments
    });

    // REAL-TIME: Broadcast to target audience
    let room = 'all';
    if (audience.type === 'department') {
      room = `department-${audience.department}`;
    } else if (audience.type === 'year') {
      room = `year-${audience.year}`;
    } else if (audience.type === 'role') {
      room = `role-${audience.role}`;
    }

    io.to(room).emit('new-notice', {
      notice: await notice.populate('createdBy', 'name role'),
      timestamp: new Date()
    });

    res.status(201).json({
      success: true,
      message: 'Notice created and sent',
      data: notice
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get All Notices (Filtered by user)
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 10, priority } = req.query;

    const query = { isActive: true };

    // Filter by audience
    query.$or = [
      { 'audience.type': 'all' },
      { 'audience.department': req.user.department, 'audience.type': 'department' },
      { 'audience.year': req.user.year, 'audience.type': 'year' },
      { 'audience.role': req.user.role, 'audience.type': 'role' }
    ];

    if (priority) query.priority = priority;

    // Filter out expired notices
    query.$or.push({ expiryDate: { $gt: new Date() } }, { expiryDate: null });

    const notices = await Notice.find(query)
      .populate('createdBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Notice.countDocuments(query);

    // Mark unread count
    const unreadCount = notices.filter(n => 
      !n.readBy.some(r => r.user.toString() === req.user._id.toString())
    ).length;

    res.json({
      success: true,
      data: notices,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      unreadCount
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Single Notice
router.get('/:id', authenticate, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id)
      .populate('createdBy', 'name email role');

    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }

    res.json({ success: true, data: notice });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Mark Notice as Read
router.put('/:id/read', authenticate, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);

    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }

    // Check if already read
    const alreadyRead = notice.readBy.some(r => 
      r.user.toString() === req.user._id.toString()
    );

    if (!alreadyRead) {
      notice.readBy.push({
        user: req.user._id,
        readAt: new Date()
      });
      await notice.save();
    }

    res.json({ success: true, message: 'Notice marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update Notice (Admin/Teacher)
router.put('/:id', authenticate, authorize('admin', 'teacher'), auditLog('UPDATE_NOTICE', 'NOTICE'), async (req, res) => {
  try {
    const { title, content, priority, expiryDate, isActive } = req.body;

    const notice = await Notice.findByIdAndUpdate(
      req.params.id,
      { title, content, priority, expiryDate, isActive },
      { new: true, runValidators: true }
    );

    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }

    res.json({ success: true, message: 'Notice updated', data: notice });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete Notice (Admin only)
router.delete('/:id', authenticate, authorize('admin'), auditLog('DELETE_NOTICE', 'NOTICE'), async (req, res) => {
  try {
    const notice = await Notice.findByIdAndDelete(req.params.id);

    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }

    res.json({ success: true, message: 'Notice deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Notice Statistics (Admin)
router.get('/stats/overview', authenticate, authorize('admin'), async (req, res) => {
  try {
    const total = await Notice.countDocuments({ isActive: true });
    const byPriority = await Notice.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    const readStats = await Notice.aggregate([
      { $match: { isActive: true } },
      {
        $project: {
          title: 1,
          totalReads: { $size: '$readBy' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        total,
        byPriority,
        readStats
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;