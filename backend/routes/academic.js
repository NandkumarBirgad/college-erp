const express = require('express');
const router = express.Router();
const { Subject, Exam, Result, Timetable } = require('../models');
const { authenticate, authorize, auditLog } = require('../middleware/auth');

// Subjects
router.post('/subjects', authenticate, authorize('admin'), auditLog('CREATE_SUBJECT', 'ACADEMIC'), async (req, res) => {
  try {
    const subject = await Subject.create(req.body);
    res.status(201).json({ success: true, data: subject });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/subjects', authenticate, async (req, res) => {
  try {
    const { department, year, semester } = req.query;
    const query = { isActive: true };
    if (department) query.department = department;
    if (year) query.year = year;
    if (semester) query.semester = semester;

    const subjects = await Subject.find(query)
      .populate('department', 'name code')
      .populate('teacher', 'name email');
    
    res.json({ success: true, data: subjects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Exams
router.post('/exams', authenticate, authorize('admin', 'teacher'), auditLog('CREATE_EXAM', 'ACADEMIC'), async (req, res) => {
  try {
    const exam = await Exam.create(req.body);
    res.status(201).json({ success: true, data: exam });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/exams', authenticate, async (req, res) => {
  try {
    const { department, year, semester } = req.query;
    const query = {};
    if (department) query.department = department;
    if (year) query.year = year;
    if (semester) query.semester = semester;

    const exams = await Exam.find(query)
      .populate('subject', 'name code')
      .sort({ date: 1 });
    
    res.json({ success: true, data: exams });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Results
router.post('/results/bulk', authenticate, authorize('teacher'), auditLog('UPLOAD_RESULTS', 'ACADEMIC'), async (req, res) => {
  try {
    const { exam, results } = req.body; // results: [{student, marksObtained}]
    const io = req.app.get('io');

    const createdResults = [];

    for (const resultData of results) {
      const result = await Result.create({
        ...resultData,
        exam,
        uploadedBy: req.user._id
      });

      result.grade = result.calculateGrade();
      await result.save();

      createdResults.push(result);

      // REAL-TIME: Notify student
      io.to(`student-${resultData.student}`).emit('result-published', {
        exam,
        result,
        timestamp: new Date()
      });
    }

    res.status(201).json({
      success: true,
      message: 'Results uploaded',
      data: createdResults
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/results/student', authenticate, authorize('student'), async (req, res) => {
  try {
    const results = await Result.find({ student: req.user._id })
      .populate('exam')
      .populate('subject', 'name code')
      .sort({ createdAt: -1 });

    // Calculate CGPA
    const totalCredits = results.length;
    const totalGradePoints = results.reduce((sum, r) => {
      const gradePoints = { 'A+': 10, 'A': 9, 'B+': 8, 'B': 7, 'C': 6, 'D': 5, 'F': 0 };
      return sum + (gradePoints[r.grade] || 0);
    }, 0);

    const cgpa = totalCredits > 0 ? (totalGradePoints / totalCredits).toFixed(2) : 0;

    res.json({ success: true, data: results, cgpa });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Timetable
router.post('/timetable', authenticate, authorize('admin'), auditLog('CREATE_TIMETABLE', 'ACADEMIC'), async (req, res) => {
  try {
    const timetable = await Timetable.create(req.body);
    res.status(201).json({ success: true, data: timetable });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/timetable', authenticate, async (req, res) => {
  try {
    const query = {
      department: req.user.department,
      year: req.user.year,
      semester: req.user.semester,
      isActive: true
    };

    const timetable = await Timetable.find(query)
      .populate('periods.subject', 'name code')
      .populate('periods.teacher', 'name')
      .sort({ day: 1 });

    res.json({ success: true, data: timetable });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
