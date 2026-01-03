const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const Result = require('../models/Result');
const Exam = require('../models/Exam');
const Timetable = require('../models/Timetable');
const Document = require('../models/Document');
const LeaveRequest = require('../models/LeaveRequest');
const { authenticate, authorize, auditLog } = require('../middleware/auth');

// Get Teacher Dashboard
router.get('/dashboard', authenticate, authorize('teacher'), async (req, res) => {
  try {
    // Get subjects taught by teacher
    const subjects = await Subject.find({
      teacher: req.user._id,
      isActive: true
    }).populate('department', 'name code');

    // Count total students
    const studentCount = await User.countDocuments({
      role: 'student',
      subjects: { $in: subjects.map(s => s._id) },
      isActive: true
    });

    // Today's classes
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    const todayClasses = await Timetable.find({
      day: today,
      'periods.teacher': req.user._id,
      isActive: true
    }).populate('periods.subject', 'name code');

    // Average attendance for teacher's subjects (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const attendanceStats = await Attendance.aggregate([
      {
        $match: {
          teacher: new mongoose.Types.ObjectId(req.user._id),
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
    const avgAttendance = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    // Pending result uploads
    const pendingExams = await Exam.find({
      subject: { $in: subjects.map(s => s._id) },
      isResultPublished: false
    });

    res.json({
      success: true,
      data: {
        subjects: subjects.length,
        students: studentCount,
        todayClasses: todayClasses.length,
        avgAttendance,
        pendingExams: pendingExams.length,
        subjectList: subjects,
        todaySchedule: todayClasses
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Classes (Subjects with Students)
router.get('/classes', authenticate, authorize('teacher'), async (req, res) => {
  try {
    const subjects = await Subject.find({
      teacher: req.user._id,
      isActive: true
    }).populate('department');

    const classesWithStudents = [];

    for (const subject of subjects) {
      const students = await User.find({
        role: 'student',
        department: subject.department._id,
        year: subject.year,
        semester: subject.semester,
        isActive: true
      }).select('name rollNo email');

      classesWithStudents.push({
        subject,
        studentCount: students.length,
        students
      });
    }

    res.json({ success: true, data: classesWithStudents });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Students by Subject
router.get('/students/:subjectId', authenticate, authorize('teacher'), async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.subjectId)
      .populate('department');

    if (!subject || subject.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this subject'
      });
    }

    const students = await User.find({
      role: 'student',
      department: subject.department._id,
      year: subject.year,
      semester: subject.semester,
      isActive: true
    }).select('name rollNo email phone');

    // Get attendance statistics for each student
    const studentsWithStats = await Promise.all(
      students.map(async (student) => {
        const attendanceRecords = await Attendance.find({
          student: student._id,
          subject: subject._id
        });

        const total = attendanceRecords.length;
        const present = attendanceRecords.filter(a => a.status === 'present').length;
        const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

        return {
          ...student.toObject(),
          attendance: {
            total,
            present,
            absent: attendanceRecords.filter(a => a.status === 'absent').length,
            percentage
          }
        };
      })
    );

    res.json({
      success: true,
      data: {
        subject,
        students: studentsWithStats
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Student Performance
router.get('/student-performance/:studentId/:subjectId', authenticate, authorize('teacher'), async (req, res) => {
  try {
    const { studentId, subjectId } = req.params;

    // Verify teacher teaches this subject
    const subject = await Subject.findById(subjectId);
    if (!subject || subject.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const student = await User.findById(studentId).select('-password');

    // Attendance
    const attendance = await Attendance.find({
      student: studentId,
      subject: subjectId
    }).sort({ date: -1 });

    const totalClasses = attendance.length;
    const presentCount = attendance.filter(a => a.status === 'present').length;
    const attendancePercentage = totalClasses > 0
      ? ((presentCount / totalClasses) * 100).toFixed(2)
      : 0;

    // Results
    const results = await Result.find({
      student: studentId,
      subject: subjectId
    }).populate('exam', 'name type totalMarks');

    // Calculate average marks
    const totalMarks = results.reduce((sum, r) => sum + r.marksObtained, 0);
    const avgMarks = results.length > 0
      ? (totalMarks / results.length).toFixed(2)
      : 0;

    res.json({
      success: true,
      data: {
        student,
        attendance: {
          records: attendance,
          total: totalClasses,
          present: presentCount,
          absent: attendance.filter(a => a.status === 'absent').length,
          percentage: attendancePercentage
        },
        results: {
          exams: results,
          average: avgMarks
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Attendance Report
router.get('/attendance-report/:subjectId', authenticate, authorize('teacher'), async (req, res) => {
  try {
    const { subjectId } = req.params;
    const { startDate, endDate } = req.query;

    // Verify teacher teaches this subject
    const subject = await Subject.findById(subjectId);
    if (!subject || subject.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const query = { subject: subjectId };
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const attendance = await Attendance.find(query)
      .populate('student', 'name rollNo')
      .sort({ date: -1 });

    // Group by student
    const studentMap = new Map();

    attendance.forEach(record => {
      const studentId = record.student._id.toString();

      if (!studentMap.has(studentId)) {
        studentMap.set(studentId, {
          student: record.student,
          records: [],
          total: 0,
          present: 0,
          absent: 0,
          late: 0
        });
      }

      const studentData = studentMap.get(studentId);
      studentData.records.push(record);
      studentData.total++;

      if (record.status === 'present') studentData.present++;
      else if (record.status === 'absent') studentData.absent++;
      else if (record.status === 'late') studentData.late++;
    });

    const report = Array.from(studentMap.values()).map(data => ({
      ...data,
      percentage: ((data.present / data.total) * 100).toFixed(2)
    }));

    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create Exam
router.post('/exams', authenticate, authorize('teacher'), auditLog('CREATE_EXAM', 'TEACHER'), async (req, res) => {
  try {
    const { name, type, subject, date, duration, totalMarks, passingMarks } = req.body;

    // Verify teacher teaches this subject
    const subjectDoc = await Subject.findById(subject);
    if (!subjectDoc || subjectDoc.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const exam = await Exam.create({
      name,
      type,
      subject,
      department: subjectDoc.department,
      year: subjectDoc.year,
      semester: subjectDoc.semester,
      date,
      duration,
      totalMarks,
      passingMarks
    });

    res.status(201).json({ success: true, data: exam });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Exams
router.get('/exams', authenticate, authorize('teacher'), async (req, res) => {
  try {
    const subjects = await Subject.find({
      teacher: req.user._id,
      isActive: true
    });

    const exams = await Exam.find({
      subject: { $in: subjects.map(s => s._id) }
    })
      .populate('subject', 'name code')
      .sort({ date: -1 });

    res.json({ success: true, data: exams });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Upload Notes/Documents
router.post('/upload-notes', authenticate, authorize('teacher'), auditLog('UPLOAD_NOTES', 'TEACHER'), async (req, res) => {
  try {
    const { title, description, subject, fileUrl, fileType } = req.body;

    // Verify teacher teaches this subject
    const subjectDoc = await Subject.findById(subject);
    if (!subjectDoc || subjectDoc.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const document = await Document.create({
      title,
      description,
      fileUrl,
      fileType,
      uploadedBy: req.user._id,
      subject,
      department: subjectDoc.department,
      category: 'notes'
    });

    // Notify students
    const io = req.app.get('io');
    io.to(`department-${subjectDoc.department}`).emit('new-notes', {
      subject: subjectDoc.name,
      title,
      timestamp: new Date()
    });

    res.status(201).json({
      success: true,
      message: 'Notes uploaded successfully',
      data: document
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get My Uploaded Notes
router.get('/my-notes', authenticate, authorize('teacher'), async (req, res) => {
  try {
    const notes = await Document.find({
      uploadedBy: req.user._id,
      category: 'notes'
    })
      .populate('subject', 'name code')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: notes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Approve Leave Request
router.put('/leave-requests/:id/approve', authenticate, authorize('teacher'), auditLog('APPROVE_LEAVE', 'TEACHER'), async (req, res) => {
  try {
    const { remarks } = req.body;

    const leaveRequest = await LeaveRequest.findById(req.params.id)
      .populate('student', 'name department');

    if (!leaveRequest) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    leaveRequest.status = 'approved';
    leaveRequest.approvedBy = req.user._id;
    leaveRequest.remarks = remarks;
    await leaveRequest.save();

    // Notify student
    const io = req.app.get('io');
    io.to(`student-${leaveRequest.student._id}`).emit('leave-status-updated', {
      status: 'approved',
      remarks,
      timestamp: new Date()
    });

    res.json({ success: true, message: 'Leave request approved', data: leaveRequest });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Reject Leave Request
router.put('/leave-requests/:id/reject', authenticate, authorize('teacher'), auditLog('REJECT_LEAVE', 'TEACHER'), async (req, res) => {
  try {
    const { remarks } = req.body;

    const leaveRequest = await LeaveRequest.findById(req.params.id);

    if (!leaveRequest) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    leaveRequest.status = 'rejected';
    leaveRequest.approvedBy = req.user._id;
    leaveRequest.remarks = remarks;
    await leaveRequest.save();

    // Notify student
    const io = req.app.get('io');
    io.to(`student-${leaveRequest.student._id}`).emit('leave-status-updated', {
      status: 'rejected',
      remarks,
      timestamp: new Date()
    });

    res.json({ success: true, message: 'Leave request rejected', data: leaveRequest });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Pending Leave Requests
router.get('/leave-requests/pending', authenticate, authorize('teacher'), async (req, res) => {
  try {
    // Get subjects taught by teacher to determine which students' leaves to show
    const subjects = await Subject.find({
      teacher: req.user._id,
      isActive: true
    });

    const students = await User.find({
      role: 'student',
      department: { $in: subjects.map(s => s.department) },
      isActive: true
    }).select('_id');

    const leaves = await LeaveRequest.find({
      student: { $in: students.map(s => s._id) },
      status: 'pending'
    })
      .populate('student', 'name rollNo department')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: leaves });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;