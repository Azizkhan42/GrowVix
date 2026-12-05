// Single source of truth for pricing across the whole app.
// Update prices/features here and they will reflect everywhere:
// the public Pricing page, the in-app Upgrade Plan modal, and the
// Subscription dashboard.
//
// All prices are in Pakistani Rupees (PKR / Rs.). Monthly billing only.
//
// `id` values must stay in sync with the backend (free | pro | agency).
export const PLANS = [
  {
    id: 'free',
    name: 'Free',
    priceMonthly: 0,
    currency: 'PKR',
    description: 'Essential tools to get started with AI marketing and business profiles.',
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
    cta: 'Get Started Free',
  },
  {
    id: 'pro',
    name: 'Professional',
    priceMonthly: 2499,
    currency: 'PKR',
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
    cta: 'Start Professional',
  },
  {
    id: 'agency',
    name: 'Business',
    priceMonthly: 5999,
    currency: 'PKR',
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
    cta: 'Choose Business',
  },
];

export function getPlan(planId) {
  return PLANS.find((p) => p.id === planId) || PLANS[0];
}

export function getPlanPrice(plan) {
  return plan.priceMonthly;
}

export function formatPrice(price) {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}
