import express from 'express';
import { adminProtect } from '../middleware/adminMiddleware.js';

import {
  getDashboardStats,
  getSystemHealth,
} from '../controllers/admin/dashboardController.js';

import {
  getUsers,
  getUserDetails,
  toggleUserStatus,
  deleteUser,
  changeUserRole,
} from '../controllers/admin/userController.js';

import {
  getAllSubscriptions,
  getSubscriptionDetails,
  updateSubscription,
  activateSubscription,
  getAllPlans,
  updatePlan,
  getSubscriptionStats,
} from '../controllers/admin/subscriptionController.js';

import {
  getBusinesses,
  getBusinessDetails,
  toggleBusinessStatus,
  deleteBusiness,
} from '../controllers/admin/businessController.js';

import {
  getContent,
  getScheduledPosts,
  getContentStats,
  deleteContent,
} from '../controllers/admin/contentController.js';

import {
  getAIUsage,
  getUserAIUsage,
  getAIUsageStats,
} from '../controllers/admin/aiUsageController.js';

import {
  getCompetitors,
  getCompetitorAnalyses,
  getCompetitorStats,
} from '../controllers/admin/competitorController.js';

import {
  getSocialAccounts,
  getSocialAccountStats,
  disconnectSocialAccount,
} from '../controllers/admin/socialController.js';

import {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/admin/notificationController.js';

import {
  getSupportTickets,
  createSupportTicket,
  updateSupportTicket,
  deleteSupportTicket,
  getSupportStats,
} from '../controllers/admin/supportController.js';

import {
  getAnalytics,
  exportReport,
} from '../controllers/admin/analyticsController.js';

import {
  getSettings,
  updateSetting,
  deleteSetting,
  getFeatureFlags,
  updateFeatureFlag,
} from '../controllers/admin/settingsController.js';

import {
  getAuditLogs,
  getAuditStats,
} from '../controllers/admin/auditController.js';

import {
  getAllPayments,
  getPaymentDetails,
  approvePayment,
  rejectPayment,
  updatePaymentSettings,
} from '../controllers/paymentController.js';

const router = express.Router();

// All admin routes require admin authentication
router.use(adminProtect);

// Dashboard
router.get('/dashboard', getDashboardStats);
router.get('/health', getSystemHealth);

// Users
router.get('/users', getUsers);
router.get('/users/:userId', getUserDetails);
router.patch('/users/:userId/status', toggleUserStatus);
router.patch('/users/:userId/role', changeUserRole);
router.delete('/users/:userId', deleteUser);

// Subscriptions
router.get('/subscriptions', getAllSubscriptions);
router.get('/subscriptions/:subscriptionId', getSubscriptionDetails);
router.patch('/subscriptions/:subscriptionId', updateSubscription);
router.post('/subscriptions/activate', activateSubscription);
router.get('/subscriptions/stats', getSubscriptionStats);

// Plans
router.get('/plans', getAllPlans);
router.patch('/plans/:planId', updatePlan);

// Business Profiles
router.get('/businesses', getBusinesses);
router.get('/businesses/:businessId', getBusinessDetails);
router.patch('/businesses/:businessId/status', toggleBusinessStatus);
router.delete('/businesses/:businessId', deleteBusiness);

// AI Usage
router.get('/ai-usage', getAIUsage);
router.get('/ai-usage/user/:userId', getUserAIUsage);
router.get('/ai-usage/stats', getAIUsageStats);

// Content
router.get('/content', getContent);
router.get('/content/stats', getContentStats);
router.get('/scheduled-posts', getScheduledPosts);
router.delete('/content/:contentId', deleteContent);

// Competitors
router.get('/competitors', getCompetitors);
router.get('/competitors/analyses', getCompetitorAnalyses);
router.get('/competitors/stats', getCompetitorStats);

// Social Accounts
router.get('/social-accounts', getSocialAccounts);
router.get('/social-accounts/stats', getSocialAccountStats);
router.delete('/social-accounts/:accountId', disconnectSocialAccount);

// Notifications / Announcements
router.get('/announcements', getAnnouncements);
router.post('/announcements', createAnnouncement);
router.patch('/announcements/:announcementId', updateAnnouncement);
router.delete('/announcements/:announcementId', deleteAnnouncement);

// Support
router.get('/support/tickets', getSupportTickets);
router.post('/support/tickets', createSupportTicket);
router.patch('/support/tickets/:ticketId', updateSupportTicket);
router.delete('/support/tickets/:ticketId', deleteSupportTicket);
router.get('/support/stats', getSupportStats);

// Analytics
router.get('/analytics', getAnalytics);
router.get('/analytics/export', exportReport);

// Settings
router.get('/settings', getSettings);
router.patch('/settings/:key', updateSetting);
router.delete('/settings/:key', deleteSetting);
router.get('/settings/feature-flags', getFeatureFlags);
router.patch('/settings/feature-flags/:key', updateFeatureFlag);

// Audit Logs
router.get('/audit-logs', getAuditLogs);
router.get('/audit-logs/stats', getAuditStats);

// Payments
router.get('/payments', getAllPayments);
router.get('/payments/:id', getPaymentDetails);
router.patch('/payments/:id/approve', approvePayment);
router.patch('/payments/:id/reject', rejectPayment);
router.post('/payment-settings', updatePaymentSettings);

export default router;
