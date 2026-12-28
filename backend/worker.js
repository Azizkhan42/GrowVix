import ScheduledPost from './models/ScheduledPost.js';
import { performPublish } from './controllers/socialController.js';
import Competitor from './models/Competitor.js';
import { fetchInstagramData } from './services/apifyService.js';
import Post from './models/Post.js';
import { createNotification } from './services/notificationService.js';
import UserSubscription from './models/UserSubscription.js';
import User from './models/User.js';
import ContentGenerationJob from './models/ContentGenerationJob.js';
import { runGeneration, IN_FLIGHT_JOBS } from './controllers/contentController.js';

const CHECK_INTERVAL = 60 * 1000; // Check every 1 minute
const COMPETITOR_REFRESH_INTERVAL = 6 * 60 * 60 * 1000; // Refresh competitor data every 6 hours
const SUBSCRIPTION_EXPIRY_CHECK_INTERVAL = 60 * 60 * 1000; // Check expired subscriptions every hour
const GENERATION_JOB_INTERVAL = 5 * 1000; // Check for pending generation jobs every 5 seconds
const JOB_PROCESSING_TIMEOUT_MS = 45 * 1000; // Max time for a generation job

export const startWorker = () => {
  console.log('--- GrowVix Background Worker Started ---');

  setInterval(async () => {
    try {
      await processDuePosts();
    } catch (error) {
      console.error('[Worker Error]:', error.message);
    }
  }, CHECK_INTERVAL);

  setInterval(async () => {
    try {
      await refreshCompetitorData();
    } catch (error) {
      console.error('[Competitor Refresh Error]:', error.message);
    }
  }, COMPETITOR_REFRESH_INTERVAL);

  setInterval(async () => {
    try {
      await checkExpiredSubscriptions();
    } catch (error) {
      console.error('[Subscription Expiry Error]:', error.message);
    }
  }, SUBSCRIPTION_EXPIRY_CHECK_INTERVAL);

  setInterval(async () => {
    try {
      await processGenerationJobs();
    } catch (error) {
      console.error('[Generation Job Error]:', error.message);
    }
  }, GENERATION_JOB_INTERVAL);
};

async function processDuePosts() {
  const now = new Date();
  const duePosts = await ScheduledPost.find({
    status: { $in: ['pending', 'scheduled', 'approved'] },
    scheduledTime: { $lte: now }
  });

  if (duePosts.length > 0) {
    console.log(`[Worker] Found ${duePosts.length} due posts. Processing...`);
  }

  for (const post of duePosts) {
    try {
      console.log(`[Worker] Attempting to publish ${post.platform} post for user ${post.userId}...`);

      const result = await performPublish(post.userId, post.platform, post.content, post.imageUrl);

      post.status = 'published';
      post.publishedPostId = result.postId || '';
      post.publishedAt = new Date();
      await post.save();

      await createNotification({
        userId: post.userId,
        title: 'Scheduled Post Published',
        message: `Your scheduled ${post.platform} post has been published successfully.`,
        type: 'content_published',
        link: '/scheduler',
        metadata: { platform: post.platform, postId: result.postId, scheduledPostId: post._id.toString() }
      });

      console.log(`[Worker] Successfully published ${post.platform} post.`);
    } catch (error) {
      post.attempts += 1;
      post.lastError = error.message?.substring(0, 500) || 'Unknown error';

      if (post.attempts >= post.maxAttempts) {
        post.status = 'failed';
        console.error(`[Worker] Post failed permanently after ${post.attempts} attempts:`, error.message);

        await createNotification({
          userId: post.userId,
          title: 'Publishing Failed',
          message: `Your scheduled ${post.platform} post failed to publish after multiple attempts: ${post.lastError}`,
          type: 'publish_failed',
          link: '/scheduler',
          metadata: { platform: post.platform, error: post.lastError, scheduledPostId: post._id.toString() }
        });
      } else {
        const backoffMs = Math.min(1000 * 60 * 5, 1000 * 60 * Math.pow(2, post.attempts));
        post.scheduledTime = new Date(Date.now() + backoffMs);
        console.warn(`[Worker] Publish failed (attempt ${post.attempts}/${post.maxAttempts}). Retrying in ${Math.round(backoffMs / 60000)}min. Error: ${error.message}`);
      }
      await post.save();
    }
  }
}

async function refreshCompetitorData() {
  const threshold = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const competitors = await Competitor.find({
    profileData: { $exists: true },
    $or: [
      { 'profileData.lastUpdated': { $lt: threshold } },
      { 'profileData.lastUpdated': { $exists: false } }
    ]
  }).limit(20);

  for (const competitor of competitors) {
    const handle = competitor.instagramProfile || competitor.platforms?.find(p => p.platform === 'instagram')?.username;
    if (!handle) continue;

    console.log(`[Worker] Refreshing competitor data for "${competitor.name || handle}"...`);
    try {
      const data = await fetchInstagramData(handle, 15);
      if (data.unavailable) continue;

      await Competitor.updateOne(
        { _id: competitor._id },
        {
          'profileData.followers': data.profile.followers,
          'profileData.following': data.profile.following,
          'profileData.postCount': data.profile.postCount,
          'profileData.bio': data.profile.bio,
          'profileData.profileUrl': data.profile.profileUrl,
          'profileData.isVerified': data.profile.isVerified,
          'profileData.lastUpdated': data.profile.lastUpdated,
          lastAnalyzed: new Date()
        }
      );

      for (const post of data.posts) {
        const exists = await Post.findOne({
          competitorId: competitor._id,
          platform: 'instagram',
          $or: [{ postUrl: post.postUrl }, { rawId: post.rawId }]
        });
        if (!exists) {
          await Post.create({ competitorId: competitor._id, ...post });
        }
      }

      console.log(`[Worker] Refreshed "${competitor.name || handle}" (${data.posts.length} posts).`);
    } catch (error) {
      console.error(`[Worker] Failed to refresh "${competitor.name || handle}":`, error.message);
    }
  }
}

async function checkExpiredSubscriptions() {
  const now = new Date();

  const expiredSubscriptions = await UserSubscription.find({
    status: 'active',
    isPaid: true,
    expiryDate: { $lt: now },
  }).populate('userId', 'name email plan');

  if (expiredSubscriptions.length === 0) return;

  console.log(`[Worker] Found ${expiredSubscriptions.length} expired subscription(s). Reverting to Free.`);

  for (const sub of expiredSubscriptions) {
    try {
      sub.status = 'past_due';
      sub.planId = 'free';
      sub.planName = 'Free';
      sub.monthlyAmount = 0;
      sub.currency = 'PKR';
      sub.isPaid = false;
      await sub.save();

      const user = sub.userId;
      if (user) {
        user.plan = 'free';
        await user.save();

        await createNotification({
          userId: user._id,
          title: 'Subscription Expired',
          message: `Your ${sub.planName} subscription has expired. You have been reverted to the Free plan. Renew to regain access to premium features.`,
          type: 'subscription_expired',
          link: '/subscription',
          metadata: { previousPlan: sub.planName, expiredAt: now },
        });
      }
    } catch (error) {
      console.error(`[Worker] Failed to expire subscription ${sub._id}:`, error.message);
    }
  }
}

async function processGenerationJobs() {
  const STALE_JOB_MS = 10 * 60 * 1000; // Jobs stuck in processing for >10 minutes are stale

  try {
    // Recover stale jobs stuck in 'processing' state
    const staleJobs = await ContentGenerationJob.find({
      status: 'processing',
      updatedAt: { $lt: new Date(Date.now() - STALE_JOB_MS) },
    });

    for (const staleJob of staleJobs) {
      console.warn(`[Worker] Recovering stale job ${staleJob.jobId} (stuck in processing for >10min)`);
      staleJob.status = 'pending';
      staleJob.retryCount = 0;
      await staleJob.save();
    }

    // Atomically claim pending jobs using findOneAndUpdate to prevent duplicate processing
    const claimedJobs = [];
    for (let i = 0; i < 5; i++) {
    const claimed = await ContentGenerationJob.findOneAndUpdate(
        { status: 'pending' },
        { $set: { status: 'processing' }, $inc: { retryCount: 1 } },
        { sort: { createdAt: 1 }, returnDocument: 'after' }
      );
      if (!claimed) break;
      claimedJobs.push(claimed);
    }

    if (claimedJobs.length === 0 && staleJobs.length === 0) return;

    if (claimedJobs.length > 0) {
      console.log(`[Worker] Claimed ${claimedJobs.length} generation job(s) for processing.`);
    }

    for (const job of claimedJobs) {
      const inFlightKey = `generate:${job.userId}`;
      if (IN_FLIGHT_JOBS.has(inFlightKey)) {
        // Release the claim since another worker instance is handling this user
        job.status = 'pending';
        await job.save();
        continue;
      }

      try {
        IN_FLIGHT_JOBS.set(inFlightKey, job);

        console.log(`[OpenRouter] Job claimed: ${job.jobId}`);
        console.log(`[OpenRouter] Processing started for job ${job.jobId}`);

        const result = await runGeneration(job, {
          log: (stage, message, durationMs) => {
            console.log(`[OpenRouter][${job.jobId}][${stage}] ${message}${durationMs !== undefined ? ` (${durationMs}ms)` : ''}`);
          },
        });

        job.status = 'completed';
        job.result = result;
        job.timing.completedAt = new Date();
        if (job.timing && result.timing) {
          job.timing.openrouterDurationMs = result.timing.openrouterDurationMs;
          job.timing.dbDurationMs = result.timing.dbDurationMs;
          job.timing.totalDurationMs = result.timing.totalDurationMs;
        }
        await job.save();

        console.log(`[OpenRouter] Job completed: ${job.jobId}`);
      } catch (error) {
        console.error(`[Worker] Generation job ${job.jobId} failed:`, error.message);

        job.status = error.statusCode === 504 ? 'timeout' : 'failed';
        job.error = {
          message: error.message,
          statusCode: error.statusCode || 500,
          generationSource: 'openrouter',
          retryable: error.retryable !== false,
        };
        job.timing.completedAt = new Date();
        await job.save();

        if (error.retryable !== false && job.retryCount < job.maxRetries) {
          job.status = 'pending';
          await job.save();
          console.warn(`[Worker] Generation job ${job.jobId} will be retried (attempt ${job.retryCount}/${job.maxRetries})`);
        } else {
          try {
            await createNotification({
              userId: job.userId,
              title: 'Content Generation Failed',
              message: `Your content generation failed: ${error.message}`,
              type: 'content_generation_failed',
              link: '/content-generator',
              metadata: { jobId: job.jobId, error: error.message },
            });
          } catch (notifErr) {
            console.error('[Worker] Failed to create failure notification:', notifErr.message);
          }
        }
      } finally {
        IN_FLIGHT_JOBS.delete(inFlightKey);
      }
    }
  } catch (error) {
    console.error('[Worker] processGenerationJobs error:', error.message);
  }
}