import mongoose from 'mongoose';

const userSubscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  planId: { type: String, required: true },
  planName: { type: String, required: true },
  status: {
    type: String,
    enum: ['active', 'pending', 'cancelled', 'past_due'],
    default: 'active',
  },
  startDate: { type: Date },
  expiryDate: { type: Date },
  monthlyAmount: { type: Number, default: 0 },
  currency: { type: String, default: 'PKR' },
  isPaid: { type: Boolean, default: false },
  activationRequestedAt: { type: Date },
  activatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  activatedAt: { type: Date },
  cancelledAt: { type: Date },
}, { timestamps: true });

userSubscriptionSchema.index({ userId: 1 }, { unique: true });

export default mongoose.model('UserSubscription', userSubscriptionSchema);
