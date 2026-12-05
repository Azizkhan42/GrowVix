import UserSubscription from '../models/UserSubscription.js';
import MonthlyUsage from '../models/MonthlyUsage.js';
import BusinessProfile from '../models/BusinessProfile.js';
import SocialAccount from '../models/SocialAccount.js';
import Competitor from '../models/Competitor.js';
import { getPlanDefinition } from '../config/planDefinitions.js';

const now = new Date();

/**
 * Resolve the user's current plan definition and subscription record.
 * Falls back to the Free plan if no subscription exists.
 */
export async function getUserSubscriptionInfo(userId) {
  let subscription = await UserSubscription.findOne({ userId });

  let planId = 'free';
  let status = 'active';
  let isPaid = false;

  if (subscription) {
    planId = subscription.planId;
    status = subscription.status;
    isPaid = subscription.isPaid;
  }

  const plan = getPlanDefinition(planId);

  return {
    planId,
    planName: plan.name,
    plan,
    status,
    isPaid,
    subscription,
  };
}

/**
 * Get current usage counters for the user for the current month.
 * Also returns live counts for non-monthly tracked resources.
 */
export async function getCurrentUsage(userId) {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  let usage = await MonthlyUsage.findOne({ userId, year, month });
  if (!usage) {
    usage = await MonthlyUsage.create({
      userId,
      year,
      month,
      aiContentGenerations: 0,
      aiImageGenerations: 0,
      competitorAnalyses: 0,
      scheduledPosts: 0,
      businessProfiles: 0,
      connectedSocialAccounts: 0,
    });
  }

  const [businessProfiles, connectedSocialAccounts, competitorAnalyses] =
    await Promise.all([
      BusinessProfile.countDocuments({ userId }),
      SocialAccount.countDocuments({ userId, isConnected: true }),
      Competitor.countDocuments({ userId }),
    ]);

  return {
    year,
    month,
    aiContentGenerations: usage.aiContentGenerations,
    aiImageGenerations: usage.aiImageGenerations,
    competitorAnalyses: usage.competitorAnalyses,
    scheduledPosts: usage.scheduledPosts,
    businessProfiles,
    connectedSocialAccounts,
    competitorAnalysesLive: competitorAnalyses,
  };
}

/**
 * Check whether a user can perform an action of the given usageType.
 * Returns { allowed, plan, limit, current } or throws a 403 error with upgrade message.
 */
export async function checkLimit(userId, usageType) {
  const { plan, status } = await getUserSubscriptionInfo(userId);
  const effectivePlanId = status === 'active' ? plan.id : 'free';
  const effectivePlan = getPlanDefinition(effectivePlanId);
  const limit = effectivePlan.limits[usageType];

  if (limit === undefined) {
    return { allowed: true, plan: effectivePlan, limit: null, current: null };
  }

  if (limit === 0 && effectivePlanId === 'free') {
    const usage = await getCurrentUsage(userId);
    const current = usage[usageType] ?? usage[`${usageType}Live`] ?? 0;
    if (current >= 0) {
      const err = new Error(upgradeMessage(usageType, effectivePlan));
      err.statusCode = 403;
      err.upgradeRequired = true;
      err.currentPlan = effectivePlan.name;
      err.limit = limit;
      err.current = current;
      throw err;
    }
  }

  const usage = await getCurrentUsage(userId);
  const current = usage[usageType] ?? usage[`${usageType}Live`] ?? 0;

  if (current >= limit) {
    const err = new Error(upgradeMessage(usageType, effectivePlan));
    err.statusCode = 403;
    err.upgradeRequired = true;
    err.currentPlan = effectivePlan.name;
    err.limit = limit;
    err.current = current;
    throw err;
  }

  return { allowed: true, plan: effectivePlan, limit, current };
}

/**
 * Increment a monthly usage counter after a successful operation.
 * Only meaningful for monthly-reset counters (aiContentGenerations, aiImageGenerations, scheduledPosts).
 */
export async function incrementUsage(userId, usageType) {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  await MonthlyUsage.findOneAndUpdate(
    { userId, year, month },
    { $inc: { [usageType]: 1 } },
    { upsert: true, new: true }
  );
}

/**
 * Reset monthly usage counters to zero for a user (call at month boundary or manually).
 */
export async function resetMonthlyUsage(userId) {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  await MonthlyUsage.findOneAndUpdate(
    { userId, year, month },
    {
      aiContentGenerations: 0,
      aiImageGenerations: 0,
      competitorAnalyses: 0,
      scheduledPosts: 0,
    },
    { upsert: true }
  );
}

/**
 * Build a user-facing upgrade message when a limit is reached.
 */
function upgradeMessage(usageType, plan) {
  const messages = {
    aiContentGenerations: `You have reached your monthly AI content generation limit (${plan.limits.aiContentGenerations}). Upgrade your plan to continue.`,
    aiImageGenerations: `You have reached your monthly AI image generation limit (${plan.limits.aiImageGenerations}). Upgrade your plan to continue.`,
    competitorAnalyses: `You have reached your competitor analysis limit (${plan.limits.competitorAnalyses}). Upgrade your plan to track more competitors.`,
    scheduledPosts: `You have reached your monthly scheduled posts limit (${plan.limits.scheduledPosts}). Upgrade your plan to schedule more posts.`,
    businessProfiles: `You have reached your business profile limit (${plan.limits.businessProfiles}). Upgrade your plan to add more business profiles.`,
    connectedSocialAccounts: `You have reached your connected social accounts limit (${plan.limits.connectedSocialAccounts}). Upgrade your plan to connect more accounts.`,
  };
  return messages[usageType] || 'Usage limit reached. Please upgrade your plan.';
}
