// Client-side Stripe configuration
// This file is safe to import in client-side components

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
    magnets: 20,
    leadsPerMonth: 100,
    features: ["20 live Magnets", "100 responses per month", "All templates", "Analytics"]
  }
} as const;

export type PlanType = keyof typeof PLANS; 