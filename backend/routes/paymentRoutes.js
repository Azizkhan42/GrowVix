import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  submitPayment,
  getMyPayments,
  getPaymentSettings,
  getAllPayments,
  getPaymentDetails,
  approvePayment,
  rejectPayment,
  updatePaymentSettings,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = path.resolve('uploads/receipts');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for receipt uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `receipt-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG and PDF files are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
});

// Multer error handling middleware
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File too large. Maximum 10MB allowed.' });
    }
    return res.status(400).json({ message: err.message || 'File upload error.' });
  }
  if (err) {
    return res.status(400).json({ message: err.message || 'File upload error.' });
  }
  next();
};

// Serve receipt files
router.get('/receipts/:fileName', (req, res) => {
  const filePath = path.join(uploadsDir, req.params.fileName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'Receipt not found' });
  }
  res.sendFile(filePath);
});

// Customer payment routes
router.post('/submit', protect, upload.single('receipt'), handleMulterError, submitPayment);
router.get('/my-payments', protect, getMyPayments);
router.get('/settings', getPaymentSettings);

// Admin payment routes
router.get('/admin/payments', protect, getAllPayments);
router.get('/admin/payments/:id', protect, getPaymentDetails);
router.patch('/admin/payments/:id/approve', protect, approvePayment);
router.patch('/admin/payments/:id/reject', protect, rejectPayment);
router.post('/admin/payment-settings', protect, updatePaymentSettings);

export default router;
