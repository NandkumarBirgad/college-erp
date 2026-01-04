const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true
    },

    password: { type: String, required: true },

    role: {
      type: String,
      enum: ['student', 'teacher', 'admin'],
      required: true
    },

    rollNo: { type: String, sparse: true },

    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department'
    },

    year: { type: Number, min: 1, max: 4 },
    semester: { type: Number, min: 1, max: 8 },

    phone: String,
    address: String,
    dateOfBirth: Date,

    guardianName: String,
    guardianPhone: String,

    bloodGroup: String,
    gender: { type: String, enum: ['Male', 'Female', 'Other'] },

    photo: String,

    isActive: { type: Boolean, default: true },

    subjects: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject'
    }],

    lastLogin: Date
  },
  { timestamps: true }
);

// 🔐 Hash password
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  // Prevent double hashing if password is modified multiple times or manually hashed
  if (this.password && (this.password.startsWith('$2b$') || this.password.startsWith('$2a$'))) {
    return;
  }

  try {
    this.password = await bcrypt.hash(this.password, 12);
  } catch (err) {
    throw new Error(err);
  }
});

// 🔑 Compare password
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ✅ SAFE EXPORT (NO CRASH)
module.exports =
  mongoose.models.User || mongoose.model('User', userSchema);
