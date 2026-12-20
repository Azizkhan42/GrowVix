import express from 'express';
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
import { uploadReceipt } from '../services/cloudinaryService.js';

const router = express.Router();

// Multer error handling middleware
const handleMulterError = (err, req, res, next) => {
  if (err) {
    return res.status(400).json({ message: err.message || 'File upload error.' });
  }
  next();
};

// Customer payment routes
router.post('/submit', protect, uploadReceipt, handleMulterError, submitPayment);
router.get('/my-payments', protect, getMyPayments);
router.get('/settings', getPaymentSettings);

// Admin payment routes
router.get('/admin/payments', protect, getAllPayments);
router.get('/admin/payments/:id', protect, getPaymentDetails);
router.patch('/admin/payments/:id/approve', protect, approvePayment);
router.patch('/admin/payments/:id/reject', protect, rejectPayment);
router.post('/admin/payment-settings', protect, updatePaymentSettings);

export default router;
