export type PlanType = 'free' | 'monthly' | 'quarterly' | 'semi_annual';

export type SubscriptionStatus = 'trial' | 'active' | 'canceled' | 'past_due';

export interface Subscription {
  id: string;
  userId: string;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  planType: PlanType;
  status: SubscriptionStatus;
  trialEndsAt?: Date;
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  canceledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface SubscriptionWithUser extends Subscription {
  user: {
    id: string;
    email: string;
    name?: string;
  };
}

export interface CreateCheckoutSessionRequest {
  planType: PlanType;
  successUrl: string;
  cancelUrl: string;
}

export interface CreatePortalSessionRequest {
  returnUrl: string;
} 