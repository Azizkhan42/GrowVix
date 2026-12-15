import User from '../../models/User.js';
import UserSubscription from '../../models/UserSubscription.js';
import SubscriptionPlan from '../../models/SubscriptionPlan.js';
import BusinessProfile from '../../models/BusinessProfile.js';
import Content from '../../models/Content.js';
import ScheduledPost from '../../models/ScheduledPost.js';
import SocialAccount from '../../models/SocialAccount.js';
import MonthlyUsage from '../../models/MonthlyUsage.js';
import Competitor from '../../models/Competitor.js';
import CompetitorAnalysis from '../../models/CompetitorAnalysis.js';
import Notification from '../../models/Notification.js';
import AdminAuditLog from '../../models/AdminAuditLog.js';
import Post from '../../models/Post.js';

const now = new Date();
const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalBusinessProfiles,
      totalSubscriptions,
      freePlanUsers,
      proPlanUsers,
      agencyPlanUsers,
      activeSubscriptions,
      pendingSubscriptions,
      cancelledSubscriptions,
      totalAiContent,
      totalAiImages,
      totalCompetitorAnalyses,
      totalScheduledPosts,
      publishedPosts,
      failedPosts,
      totalCompetitors,
      recentUsers,
      recentSubscriptions,
      recentSocialConnections,
      recentContent,
      recentPublished,
      systemEvents,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'user', isActive: { $ne: false } }),
      User.countDocuments({ isActive: false }),
      BusinessProfile.countDocuments({}),
      UserSubscription.countDocuments({}),
      User.countDocuments({ plan: 'free' }),
      User.countDocuments({ plan: 'pro' }),
      User.countDocuments({ plan: 'agency' }),
      UserSubscription.countDocuments({ status: 'active' }),
      UserSubscription.countDocuments({ status: 'pending' }),
      UserSubscription.countDocuments({ status: 'cancelled' }),
      MonthlyUsage.aggregate([{ $group: { _id: null, total: { $sum: '$aiContentGenerations' } } }]).then(r => r[0]?.total || 0),
      MonthlyUsage.aggregate([{ $group: { _id: null, total: { $sum: '$aiImageGenerations' } } }]).then(r => r[0]?.total || 0),
      CompetitorAnalysis.countDocuments({}),
      ScheduledPost.countDocuments({}),
      ScheduledPost.countDocuments({ status: 'published' }),
      ScheduledPost.countDocuments({ status: 'failed' }),
      Competitor.countDocuments({}),
      User.find({}).sort({ createdAt: -1 }).limit(5).select('name email plan createdAt role'),
      UserSubscription.find({ status: 'active' }).sort({ updatedAt: -1 }).limit(5).populate('userId', 'name email plan'),
      SocialAccount.find({}).sort({ connectedAt: -1 }).limit(5).populate('userId', 'name email'),
      Content.find({}).sort({ createdAt: -1 }).limit(5).populate('userId', 'name email'),
      ScheduledPost.find({ status: 'published' }).sort({ publishedAt: -1 }).limit(5).populate('userId', 'name email'),
      AdminAuditLog.find({}).sort({ createdAt: -1 }).limit(10).populate('adminId', 'name email'),
    ]);

    const userGrowth = await User.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const subscriptionRevenue = await UserSubscription.aggregate([
      { $match: { status: 'active', isPaid: true } },
      { $group: { _id: null, total: { $sum: '$monthlyAmount' }, count: { $sum: 1 } } },
    ]);

    const planDistribution = await User.aggregate([
      { $group: { _id: '$plan', count: { $sum: 1 } } },
    ]);

    const aiUsageTrend = await MonthlyUsage.aggregate([
      { $match: { year: now.getFullYear(), month: now.getMonth() + 1 } },
      { $group: { _id: null, content: { $sum: '$aiContentGenerations' }, images: { $sum: '$aiImageGenerations' } } },
    ]);

    const publishingActivity = await ScheduledPost.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          published: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
          failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
          total: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      stats: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        totalAgencies: 0,
        totalFreelancers: 0,
        totalBusinessOwners: 0,
        totalBusinessProfiles,
        totalSubscriptions,
        freePlanUsers,
        proPlanUsers,
        businessPlanUsers: agencyPlanUsers,
        totalActiveSubscriptions: activeSubscriptions,
        pendingSubscriptions,
        cancelledSubscriptions,
        totalAiContentGenerations: totalAiContent,
        totalAiImageGenerations: totalAiImages,
        totalCompetitorAnalyses,
        totalScheduledPosts,
        totalPublishedPosts: publishedPosts,
        failedPublishingAttempts: failedPosts,
        totalCompetitors,
        monthlyRevenue: subscriptionRevenue[0]?.total || 0,
        paidSubscriptionCount: subscriptionRevenue[0]?.count || 0,
      },
      charts: {
        userGrowth,
        planDistribution,
        monthlyRevenue: [{ month: now.toLocaleString('default', { month: 'long' }), revenue: subscriptionRevenue[0]?.total || 0 }],
        aiUsage: aiUsageTrend[0] || { content: 0, images: 0 },
        publishingActivity,
      },
      recent: {
        users: recentUsers,
        subscriptions: recentSubscriptions,
        socialConnections: recentSocialConnections,
        content: recentContent,
        publishedPosts: recentPublished,
        systemEvents,
      },
    });
  } catch (error) {
    console.error('[Admin Dashboard] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getSystemHealth = async (req, res) => {
  const checks = [];

  try {
    checks.push({
      service: 'Backend API',
      status: 'operational',
      message: 'API is responding',
    });
  } catch (e) {
    checks.push({ service: 'Backend API', status: 'degraded', message: e.message });
  }

  try {
    await User.countDocuments({});
    checks.push({
      service: 'MongoDB',
      status: 'operational',
      message: 'Database connection active',
    });
  } catch (e) {
    checks.push({ service: 'MongoDB', status: 'down', message: e.message });
  }

  const geminiKey = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here';
  checks.push({
    service: 'Gemini AI',
    status: geminiKey ? 'configured' : 'not_configured',
    message: geminiKey ? 'API key is present' : 'API key not configured',
  });

  const apifyKey = process.env.APIFY_API_TOKEN && process.env.APIFY_API_TOKEN.startsWith('apify_api_');
  checks.push({
    service: 'Apify',
    status: apifyKey ? 'configured' : 'not_configured',
    message: apifyKey ? 'API token is present' : 'API token not configured',
  });

  const cfToken = process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_API_TOKEN.startsWith('cfut_');
  checks.push({
    service: 'Image Generation',
    status: cfToken ? 'configured' : 'not_configured',
    message: cfToken ? 'Cloudflare token is present' : 'Cloudflare token not configured',
  });

  const fbId = process.env.FACEBOOK_CLIENT_ID && !process.env.FACEBOOK_CLIENT_ID.startsWith('your_');
  checks.push({
    service: 'Facebook',
    status: fbId ? 'configured' : 'not_configured',
    message: fbId ? 'OAuth client configured' : 'OAuth client not configured',
  });

  const liId = process.env.LINKEDIN_CLIENT_ID && !process.env.LINKEDIN_CLIENT_ID.startsWith('your_');
  checks.push({
    service: 'LinkedIn',
    status: liId ? 'configured' : 'not_configured',
    message: liId ? 'OAuth client configured' : 'OAuth client not configured',
  });

  try {
    const workerPosts = await ScheduledPost.countDocuments({ status: 'pending' });
    checks.push({
      service: 'Background Worker',
      status: 'operational',
      message: `Worker active, ${workerPosts} pending posts in queue`,
    });
  } catch (e) {
    checks.push({ service: 'Background Worker', status: 'unknown', message: 'Cannot verify worker status' });
  }

  res.json({ services: checks, timestamp: now.toISOString() });
};
