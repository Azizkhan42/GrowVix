import express from 'express';
import {
  getPlans,
  getMySubscription,
  requestPlanChange,
  cancelSubscription,
  adminActivateSubscription,
  adminResetUsage,
} from '../controllers/subscriptionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public: plan definitions (server-side source of truth)
router.get('/plans', getPlans);

// Protected: current user's subscription & usage
router.get('/me', protect, getMySubscription);
router.get('/usage', protect, getMySubscription);

// Protected: subscription actions
router.post('/request', protect, requestPlanChange);
router.post('/cancel', protect, cancelSubscription);

// Admin only: manual activation & usage reset
router.patch('/admin/activate', protect, adminActivateSubscription);
router.post('/admin/reset-usage', protect, adminResetUsage);

export default router;
