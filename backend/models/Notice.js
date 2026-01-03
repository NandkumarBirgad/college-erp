const mongoose = require('mongoose');

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    content: { type: String, required: true },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    audience: {
      type: {
        type: String,
        enum: ['all', 'department', 'year', 'role'],
        default: 'all'
      },
      department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department'
      },
      year: Number,
      role: String
    },

    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },

    expiryDate: Date,
    attachments: [String],

    isActive: { type: Boolean, default: true },

    readBy: [{
      user: mongoose.Schema.Types.ObjectId,
      readAt: Date
    }]
  },
  { timestamps: true }
);

// ✅ SAFE EXPORT
module.exports =
  mongoose.models.Notice || mongoose.model('Notice', noticeSchema);
