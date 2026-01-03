const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  fileUrl: { type: String, required: true },
  fileType: String,
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  category: { type: String, enum: ['notes', 'assignment', 'certificate', 'syllabus', 'other'], default: 'other' },
  accessibleTo: {
    type: { type: String, enum: ['all', 'department', 'year', 'specific'], default: 'all' },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  },
  downloads: { type: Number, default: 0 }
}, { timestamps: true });

const Document = mongoose.model('Document', documentSchema);

module.exports = Document;
