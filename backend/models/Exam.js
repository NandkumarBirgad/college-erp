const mongoose = require('mongoose');

const examSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['internal', 'external', 'mid-term', 'final'], required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  year: Number,
  semester: Number,
  date: Date,
  duration: Number, // in minutes
  totalMarks: { type: Number, required: true },
  passingMarks: { type: Number, required: true },
  isResultPublished: { type: Boolean, default: false }
}, { timestamps: true });

const Exam = mongoose.model('Exam', examSchema);

module.exports = Exam;