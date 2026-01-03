const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Subject = require('../models/Subject');
const { authenticate, authorize, auditLog } = require('../middleware/auth');

// Mark Attendance (Teacher Only) - REAL-TIME
router.post('/mark', authenticate, authorize('teacher'), auditLog('MARK_ATTENDANCE', 'ATTENDANCE'), async (req, res) => {
  try {
    const { students, subject, period, date } = req.body;
    const io = req.app.get('io');

    const attendanceRecords = [];

    for (const studentData of students) {
      // Check if already marked
      const existing = await Attendance.findOne({
        student: studentData.studentId,
        subject,
        date: new Date(date),
        period
      });

      if (existing) {
        existing.status = studentData.status;
        existing.remarks = studentData.remarks;
        await existing.save();
        attendanceRecords.push(existing);
      } else {
        const attendance = await Attendance.create({
          student: studentData.studentId,
          subject,
          teacher: req.user._id,
          date: new Date(date),
          status: studentData.status,
          period,
          remarks: studentData.remarks,
          department: req.user.department,
          year: req.user.year,
          semester: req.user.semester
        });
        attendanceRecords.push(attendance);
      }

      // REAL-TIME: Emit to student
      io.to(`student-${studentData.studentId}`).emit('attendance-marked', {
        attendance: attendanceRecords[attendanceRecords.length - 1],
        subject,
        date,
        status: studentData.status
      });
    }

    res.json({
      success: true,
      message: 'Attendance marked successfully',
      data: attendanceRecords
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Lock Attendance (Teacher)
router.put('/lock/:date/:subject/:period', authenticate, authorize('teacher'), async (req, res) => {
  try {
    await Attendance.updateMany(
      {
        teacher: req.user._id,
        subject: req.params.subject,
        date: new Date(req.params.date),
        period: req.params.period
      },
      {
        isLocked: true,
        lockedAt: new Date()
      }
    );

    res.json({ success: true, message: 'Attendance locked' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Student Attendance (Student View)
router.get('/student', authenticate, authorize('student'), async (req, res) => {
  try {
    const { startDate, endDate, subject } = req.query;

    const query = {
      student: req.user._id
    };

    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    if (subject) query.subject = subject;

    const attendance = await Attendance.find(query)
      .populate('subject', 'name code')
      .populate('teacher', 'name')
      .sort({ date: -1 });

    // Calculate percentage
    const total = attendance.length;
    const present = attendance.filter(a => a.status === 'present').length;
    const percentage = total > 0 ? (present / total) * 100 : 0;

    res.json({
      success: true,
      data: attendance,
      stats: {
        total,
        present,
        absent: attendance.filter(a => a.status === 'absent').length,
        late: attendance.filter(a => a.status === 'late').length,
        percentage: percentage.toFixed(2)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Class Attendance (Teacher View)
router.get('/class/:department/:year/:semester', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { department, year, semester } = req.params;
    const { date, subject } = req.query;

    const students = await User.find({
      role: 'student',
      department,
      year: parseInt(year),
      semester: parseInt(semester),
      isActive: true
    }).select('name rollNo email');

    const attendanceData = [];

    for (const student of students) {
      const query = {
        student: student._id,
        date: date ? new Date(date) : new Date()
      };

      if (subject) query.subject = subject;

      const attendance = await Attendance.findOne(query).populate('subject');

      attendanceData.push({
        student: {
          id: student._id,
          name: student.name,
          rollNo: student.rollNo
        },
        attendance: attendance || null
      });
    }

    res.json({ success: true, data: attendanceData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Attendance Statistics (Admin/Teacher)
router.get('/stats', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { department, year, semester, startDate, endDate } = req.query;

    const matchQuery = {};

    if (department) matchQuery.department = mongoose.Types.ObjectId(department);
    if (year) matchQuery.year = parseInt(year);
    if (semester) matchQuery.semester = parseInt(semester);
    if (startDate && endDate) {
      matchQuery.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const stats = await Attendance.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const total = stats.reduce((sum, s) => sum + s.count, 0);
    const formattedStats = {
      total,
      present: stats.find(s => s._id === 'present')?.count || 0,
      absent: stats.find(s => s._id === 'absent')?.count || 0,
      late: stats.find(s => s._id === 'late')?.count || 0
    };

    formattedStats.percentage = total > 0
      ? ((formattedStats.present / total) * 100).toFixed(2)
      : 0;

    res.json({ success: true, data: formattedStats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Check 75% Eligibility
router.get('/eligibility/:studentId', authenticate, async (req, res) => {
  try {
    const { studentId } = req.params;
    const subjects = await Subject.find({
      department: req.user.department,
      year: req.user.year,
      semester: req.user.semester
    });

    const eligibility = [];

    for (const subject of subjects) {
      const attendance = await Attendance.find({
        student: studentId,
        subject: subject._id
      });

      const total = attendance.length;
      const present = attendance.filter(a => a.status === 'present').length;
      const percentage = total > 0 ? (present / total) * 100 : 0;

      eligibility.push({
        subject: subject.name,
        percentage: percentage.toFixed(2),
        isEligible: percentage >= 75,
        total,
        present
      });
    }

    res.json({ success: true, data: eligibility });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;