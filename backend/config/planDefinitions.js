/**
 * Server-side source of truth for GrowVix subscription plans.
 * All prices are in Pakistani Rupees (PKR / Rs.).
 *
 * This is the single source of truth for plan limits, features and pricing.
 * Import `getPlanDefinition(planId)` and `ALL_PLANS` wherever plan data is needed.
 */

export const PLAN_DEFINITIONS = {
  free: {
    id: 'free',
    name: 'Free',
    priceMonthly: 0,
    currency: 'PKR',
    billingCycle: 'monthly',
    description: 'Essential tools to get started with AI marketing.',
    popular: false,
    isPaid: false,
    features: [
      '1 business profile',
      '1 competitor analysis',
      '10 AI content generations per month',
      '5 AI image generations per month',
      'Basic marketing recommendations',
      'Basic content calendar',
      'Basic dashboard analytics',
      'Manual content creation',
      'No automatic social media publishing',
      'No team collaboration',
    ],
    limits: {
      businessProfiles: 1,
      competitorAnalyses: 1,
      aiContentGenerations: 10,
      aiImageGenerations: 5,
      scheduledPosts: 0,
      connectedSocialAccounts: 0,
    },
  },
  pro: {
    id: 'pro',
    name: 'Professional',
    priceMonthly: 2499,
    currency: 'PKR',
    billingCycle: 'monthly',
    description: 'Advanced AI capabilities and social publishing for growing businesses.',
    popular: true,
    isPaid: true,
    features: [
      '1 business profile',
      'Up to 5 competitors',
      '100 AI content generations per month',
      '50 AI image generations per month',
      'Advanced competitor analysis',
      'AI marketing recommendations',
      'Complete 30-day marketing plan',
      'Advanced content calendar',
      'Social media scheduling and publishing',
      'Up to 3 connected social accounts',
      '60 scheduled posts per month',
      'Content editing and approval',
      'Advanced marketing analytics',
      'Priority email support',
    ],
    limits: {
      businessProfiles: 1,
      competitorAnalyses: 5,
      aiContentGenerations: 100,
      aiImageGenerations: 50,
      scheduledPosts: 60,
      connectedSocialAccounts: 3,
    },
  },
  agency: {
    id: 'agency',
    name: 'Business',
    priceMonthly: 5999,
    currency: 'PKR',
    billingCycle: 'monthly',
    description: 'Multi-business profiles and team collaboration for agencies and enterprises.',
    popular: false,
    isPaid: true,
    features: [
      'Up to 5 business profiles',
      'Up to 10 competitors per business',
      '500 AI content generations per month',
      '200 AI image generations per month',
      'Advanced competitor analysis',
      'Advanced AI marketing recommendations',
      'Multiple 30-day marketing plans',
      'Advanced content calendar',
      'Social media scheduling and publishing',
      'Up to 15 connected social accounts',
      '300 scheduled posts per month',
      'Team collaboration (up to 5 members)',
      'Content approval workflows',
      'Advanced marketing analytics',
      'Reports and exports',
      'Team roles and permissions',
      'Priority support',
    ],
    limits: {
      businessProfiles: 5,
      competitorAnalyses: 10,
      aiContentGenerations: 500,
      aiImageGenerations: 200,
      scheduledPosts: 300,
      connectedSocialAccounts: 15,
    },
  },
};

export const ALL_PLANS = Object.values(PLAN_DEFINITIONS);

export function getPlanDefinition(planId) {
  return PLAN_DEFINITIONS[planId] || PLAN_DEFINITIONS.free;
}

export function isPaidPlan(planId) {
  const plan = getPlanDefinition(planId);
  return plan ? plan.isPaid : false;
}

export function formatPrice(price, currency = 'PKR') {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}
