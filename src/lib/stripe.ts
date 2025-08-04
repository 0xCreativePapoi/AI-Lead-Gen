import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  console.error('STRIPE_SECRET_KEY is not set in environment variables');
  // Don't throw error in client-side code
  if (typeof window === 'undefined') {
    throw new Error('STRIPE_SECRET_KEY is not set in environment variables');
  }
}

export const stripe = stripeSecretKey ? new Stripe(stripeSecretKey, {
  apiVersion: '2025-07-30.basil',
  typescript: true,
}) : null;

// Plan configurations
export const PLANS = {
  FREE: {
    name: "Free Trial",
    period: "14 days",
    price: 0,
    features: ["3 magnets", "100 leads/month", "Basic templates"]
  },
  MONTHLY: {
    name: "Monthly",
    period: "1 month", 
    price: 29,
    features: ["Unlimited magnets", "Unlimited leads", "All templates", "Analytics"]
  },
  QUARTERLY: {
    name: "Quarterly",
    period: "3 months",
    price: 79, // ~10% discount
    features: ["Unlimited magnets", "Unlimited leads", "All templates", "Analytics", "Priority support"]
  },
  SEMI_ANNUAL: {
    name: "Semi-Annual", 
    period: "6 months",
    price: 149, // ~15% discount
    features: ["Unlimited magnets", "Unlimited leads", "All templates", "Analytics", "Priority support", "Custom branding"]
  }
} as const;

export type PlanType = keyof typeof PLANS; 