const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const info = await transporter.sendMail({
      from: `"College ERP" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html
    });

    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email error:', error);
    return { success: false, error: error.message };
  }
};

// Email templates
const emailTemplates = {
  noticeCreated: (notice, studentName) => ({
    subject: `New Notice: ${notice.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #3B82F6;">New Notice Posted</h2>
        <p>Dear ${studentName},</p>
        <p>A new notice has been posted:</p>
        <div style="background: #F3F4F6; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3>${notice.title}</h3>
          <p>${notice.content}</p>
          <p><strong>Priority:</strong> ${notice.priority}</p>
        </div>
        <p>Please check your college portal for more details.</p>
      </div>
    `
  }),

  attendanceMarked: (attendance, studentName) => ({
    subject: 'Attendance Marked',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #3B82F6;">Attendance Update</h2>
        <p>Dear ${studentName},</p>
        <p>Your attendance has been marked:</p>
        <div style="background: #F3F4F6; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Subject:</strong> ${attendance.subject.name}</p>
          <p><strong>Date:</strong> ${new Date(attendance.date).toLocaleDateString()}</p>
          <p><strong>Status:</strong> <span style="color: ${attendance.status === 'present' ? '#10B981' : '#EF4444'}">${attendance.status.toUpperCase()}</span></p>
        </div>
      </div>
    `
  }),

  feesReminder: (fees, studentName) => ({
    subject: 'Fees Payment Reminder',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #F59E0B;">Fees Payment Reminder</h2>
        <p>Dear ${studentName},</p>
        <p>This is a reminder about your pending fees payment:</p>
        <div style="background: #FEF3C7; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Academic Year:</strong> ${fees.academicYear}</p>
          <p><strong>Total Amount:</strong> ₹${fees.totalAmount}</p>
          <p><strong>Paid Amount:</strong> ₹${fees.paidAmount}</p>
          <p><strong>Pending Amount:</strong> ₹${fees.pendingAmount}</p>
        </div>
        <p>Please make the payment at your earliest convenience.</p>
      </div>
    `
  })
};

module.exports = { sendEmail, emailTemplates };
