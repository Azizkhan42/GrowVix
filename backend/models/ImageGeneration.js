import mongoose from 'mongoose';

const imageGenerationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  contentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Content' },
  jobId: { type: String, index: true },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
    index: true,
  },
  model: { type: String, required: true },
  provider: { type: String, default: 'cloudflare' },
  prompt: { type: String, required: true },
  imageUrl: { type: String },
  fileName: { type: String },
  platform: { type: String, enum: ['facebook', 'instagram', 'linkedin'] },
  style: { type: String },
  format: { type: String },
  width: { type: Number },
  height: { type: Number },
  mimeType: { type: String },
  bytes: { type: Number },
  durationMs: { type: Number },
  error: {
    message: { type: String },
    statusCode: { type: Number },
    retryable: { type: Boolean, default: true },
  },
  timing: {
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  retryCount: { type: Number, default: 0 },
  maxRetries: { type: Number, default: 2 },
  requestId: { type: String, index: true },
}, { timestamps: true });

imageGenerationSchema.index({ userId: 1, status: 1, createdAt: -1 });
imageGenerationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

export default mongoose.model('ImageGeneration', imageGenerationSchema);
