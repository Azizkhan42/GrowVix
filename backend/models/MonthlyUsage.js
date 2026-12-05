import mongoose from 'mongoose';

const monthlyUsageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  year: { type: Number, required: true },
  month: { type: Number, required: true }, // 1-12
  aiContentGenerations: { type: Number, default: 0 },
  aiImageGenerations: { type: Number, default: 0 },
  competitorAnalyses: { type: Number, default: 0 },
  scheduledPosts: { type: Number, default: 0 },
  businessProfiles: { type: Number, default: 0 },
  connectedSocialAccounts: { type: Number, default: 0 },
}, { timestamps: true });

// One usage document per user per month
monthlyUsageSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

export default mongoose.model('MonthlyUsage', monthlyUsageSchema);
