const express = require('express');
const auditRouter = express.Router();

const { authenticate, authorize } = require('../middleware/auth');

// ✅ SAFE direct import
const AuditLog = require('../models/AuditLog');

auditRouter.get(
  '/',
  authenticate,
  authorize('admin'),
  async (req, res) => {
    try {
      const { page = 1, limit = 50, module, user } = req.query;

      const query = {};
      if (module) query.module = module;
      if (user) query.user = user;

      const logs = await AuditLog.find(query)
        .populate('user', 'name email role')
        .sort({ timestamp: -1 })
        .limit(Number(limit))
        .skip((page - 1) * limit);

      const count = await AuditLog.countDocuments(query);

      res.json({
        success: true,
        data: logs,
        totalPages: Math.ceil(count / limit),
        currentPage: Number(page)
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ✅ VERY IMPORTANT
module.exports = auditRouter;
