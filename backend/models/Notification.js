import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'content_generation_success',
        'content_generation_failed',
        'competitor_analysis_success',
        'competitor_analysis_failed',
        'social_connected',
        'social_disconnected',
        'publish_success',
        'publish_failed',
        'content_scheduled',
        'content_published',
        'publish_reminder',
        'ai_insights_available',
        'marketing_plan_generated',
        'password_changed',
        'account_activity',
      ],
      required: true,
    },
    isRead: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true },
    link: { type: String, default: '' },
    metadata: { type: mongoose.Mixed, default: {} },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
