const express = require('express');
const router = express.Router();
const { Fees } = require('../models');
const { authenticate, authorize, auditLog } = require('../middleware/auth');

// Create Fees Record (Admin)
router.post('/', authenticate, authorize('admin'), auditLog('CREATE_FEES', 'FEES'), async (req, res) => {
  try {
    const { student, academicYear, totalAmount, feesType, installments } = req.body;

    const fees = await Fees.create({
      student,
      academicYear,
      totalAmount,
      feesType,
      installments
    });

    res.status(201).json({
      success: true,
      message: 'Fees record created',
      data: fees
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Student Fees (Student View)
router.get('/my-fees', authenticate, authorize('student'), async (req, res) => {
  try {
    const fees = await Fees.find({ student: req.user._id })
      .sort({ academicYear: -1 });

    const summary = {
      totalPaid: 0,
      totalPending: 0,
      overdueAmount: 0
    };

    fees.forEach(f => {
      summary.totalPaid += f.paidAmount;
      summary.totalPending += f.pendingAmount;
      
      f.installments.forEach(inst => {
        if (inst.status === 'overdue') {
          summary.overdueAmount += inst.amount + inst.lateFine;
        }
      });
    });

    res.json({
      success: true,
      data: fees,
      summary
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get All Fees (Admin)
router.get('/all', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20, status, academicYear } = req.query;

    const query = {};
    if (academicYear) query.academicYear = academicYear;

    const fees = await Fees.find(query)
      .populate('student', 'name rollNo email department year')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    // Filter by status if provided
    let filteredFees = fees;
    if (status === 'paid') {
      filteredFees = fees.filter(f => f.pendingAmount === 0);
    } else if (status === 'pending') {
      filteredFees = fees.filter(f => f.pendingAmount > 0);
    }

    const count = await Fees.countDocuments(query);

    res.json({
      success: true,
      data: filteredFees,
      totalPages: Math.ceil(count / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Single Fees Record
router.get('/:id', authenticate, async (req, res) => {
  try {
    const fees = await Fees.findById(req.params.id)
      .populate('student', 'name rollNo email department year');

    if (!fees) {
      return res.status(404).json({ success: false, message: 'Fees record not found' });
    }

    // Check authorization
    if (req.user.role === 'student' && fees.student._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: fees });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Record Payment (Admin)
router.post('/:id/payment', authenticate, authorize('admin'), auditLog('RECORD_PAYMENT', 'FEES'), async (req, res) => {
  try {
    const { installmentIndex, amount, paymentMethod, transactionId } = req.body;

    const fees = await Fees.findById(req.params.id);

    if (!fees) {
      return res.status(404).json({ success: false, message: 'Fees record not found' });
    }

    const installment = fees.installments[installmentIndex];

    if (!installment) {
      return res.status(404).json({ success: false, message: 'Installment not found' });
    }

    // Calculate late fine if overdue
    if (new Date() > new Date(installment.dueDate)) {
      const daysLate = Math.floor((new Date() - new Date(installment.dueDate)) / (1000 * 60 * 60 * 24));
      installment.lateFine = daysLate * 50; // ₹50 per day late fine
    }

    installment.status = 'paid';
    installment.paidDate = new Date();
    installment.paymentMethod = paymentMethod;
    installment.transactionId = transactionId;

    fees.paidAmount += amount;
    await fees.save();

    // REAL-TIME: Notify student
    const io = req.app.get('io');
    io.to(`student-${fees.student}`).emit('payment-received', {
      amount,
      installment: installmentIndex + 1,
      timestamp: new Date()
    });

    res.json({
      success: true,
      message: 'Payment recorded successfully',
      data: fees
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update Fees (Admin)
router.put('/:id', authenticate, authorize('admin'), auditLog('UPDATE_FEES', 'FEES'), async (req, res) => {
  try {
    const { totalAmount, installments } = req.body;

    const fees = await Fees.findByIdAndUpdate(
      req.params.id,
      { totalAmount, installments },
      { new: true, runValidators: true }
    );

    if (!fees) {
      return res.status(404).json({ success: false, message: 'Fees record not found' });
    }

    res.json({ success: true, message: 'Fees updated', data: fees });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Calculate Late Fines (Cron Job)
router.post('/calculate-fines', authenticate, authorize('admin'), async (req, res) => {
  try {
    const fees = await Fees.find({});
    let updatedCount = 0;

    for (const fee of fees) {
      let updated = false;

      fee.installments.forEach(inst => {
        if (inst.status === 'pending' && new Date() > new Date(inst.dueDate)) {
          const daysLate = Math.floor((new Date() - new Date(inst.dueDate)) / (1000 * 60 * 60 * 24));
          inst.lateFine = daysLate * 50;
          inst.status = 'overdue';
          updated = true;
        }
      });

      if (updated) {
        await fee.save();
        updatedCount++;
      }
    }

    res.json({
      success: true,
      message: `Late fines calculated for ${updatedCount} records`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Fees Statistics (Admin)
router.get('/stats/overview', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { academicYear } = req.query;

    const query = academicYear ? { academicYear } : {};

    const fees = await Fees.find(query);

    const stats = {
      totalExpected: 0,
      totalCollected: 0,
      totalPending: 0,
      totalLateFine: 0,
      collectionRate: 0
    };

    fees.forEach(f => {
      stats.totalExpected += f.totalAmount;
      stats.totalCollected += f.paidAmount;
      stats.totalPending += f.pendingAmount;

      f.installments.forEach(inst => {
        stats.totalLateFine += inst.lateFine;
      });
    });

    stats.collectionRate = stats.totalExpected > 0 
      ? ((stats.totalCollected / stats.totalExpected) * 100).toFixed(2)
      : 0;

    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Generate Receipt (PDF)
router.get('/:id/receipt', authenticate, async (req, res) => {
  try {
    const fees = await Fees.findById(req.params.id)
      .populate('student', 'name rollNo email department');

    if (!fees) {
      return res.status(404).json({ success: false, message: 'Fees record not found' });
    }

    // Check authorization
    if (req.user.role === 'student' && fees.student._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // Generate receipt data (In production, use PDF generation library)
    const receipt = {
      receiptNo: `RCP${Date.now()}`,
      date: new Date(),
      student: fees.student,
      academicYear: fees.academicYear,
      totalAmount: fees.totalAmount,
      paidAmount: fees.paidAmount,
      pendingAmount: fees.pendingAmount,
      payments: fees.installments.filter(i => i.status === 'paid')
    };

    res.json({ success: true, data: receipt });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;