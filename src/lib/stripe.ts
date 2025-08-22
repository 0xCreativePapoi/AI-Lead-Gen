import Stripe from 'stripe';

// This file should only be imported on the server side
// Client-side code should not access this file

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  console.error('STRIPE_SECRET_KEY is not set in environment variables');
  throw new Error('STRIPE_SECRET_KEY is not set in environment variables');
}

export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2025-07-30.basil',
  typescript: true,
});

// Plan configurations - Updated to new pricing structure
export const PLANS = {
  FREE: {
    name: "Free",
    period: "month",
    price: 0,
    magnets: 1,
    leadsPerMonth: 20,
    features: ["1 live Magnet", "20 responses per month", "Basic templates"]
  },
  MONTHLY: {
    name: "Monthly",
    period: "month", 
    price: 29,
    magnets: 5,
    leadsPerMonth: 100,
    features: ["5 live Magnets", "100 responses per month", "All templates", "Analytics"]
  }
} as const;

export type PlanType = keyof typeof PLANS; 