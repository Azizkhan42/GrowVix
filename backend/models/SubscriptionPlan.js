import mongoose from 'mongoose';

const subscriptionPlanSchema = new mongoose.Schema({
  planId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  priceMonthly: { type: Number, required: true, default: 0 },
  currency: { type: String, default: 'PKR' },
  description: { type: String, default: '' },
  isPaid: { type: Boolean, default: false },
  popular: { type: Boolean, default: false },
  features: [{ type: String }],
  limits: {
    businessProfiles: { type: Number, default: 0 },
    competitorAnalyses: { type: Number, default: 0 },
    aiContentGenerations: { type: Number, default: 0 },
    aiImageGenerations: { type: Number, default: 0 },
    scheduledPosts: { type: Number, default: 0 },
    connectedSocialAccounts: { type: Number, default: 0 },
  },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('SubscriptionPlan', subscriptionPlanSchema);
