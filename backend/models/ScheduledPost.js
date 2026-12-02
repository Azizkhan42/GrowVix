import mongoose from 'mongoose';

const scheduledPostSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  platform: { type: String, enum: ['instagram', 'linkedin', 'facebook'], required: true },
  title: { type: String, default: '' },
  content: { type: String, required: true },
  imageUrl: { type: String },
  mediaType: { type: String, enum: ['image', 'video', 'text'], default: 'image' },
  scheduledTime: { type: Date, required: true },
  status: {
    type: String,
    enum: ['draft', 'pending_approval', 'approved', 'scheduled', 'pending', 'published', 'failed', 'cancelled'],
    default: 'scheduled',
  },
  attempts: { type: Number, default: 0 },
  maxAttempts: { type: Number, default: 3 },
  lastError: { type: String, default: '' },
  publishedPostId: { type: String, default: '' },
  publishedAt: { type: Date },
  timezone: { type: String, default: 'UTC' },
  assignedTo: { type: String, default: '' },
});

scheduledPostSchema.index({ userId: 1, scheduledTime: 1 });
scheduledPostSchema.index({ userId: 1, status: 1 });
scheduledPostSchema.index({ userId: 1, platform: 1 });

export default mongoose.model('ScheduledPost', scheduledPostSchema);