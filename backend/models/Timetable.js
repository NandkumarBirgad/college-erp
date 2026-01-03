const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema({
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  year: { type: Number, required: true },
  semester: { type: Number, required: true },
  day: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], required: true },
  periods: [{
    periodNumber: Number,
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    startTime: String,
    endTime: String,
    room: String
  }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Timetable = mongoose.model('Timetable', timetableSchema);

module.exports = Timetable;