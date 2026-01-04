const express = require('express');
const mongoose = require('mongoose');
const studentRouter = express.Router();
const Attendance = require('../models/Attendance');
const Fees = require('../models/Fees');
const Notice = require('../models/Notice');
const Result = require('../models/Result');
const LeaveRequest = require('../models/LeaveRequest');
const { authenticate, authorize, auditLog } = require('../middleware/auth');

// Get Student Dashboard Data
studentRouter.get('/dashboard', authenticate, authorize('student'), async (req, res) => {
  try {
    // Recent attendance (last 10 records)
    const recentAttendance = await Attendance.find({ student: req.user._id })
      .populate('subject', 'name code')
      .sort({ date: -1 })
      .limit(10);

    // Attendance percentage (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const attendanceStats = await Attendance.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(req.user._id),
          date: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const total = attendanceStats.reduce((sum, s) => sum + s.count, 0);
    const present = attendanceStats.find(s => s._id === 'present')?.count || 0;
    const attendancePercentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    // Pending fees
    const fees = await Fees.findOne({
      student: req.user._id,
      academicYear: '2025-2026'
    });

    // Unread notices
    const unreadNotices = await Notice.countDocuments({
      isActive: true,
      'readBy.user': { $ne: req.user._id },
      $or: [
        { 'audience.type': 'all' },
        { 'audience.department': req.user.department, 'audience.type': 'department' },
        { 'audience.year': req.user.year, 'audience.type': 'year' }
      ]
    });

    // Latest results
    const latestResults = await Result.find({ student: req.user._id })
      .populate('exam')
      .populate('subject', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    // Calculate CGPA
    const allResults = await Result.find({ student: req.user._id });
    const gradePoints = { 'A+': 10, 'A': 9, 'B+': 8, 'B': 7, 'C': 6, 'D': 5, 'F': 0 };
    const totalGP = allResults.reduce((sum, r) => sum + (gradePoints[r.grade] || 0), 0);
    const cgpa = allResults.length > 0 ? (totalGP / allResults.length).toFixed(2) : 0;

    res.json({
      success: true,
      data: {
        attendance: {
          recent: recentAttendance,
          percentage: attendancePercentage,
          total,
          present,
          absent: attendanceStats.find(s => s._id === 'absent')?.count || 0
        },
        fees: {
          pending: fees?.pendingAmount || 0,
          total: fees?.totalAmount || 0,
          paid: fees?.paidAmount || 0
        },
        notices: {
          unread: unreadNotices
        },
        results: {
          latest: latestResults,
          cgpa
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Submit Leave Request
studentRouter.post('/leave-request', authenticate, authorize('student'), auditLog('SUBMIT_LEAVE_REQUEST', 'STUDENT'), async (req, res) => {
  try {
    const { startDate, endDate, reason } = req.body;

    const leaveRequest = await LeaveRequest.create({
      student: req.user._id,
      startDate,
      endDate,
      reason
    });

    res.status(201).json({
      success: true,
      message: 'Leave request submitted',
      data: leaveRequest
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Leave Requests
studentRouter.get('/leave-requests', authenticate, authorize('student'), async (req, res) => {
  try {
    const leaves = await LeaveRequest.find({ student: req.user._id })
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: leaves });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Student List (Admin/Teacher view with stats)
studentRouter.get('/list', authenticate, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { department, year, semester, search } = req.query;

    const query = { role: 'student', isActive: true };
    if (department) {
      // If department is a name (e.g. from frontend filter), we might need to find ID, 
      // but frontend usually sends "Computer Science". 
      // If backend stores ObjectID, we need to resolve it. 
      // Assuming frontend might send name, let's try to match by name if not ObjectId.
      if (mongoose.Types.ObjectId.isValid(department)) {
        query.department = department;
      } else {
        const deptDoc = await mongoose.model('Department').findOne({ name: department });
        if (deptDoc) query.department = deptDoc._id;
      }
    }
    if (year) query.year = parseInt(year);
    if (semester) query.semester = parseInt(semester);
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { rollNo: { $regex: search, $options: 'i' } }
      ];
    }

    const students = await mongoose.model('User').find(query)
      .select('name email rollNo department year semester phone photo')
      .populate('department', 'name');

    // Aggregate stats for each student
    const studentsWithStats = await Promise.all(students.map(async (student) => {
      // 1. Attendance Percentage
      const attendanceStats = await Attendance.aggregate([
        { $match: { student: student._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);
      const total = attendanceStats.reduce((sum, s) => sum + s.count, 0);
      const present = attendanceStats.find(s => s._id === 'present')?.count || 0;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

      // 2. Fee Status
      const feeRecord = await Fees.findOne({ student: student._id, academicYear: '2025-2026' });
      let feeStatus = 'pending';
      if (feeRecord) {
        if (feeRecord.paidAmount >= feeRecord.totalAmount) feeStatus = 'paid';
        else if (feeRecord.paidAmount > 0) feeStatus = 'partial';
      }

      return {
        id: student._id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNo,
        department: student.department?.name || 'N/A',
        year: student.year,
        semester: student.semester,
        attendancePercentage: percentage,
        feeStatus,
        avatar: student.photo
      };
    }));

    res.json({ success: true, data: studentsWithStats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = studentRouter;