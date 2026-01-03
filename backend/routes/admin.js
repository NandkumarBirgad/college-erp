const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Department = require('../models/Department');
const { authenticate, authorize, auditLog } = require('../middleware/auth');

// Get All Users (Paginated)
router.get('/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20, role, department, search } = req.query;

    const query = {};
    if (role) query.role = role;
    if (department) query.department = department;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { rollNo: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .populate('department', 'name code')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await User.countDocuments(query);

    res.json({
      success: true,
      data: users,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalUsers: count
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Single User
router.get('/users/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('department')
      .populate('subjects');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create User (Student/Teacher)
router.post('/users', authenticate, authorize('admin'), auditLog('CREATE_USER', 'ADMIN'), async (req, res) => {
  try {
    const { name, email, password, role, department, year, semester, rollNo, phone } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Check rollNo for students
    if (role === 'student') {
      const existingRoll = await User.findOne({ rollNo });
      if (existingRoll) {
        return res.status(400).json({ success: false, message: 'Roll number already exists' });
      }
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      department,
      year,
      semester,
      rollNo,
      phone
    });

    // Send welcome email
    const { sendEmail, emailTemplates } = require('../utils/email');
    await sendEmail({
      to: email,
      subject: 'Welcome to College ERP',
      html: `
        <h2>Welcome ${name}!</h2>
        <p>Your account has been created successfully.</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Role:</strong> ${role}</p>
        <p>Please login to access the system.</p>
      `
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { ...user.toObject(), password: undefined }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update User
router.put('/users/:id', authenticate, authorize('admin'), auditLog('UPDATE_USER', 'ADMIN'), async (req, res) => {
  try {
    const { name, email, department, year, semester, phone, isActive } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, department, year, semester, phone, isActive },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, message: 'User updated', data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete User (Soft delete - deactivate)
router.delete('/users/:id', authenticate, authorize('admin'), auditLog('DELETE_USER', 'ADMIN'), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, message: 'User deactivated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Bulk Upload Students (CSV)
router.post('/users/bulk-upload', authenticate, authorize('admin'), auditLog('BULK_UPLOAD_USERS', 'ADMIN'), async (req, res) => {
  try {
    const { students } = req.body; // Array of student objects

    const results = {
      success: [],
      failed: []
    };

    for (const studentData of students) {
      try {
        const user = await User.create(studentData);
        results.success.push({ rollNo: studentData.rollNo, name: studentData.name });
      } catch (error) {
        results.failed.push({
          rollNo: studentData.rollNo,
          name: studentData.name,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      message: `Uploaded ${results.success.length} students successfully`,
      data: results
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Department Management
router.get('/departments', authenticate, authorize('admin'), async (req, res) => {
  try {
    const departments = await Department.find({ isActive: true })
      .populate('hod', 'name email');

    res.json({ success: true, data: departments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/departments', authenticate, authorize('admin'), auditLog('CREATE_DEPARTMENT', 'ADMIN'), async (req, res) => {
  try {
    const { name, code, hod, description } = req.body;

    const department = await Department.create({
      name,
      code,
      hod,
      description
    });

    res.status(201).json({ success: true, data: department });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/departments/:id', authenticate, authorize('admin'), auditLog('UPDATE_DEPARTMENT', 'ADMIN'), async (req, res) => {
  try {
    const department = await Department.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    res.json({ success: true, data: department });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// System Settings
router.get('/settings', authenticate, authorize('admin'), async (req, res) => {
  try {
    const settings = {
      academicYear: '2025-2026',
      currentSemester: 5,
      attendanceThreshold: 75,
      lateFinePerDay: 50,
      examSchedulePublished: true
    };

    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;