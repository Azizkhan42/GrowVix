import SubscriptionPlan from '../models/SubscriptionPlan.js';
import { ALL_PLANS } from './planDefinitions.js';

export async function seedSubscriptionPlans() {
  try {
    for (const plan of ALL_PLANS) {
      await SubscriptionPlan.findOneAndUpdate(
        { planId: plan.id },
        {
          planId: plan.id,
          name: plan.name,
          priceMonthly: plan.priceMonthly,
          currency: plan.currency,
          description: plan.description,
          isPaid: plan.isPaid,
          popular: plan.popular,
          features: plan.features,
          limits: plan.limits,
          isActive: true,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
    console.log('✅ Subscription plans seeded');
  } catch (error) {
    console.error('❌ Failed to seed subscription plans:', error.message);
  }
}
