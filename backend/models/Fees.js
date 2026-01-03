const mongoose = require('mongoose');

const feesSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  academicYear: { type: String, required: true },
  totalAmount: { type: Number, required: true },
  paidAmount: { type: Number, default: 0 },
  pendingAmount: { type: Number },
  installments: [{
    amount: Number,
    dueDate: Date,
    paidDate: Date,
    status: { type: String, enum: ['pending', 'paid', 'overdue'], default: 'pending' },
    lateFine: { type: Number, default: 0 },
    transactionId: String,
    paymentMethod: String
  }],
  feesType: { type: String, enum: ['tuition', 'exam', 'library', 'other'], default: 'tuition' },
  receipts: [String]
}, { timestamps: true });

feesSchema.pre('save', function (next) {
  this.pendingAmount = this.totalAmount - this.paidAmount;
  next();
});

const Fees = mongoose.model('Fees', feesSchema);

module.exports = Fees;