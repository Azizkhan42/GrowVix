import Payment from '../models/Payment.js';
import UserSubscription from '../models/UserSubscription.js';
import User from '../models/User.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import { logAdminAction } from '../middleware/adminMiddleware.js';
import { createNotification } from '../services/notificationService.js';
import { getPlanDefinition } from '../config/planDefinitions.js';
import { uploadBufferToCloudinary } from '../services/cloudinaryService.js';

const ADD_MONTHS = (date) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + 1);
  return d;
};

/**
 * POST /api/payment/submit
 * Customer submits a manual payment request with receipt.
 */
export const submitPayment = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      planId,
      planName,
      amount,
      currency,
      paymentMethod,
      transactionId,
      paymentDate,
      notes,
    } = req.body;

    if (!planId || !planName || !amount || !paymentMethod || !transactionId || !paymentDate) {
      return res.status(400).json({ message: 'All payment fields are required.' });
    }

    if (!['easypaisa', 'jazzcash'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Invalid payment method.' });
    }

    const plan = getPlanDefinition(planId);
    if (!plan || !plan.isPaid) {
      return res.status(400).json({ message: 'Invalid or free plan selected.' });
    }

    // Prevent duplicate transaction IDs
    const existing = await Payment.findOne({ transactionId });
    if (existing) {
      return res.status(409).json({ message: 'This transaction ID has already been submitted.' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Payment receipt is required.' });
    }

    // Upload receipt buffer to Cloudinary
    const cloudinaryResult = await uploadBufferToCloudinary(req.file.buffer, {
      resource_type: 'auto',
      folder: 'growvix/receipts',
    });

    const receiptUrl = cloudinaryResult.secure_url;

    const payment = await Payment.create({
      userId,
      planId,
      planName,
      amount: Number(amount),
      currency: currency || 'PKR',
      paymentMethod,
      transactionId: transactionId.trim(),
      receiptUrl,
      paymentDate: new Date(paymentDate),
      notes: notes || '',
      status: 'pending',
    });

    await logAdminAction(userId, 'submit_payment', 'Payment', payment._id, {
      planId,
      planName,
      amount,
      paymentMethod,
      transactionId,
    }, true);

    res.status(201).json({
      message: 'Payment submitted successfully. Awaiting admin verification.',
      payment: {
        id: payment._id,
        planId: payment.planId,
        planName: payment.planName,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.paymentMethod,
        transactionId: payment.transactionId,
        status: payment.status,
        createdAt: payment.createdAt,
      },
    });
  } catch (error) {
    console.error('[Payment Submit] Error:', error.message);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This transaction ID has already been submitted.' });
    }
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /api/payment/my-payments
 * Customer views their own payment history.
 */
export const getMyPayments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = { userId };
    if (status) filter.status = status;

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Payment.countDocuments(filter),
    ]);

    res.json({
      payments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('[Get My Payments] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /api/payment/settings
 * Get payment method settings for customers (Easypaisa/JazzCash details).
 */
export const getPaymentSettings = async (req, res) => {
  try {
    const PlatformSettings = (await import('../models/PlatformSettings.js')).default;
    const settings = await PlatformSettings.find({ category: 'payment' }).lean();

    if (!settings || settings.length === 0) {
      return res.json({
        easypaisa: { enabled: false, accountTitle: '', mobileNumber: '' },
        jazzcash: { enabled: false, accountTitle: '', mobileNumber: '' },
        instructions: 'Payment methods are not configured yet.',
      });
    }

    // Aggregate key-value documents into a single settings object
    const settingsMap = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    res.json({
      easypaisa: {
        enabled: settingsMap.easypaisa_enabled !== false,
        accountTitle: settingsMap.easypaisa_account_title || '',
        mobileNumber: settingsMap.easypaisa_mobile_number || '',
      },
      jazzcash: {
        enabled: settingsMap.jazzcash_enabled !== false,
        accountTitle: settingsMap.jazzcash_account_title || '',
        mobileNumber: settingsMap.jazzcash_mobile_number || '',
      },
      instructions: settingsMap.payment_instructions || '',
    });
  } catch (error) {
    console.error('[Get Payment Settings] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /api/admin/payments
 * Admin views all payment requests with filters.
 */
export const getAllPayments = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search, paymentMethod } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (status) filter.status = status;
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (search) {
      filter.$or = [
        { transactionId: { $regex: search, $options: 'i' } },
        { planName: { $regex: search, $options: 'i' } },
      ];
    }

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate('userId', 'name email plan role')
        .populate('verifiedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Payment.countDocuments(filter),
    ]);

    res.json({
      payments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('[Admin Get All Payments] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /api/admin/payments/:id
 * Admin views a single payment request details.
 */
export const getPaymentDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const payment = await Payment.findById(id)
      .populate('userId', 'name email plan role')
      .populate('verifiedBy', 'name email')
      .lean();
    if (!payment) return res.status(404).json({ message: 'Payment not found' });

    res.json({ payment });
  } catch (error) {
    console.error('[Admin Get Payment Details] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

/**
 * PATCH /api/admin/payments/:id/approve
 * Admin approves a payment and activates subscription.
 */
export const approvePayment = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { id } = req.params;
    const { adminNote } = req.body || {};

    const payment = await Payment.findById(id);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });

    if (payment.status !== 'pending') {
      return res.status(400).json({ message: `Payment is already ${payment.status}.` });
    }

    const plan = getPlanDefinition(payment.planId);
    if (!plan) {
      return res.status(400).json({ message: 'Invalid plan associated with payment.' });
    }

    const now = new Date();

    // Update payment status
    payment.status = 'approved';
    payment.adminNote = adminNote || 'Payment verified and approved.';
    payment.verifiedBy = req.user.id;
    payment.verifiedAt = now;
    await payment.save();

    // Activate subscription
    let subscription = await UserSubscription.findOne({ userId: payment.userId });
    if (!subscription) {
      subscription = new UserSubscription({
        userId: payment.userId,
        planId: payment.planId,
        planName: payment.planName,
        status: 'active',
        monthlyAmount: payment.amount,
        currency: payment.currency,
        isPaid: true,
        startDate: now,
        expiryDate: ADD_MONTHS(now),
        activatedBy: req.user.id,
        activatedAt: now,
      });
    } else {
      subscription.planId = payment.planId;
      subscription.planName = payment.planName;
      subscription.status = 'active';
      subscription.monthlyAmount = payment.amount;
      subscription.currency = payment.currency;
      subscription.isPaid = true;
      subscription.startDate = now;
      subscription.expiryDate = ADD_MONTHS(now);
      subscription.activatedBy = req.user.id;
      subscription.activatedAt = now;
      subscription.cancelledAt = undefined;
    }
    await subscription.save();

    // Update user's plan
    const user = await User.findById(payment.userId);
    if (user) {
      user.plan = payment.planId;
      await user.save();
    }

    // Log admin action
    await logAdminAction(req.user.id, 'approve_payment', 'Payment', payment._id, {
      targetUserId: payment.userId,
      planId: payment.planId,
      planName: payment.planName,
      amount: payment.amount,
      transactionId: payment.transactionId,
      adminNote: payment.adminNote,
    }, true);

    // Notify customer
    await createNotification({
      userId: payment.userId,
      title: 'Payment Approved',
      message: `Your payment of ${payment.amount} ${payment.currency} for ${payment.planName} has been approved. Your subscription is now active.`,
      type: 'payment_approved',
      link: '/subscription',
      metadata: {
        paymentId: payment._id.toString(),
        planId: payment.planId,
        planName: payment.planName,
        amount: payment.amount,
      },
    });

    res.json({
      message: 'Payment approved and subscription activated.',
      payment: {
        id: payment._id,
        status: payment.status,
        verifiedAt: payment.verifiedAt,
      },
      subscription: {
        planId: subscription.planId,
        planName: subscription.planName,
        status: subscription.status,
        startDate: subscription.startDate,
        expiryDate: subscription.expiryDate,
      },
    });
  } catch (error) {
    console.error('[Admin Approve Payment] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

/**
 * PATCH /api/admin/payments/:id/reject
 * Admin rejects a payment with mandatory reason.
 */
export const rejectPayment = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { id } = req.params;
    const { adminNote } = req.body;

    if (!adminNote || !adminNote.trim()) {
      return res.status(400).json({ message: 'Rejection reason is required.' });
    }

    const payment = await Payment.findById(id);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });

    if (payment.status !== 'pending') {
      return res.status(400).json({ message: `Payment is already ${payment.status}.` });
    }

    const now = new Date();
    payment.status = 'rejected';
    payment.adminNote = adminNote.trim();
    payment.verifiedBy = req.user.id;
    payment.verifiedAt = now;
    await payment.save();

    await logAdminAction(req.user.id, 'reject_payment', 'Payment', payment._id, {
      targetUserId: payment.userId,
      planId: payment.planId,
      planName: payment.planName,
      amount: payment.amount,
      transactionId: payment.transactionId,
      rejectionReason: adminNote.trim(),
    }, true);

    await createNotification({
      userId: payment.userId,
      title: 'Payment Rejected',
      message: `Your payment for ${payment.planName} was rejected. Reason: ${adminNote.trim()}`,
      type: 'payment_rejected',
      link: '/subscription',
      metadata: {
        paymentId: payment._id.toString(),
        planId: payment.planId,
        planName: payment.planName,
        amount: payment.amount,
      },
    });

    res.json({
      message: 'Payment rejected.',
      payment: {
        id: payment._id,
        status: payment.status,
        adminNote: payment.adminNote,
      },
    });
  } catch (error) {
    console.error('[Admin Reject Payment] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

/**
 * Payment Settings model (inline reference)
 * Uses PlatformSettings collection under category 'payment'
 */
export const updatePaymentSettings = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const PlatformSettings = (await import('../models/PlatformSettings.js')).default;

    const {
      easypaisaEnabled,
      easypaisaAccountTitle,
      easypaisaMobileNumber,
      jazzcashEnabled,
      jazzcashAccountTitle,
      jazzcashMobileNumber,
      paymentInstructions,
    } = req.body;

    const updates = [
      { key: 'easypaisa_enabled', value: easypaisaEnabled !== undefined ? easypaisaEnabled : true, category: 'payment' },
      { key: 'easypaisa_account_title', value: easypaisaAccountTitle || '', category: 'payment' },
      { key: 'easypaisa_mobile_number', value: easypaisaMobileNumber || '', category: 'payment' },
      { key: 'jazzcash_enabled', value: jazzcashEnabled !== undefined ? jazzcashEnabled : true, category: 'payment' },
      { key: 'jazzcash_account_title', value: jazzcashAccountTitle || '', category: 'payment' },
      { key: 'jazzcash_mobile_number', value: jazzcashMobileNumber || '', category: 'payment' },
      { key: 'payment_instructions', value: paymentInstructions || '', category: 'payment' },
    ];

    for (const { key, value, category } of updates) {
      await PlatformSettings.findOneAndUpdate(
        { key },
        { value, category, updatedBy: req.user.id, updatedAt: new Date() },
        { upsert: true, new: true }
      );
    }

    await logAdminAction(req.user.id, 'update_payment_settings', 'PlatformSettings', null, {
      easypaisaEnabled,
      jazzcashEnabled,
    }, true);

    res.json({ message: 'Payment settings updated.' });
  } catch (error) {
    console.error('[Update Payment Settings] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
