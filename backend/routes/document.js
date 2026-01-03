const express = require('express');
const documentRouter = express.Router();

const multer = require('multer');
const cloudinary = require('cloudinary').v2;

const { authenticate, authorize } = require('../middleware/auth');

// ✅ SAFE direct model import
const Document = require('../models/Document');

// ---------------- CLOUDINARY ----------------
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// ---------------- MULTER ----------------
const upload = multer({ storage: multer.memoryStorage() });

// ---------------- ROUTES ----------------

// Upload document
documentRouter.post(
  '/',
  authenticate,
  authorize('teacher', 'admin'),
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      // Upload to Cloudinary
      const result = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { resource_type: 'auto', folder: 'college-erp' },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        uploadStream.end(req.file.buffer);
      });

      const document = await Document.create({
        title: req.body.title,
        description: req.body.description,
        fileUrl: result.secure_url,
        fileType: req.file.mimetype,
        uploadedBy: req.user._id,
        subject: req.body.subject,
        department: req.body.department,
        category: req.body.category,
        accessibleTo: JSON.parse(req.body.accessibleTo || '{"type":"all"}')
      });

      res.status(201).json({ success: true, data: document });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// Get documents
documentRouter.get('/', authenticate, async (req, res) => {
  try {
    const { category, subject } = req.query;
    const query = {};

    if (category) query.category = category;
    if (subject) query.subject = subject;

    query.$or = [
      { 'accessibleTo.type': 'all' },
      { 'accessibleTo.users': req.user._id }
    ];

    const documents = await Document.find(query)
      .populate('uploadedBy', 'name role')
      .populate('subject', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: documents });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Download document
documentRouter.get('/:id/download', authenticate, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }

    document.downloads = (document.downloads || 0) + 1;
    await document.save();

    res.json({ success: true, url: document.fileUrl });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ✅ VERY IMPORTANT
module.exports = documentRouter;
