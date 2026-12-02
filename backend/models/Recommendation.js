import mongoose from 'mongoose';

const recommendationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['critical', 'high', 'medium', 'low'], required: true },
  category: {
    type: String,
    enum: ['content', 'engagement', 'posting', 'posting_time', 'hashtags', 'strategy', 'competitor', 'profile', 'platform', 'audience_growth'],
    required: true
  },
  title: { type: String, default: '' },
  problem: { type: String, required: true },
  evidence: { type: String, required: true },
  recommendation: { type: String, required: true },
  suggestedAction: { type: String, default: '' },
  expectedBenefit: { type: String, default: '' },
  estimatedEffort: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  reason: { type: String, default: '' },
  platform: { type: String, enum: ['instagram', 'linkedin', 'facebook', ''], default: '' },
  status: { type: String, enum: ['new', 'implemented', 'dismissed'], default: 'new' },
  isRead: { type: Boolean, default: false },
  isDismissed: { type: Boolean, default: false },
  isImplemented: { type: Boolean, default: false },
  generatedAt: { type: Date, default: Date.now }
});

recommendationSchema.index({ userId: 1, status: 1, generatedAt: -1 });
recommendationSchema.index({ userId: 1, type: 1 });

export default mongoose.model('Recommendation', recommendationSchema);
