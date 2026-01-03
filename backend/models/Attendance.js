// models/Attendance.js - Complete Attendance Model with Advanced Features
const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Student is required'],
    index: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: [true, 'Subject is required'],
    index: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Teacher is required']
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    default: Date.now,
    index: true
  },
  status: {
    type: String,
    enum: {
      values: ['present', 'absent', 'late', 'excused'],
      message: '{VALUE} is not a valid status'
    },
    required: [true, 'Status is required']
  },
  period: {
    type: Number,
    required: [true, 'Period number is required'],
    min: [1, 'Period must be at least 1'],
    max: [10, 'Period cannot exceed 10']
  },
  remarks: {
    type: String,
    trim: true,
    maxlength: [500, 'Remarks cannot exceed 500 characters']
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  lockedAt: {
    type: Date
  },
  lockedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    index: true
  },
  year: {
    type: Number,
    min: 1,
    max: 4
  },
  semester: {
    type: Number,
    min: 1,
    max: 8
  },
  academicYear: {
    type: String,
    default: '2025-2026'
  },
  latitude: {
    type: Number // For geo-tagging attendance
  },
  longitude: {
    type: Number
  },
  device: {
    type: String // Device info for tracking
  },
  ipAddress: {
    type: String
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound Indexes for faster queries
attendanceSchema.index({ student: 1, date: 1, subject: 1, period: 1 }, { unique: true });
attendanceSchema.index({ date: 1, department: 1, year: 1, semester: 1 });
attendanceSchema.index({ teacher: 1, date: 1 });
attendanceSchema.index({ subject: 1, date: 1 });
attendanceSchema.index({ status: 1, date: 1 });

// Virtual for formatted date
attendanceSchema.virtual('formattedDate').get(function() {
  return this.date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
});

// Pre-save middleware to prevent modification of locked attendance
attendanceSchema.pre('save', function(next) {
  if (this.isModified('status') && this.isLocked) {
    return next(new Error('Cannot modify locked attendance'));
  }
  next();
});

// Static Methods

// Calculate attendance percentage for a student in a subject
attendanceSchema.statics.calculatePercentage = async function(studentId, subjectId, options = {}) {
  const { startDate, endDate, academicYear } = options;
  
  const query = {
    student: mongoose.Types.ObjectId(studentId),
    subject: mongoose.Types.ObjectId(subjectId)
  };

  if (startDate && endDate) {
    query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
  }

  if (academicYear) {
    query.academicYear = academicYear;
  }

  const result = await this.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        present: {
          $sum: { 
            $cond: [
              { $in: ['$status', ['present', 'late']] }, 
              1, 
              0
            ] 
          }
        },
        absent: {
          $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] }
        },
        late: {
          $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] }
        },
        excused: {
          $sum: { $cond: [{ $eq: ['$status', 'excused'] }, 1, 0] }
        }
      }
    }
  ]);

  if (result.length === 0) {
    return {
      total: 0,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
      percentage: 0
    };
  }

  const stats = result[0];
  stats.percentage = ((stats.present / stats.total) * 100).toFixed(2);
  return stats;
};

// Calculate overall attendance percentage for a student
attendanceSchema.statics.calculateOverallPercentage = async function(studentId, options = {}) {
  const { startDate, endDate, academicYear, department } = options;
  
  const query = { student: mongoose.Types.ObjectId(studentId) };

  if (startDate && endDate) {
    query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
  }

  if (academicYear) {
    query.academicYear = academicYear;
  }

  if (department) {
    query.department = mongoose.Types.ObjectId(department);
  }

  const result = await this.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        present: {
          $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] }
        }
      }
    }
  ]);

  if (result.length === 0) return 0;
  return ((result[0].present / result[0].total) * 100).toFixed(2);
};

// Get subject-wise attendance for a student
attendanceSchema.statics.getSubjectWiseAttendance = async function(studentId, options = {}) {
  const { academicYear } = options;
  
  const query = { student: mongoose.Types.ObjectId(studentId) };
  
  if (academicYear) {
    query.academicYear = academicYear;
  }

  const result = await this.aggregate([
    { $match: query },
    {
      $group: {
        _id: '$subject',
        total: { $sum: 1 },
        present: {
          $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] }
        },
        absent: {
          $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] }
        }
      }
    },
    {
      $lookup: {
        from: 'subjects',
        localField: '_id',
        foreignField: '_id',
        as: 'subject'
      }
    },
    { $unwind: '$subject' },
    {
      $project: {
        subjectId: '$_id',
        subjectName: '$subject.name',
        subjectCode: '$subject.code',
        total: 1,
        present: 1,
        absent: 1,
        percentage: {
          $multiply: [
            { $divide: ['$present', '$total'] },
            100
          ]
        }
      }
    },
    { $sort: { percentage: 1 } }
  ]);

  return result;
};

// Check 75% eligibility for exams
attendanceSchema.statics.checkEligibility = async function(studentId, subjectId, threshold = 75) {
  const stats = await this.calculatePercentage(studentId, subjectId);
  
  return {
    ...stats,
    isEligible: parseFloat(stats.percentage) >= threshold,
    threshold,
    shortfall: Math.max(0, threshold - parseFloat(stats.percentage))
  };
};

// Get attendance trends (day-wise for charts)
attendanceSchema.statics.getAttendanceTrends = async function(studentId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const result = await this.aggregate([
    {
      $match: {
        student: mongoose.Types.ObjectId(studentId),
        date: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$date' }
        },
        total: { $sum: 1 },
        present: {
          $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] }
        }
      }
    },
    {
      $project: {
        date: '$_id',
        total: 1,
        present: 1,
        percentage: {
          $multiply: [
            { $divide: ['$present', '$total'] },
            100
          ]
        }
      }
    },
    { $sort: { date: 1 } }
  ]);

  return result;
};

// Get defaulters (students below threshold)
attendanceSchema.statics.getDefaulters = async function(options = {}) {
  const { 
    department, 
    year, 
    semester, 
    threshold = 75,
    academicYear = '2025-2026'
  } = options;

  const matchQuery = { academicYear };
  
  if (department) matchQuery.department = mongoose.Types.ObjectId(department);
  if (year) matchQuery.year = year;
  if (semester) matchQuery.semester = semester;

  const result = await this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: {
          student: '$student',
          subject: '$subject'
        },
        total: { $sum: 1 },
        present: {
          $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] }
        }
      }
    },
    {
      $project: {
        student: '$_id.student',
        subject: '$_id.subject',
        total: 1,
        present: 1,
        percentage: {
          $multiply: [
            { $divide: ['$present', '$total'] },
            100
          ]
        }
      }
    },
    {
      $match: {
        percentage: { $lt: threshold }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'student',
        foreignField: '_id',
        as: 'studentInfo'
      }
    },
    {
      $lookup: {
        from: 'subjects',
        localField: 'subject',
        foreignField: '_id',
        as: 'subjectInfo'
      }
    },
    { $unwind: '$studentInfo' },
    { $unwind: '$subjectInfo' },
    {
      $project: {
        studentId: '$student',
        studentName: '$studentInfo.name',
        studentRollNo: '$studentInfo.rollNo',
        subjectName: '$subjectInfo.name',
        subjectCode: '$subjectInfo.code',
        total: 1,
        present: 1,
        percentage: 1,
        shortage: { $subtract: [threshold, '$percentage'] }
      }
    },
    { $sort: { percentage: 1 } }
  ]);

  return result;
};

// Get class attendance summary for a specific date
attendanceSchema.statics.getClassSummary = async function(subjectId, date) {
  const result = await this.aggregate([
    {
      $match: {
        subject: mongoose.Types.ObjectId(subjectId),
        date: {
          $gte: new Date(date).setHours(0, 0, 0, 0),
          $lt: new Date(date).setHours(23, 59, 59, 999)
        }
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  const summary = {
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0
  };

  result.forEach(item => {
    summary[item._id] = item.count;
    summary.total += item.count;
  });

  summary.percentage = summary.total > 0 
    ? ((summary.present / summary.total) * 100).toFixed(2)
    : 0;

  return summary;
};

// Get monthly attendance report
attendanceSchema.statics.getMonthlyReport = async function(studentId, year, month) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);

  const result = await this.find({
    student: studentId,
    date: { $gte: startDate, $lte: endDate }
  })
    .populate('subject', 'name code')
    .populate('teacher', 'name')
    .sort({ date: 1, period: 1 });

  return result;
};

// Instance Methods

// Lock attendance record
attendanceSchema.methods.lock = async function(userId) {
  this.isLocked = true;
  this.lockedAt = new Date();
  this.lockedBy = userId;
  return await this.save();
};

// Unlock attendance record
attendanceSchema.methods.unlock = async function() {
  this.isLocked = false;
  this.lockedAt = null;
  this.lockedBy = null;
  return await this.save();
};

// Hooks

// Post-save hook to emit real-time notification
attendanceSchema.post('save', async function(doc) {
  try {
    // This would integrate with Socket.IO in your main application
    // Example: io.to(`student-${doc.student}`).emit('attendance-marked', doc);
    console.log(`Attendance marked for student ${doc.student} - Status: ${doc.status}`);
  } catch (error) {
    console.error('Error in attendance post-save hook:', error);
  }
});

// Query helpers
attendanceSchema.query.byStudent = function(studentId) {
  return this.where({ student: studentId });
};

attendanceSchema.query.bySubject = function(subjectId) {
  return this.where({ subject: subjectId });
};

attendanceSchema.query.byDateRange = function(startDate, endDate) {
  return this.where({
    date: { $gte: new Date(startDate), $lte: new Date(endDate) }
  });
};

attendanceSchema.query.present = function() {
  return this.where({ status: 'present' });
};

attendanceSchema.query.absent = function() {
  return this.where({ status: 'absent' });
};

attendanceSchema.query.notLocked = function() {
  return this.where({ isLocked: false });
};

const Attendance = mongoose.model('Attendance', attendanceSchema);

module.exports = Attendance;

// Usage Examples:

/*
// 1. Calculate attendance percentage for a student in a subject
const percentage = await Attendance.calculatePercentage(
  studentId, 
  subjectId, 
  { 
    startDate: '2025-01-01', 
    endDate: '2025-12-31' 
  }
);
console.log(percentage); 
// { total: 100, present: 87, absent: 13, late: 0, percentage: '87.00' }

// 2. Get subject-wise attendance
const subjectWise = await Attendance.getSubjectWiseAttendance(studentId);
console.log(subjectWise);
// [
//   { subjectName: 'Math', total: 40, present: 35, percentage: 87.5 },
//   { subjectName: 'Physics', total: 38, present: 30, percentage: 78.9 }
// ]

// 3. Check exam eligibility
const eligibility = await Attendance.checkEligibility(studentId, subjectId, 75);
console.log(eligibility);
// { 
//   total: 100, 
//   present: 72, 
//   percentage: '72.00',
//   isEligible: false,
//   threshold: 75,
//   shortfall: 3
// }

// 4. Get defaulters
const defaulters = await Attendance.getDefaulters({
  department: departmentId,
  year: 3,
  threshold: 75
});

// 5. Get attendance trends for charts
const trends = await Attendance.getAttendanceTrends(studentId, 30);

// 6. Query helpers
const records = await Attendance.find()
  .byStudent(studentId)
  .byDateRange('2025-01-01', '2025-01-31')
  .present()
  .populate('subject');

// 7. Lock attendance
const attendance = await Attendance.findById(attendanceId);
await attendance.lock(teacherId);

// 8. Get class summary
const summary = await Attendance.getClassSummary(subjectId, '2025-01-03');

// 9. Get monthly report
const report = await Attendance.getMonthlyReport(studentId, 2025, 1);
*/