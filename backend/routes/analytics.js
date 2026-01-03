const express = require('express');
const analyticsRouter = express.Router();

const { authenticate, authorize } = require('../middleware/auth');

// Models (safe imports)
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Fees = require('../models/Fees');

analyticsRouter.get(
  '/dashboard',
  authenticate,
  authorize('admin'),
  async (req, res) => {
    try {
      // User counts
      const studentCount = await User.countDocuments({
        role: 'student',
        isActive: true
      });

      const teacherCount = await User.countDocuments({
        role: 'teacher',
        isActive: true
      });

      // Attendance stats (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const attendanceStats = await Attendance.aggregate([
        { $match: { date: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]);

      const totalAttendance = attendanceStats.reduce(
        (sum, s) => sum + s.count,
        0
      );

      const presentCount =
        attendanceStats.find(s => s._id === 'present')?.count || 0;

      const attendancePercentage =
        totalAttendance > 0
          ? ((presentCount / totalAttendance) * 100).toFixed(2)
          : 0;

      // Fees stats
      const feesStats = await Fees.aggregate([
        {
          $group: {
            _id: null,
            totalExpected: { $sum: '$totalAmount' },
            totalCollected: { $sum: '$paidAmount' }
          }
        }
      ]);

      const feesData =
        feesStats[0] || { totalExpected: 0, totalCollected: 0 };

      // Department-wise student count
      const departmentStats = await User.aggregate([
        { $match: { role: 'student', isActive: true } },
        {
          $group: {
            _id: '$department',
            count: { $sum: 1 }
          }
        },
        {
          $lookup: {
            from: 'departments',
            localField: '_id',
            foreignField: '_id',
            as: 'dept'
          }
        },
        { $unwind: '$dept' },
        {
          $project: {
            department: '$dept.name',
            count: 1
          }
        }
      ]);

      res.json({
        success: true,
        data: {
          users: { students: studentCount, teachers: teacherCount },
          attendance: {
            percentage: attendancePercentage,
            stats: attendanceStats
          },
          fees: feesData,
          departments: departmentStats
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

module.exports = analyticsRouter;
