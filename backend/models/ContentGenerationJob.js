import mongoose from 'mongoose';

const contentGenerationJobSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  jobId: { type: String, required: true, unique: true, index: true },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'timeout'],
    default: 'pending',
    index: true,
  },
  request: {
    topic: { type: String, required: true },
    platform: { type: String, required: true },
    tone: { type: String },
    audience: { type: String },
    objective: { type: String },
    includeImage: { type: Boolean, default: false },
    imageStyle: { type: String },
    imageFormat: { type: String },
  },
  result: {
    contentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Content' },
    variations: [{ type: Object }],
    engagementScore: { type: Object },
    caption: { type: String },
    hashtags: [{ type: String }],
    imagePrompt: { type: String },
    platform: { type: String },
    objective: { type: String },
    tone: { type: String },
    topic: { type: String },
  },
  error: {
    message: { type: String },
    statusCode: { type: Number },
    generationSource: { type: String },
    retryable: { type: Boolean, default: true },
  },
  timing: {
    startedAt: { type: Date },
    completedAt: { type: Date },
    cloudflareStartAt: { type: Date },
    cloudflareEndAt: { type: Date },
    cloudflareDurationMs: { type: Number },
    dbStartAt: { type: Date },
    dbEndAt: { type: Date },
    dbDurationMs: { type: Number },
    totalDurationMs: { type: Number },
  },
  retryCount: { type: Number, default: 0 },
  maxRetries: { type: Number, default: 2 },
  requestId: { type: String, index: true },
}, { timestamps: true });

contentGenerationJobSchema.index({ userId: 1, status: 1, createdAt: -1 });
contentGenerationJobSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

export default mongoose.model('ContentGenerationJob', contentGenerationJobSchema);
