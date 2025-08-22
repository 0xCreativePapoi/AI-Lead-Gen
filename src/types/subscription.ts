export type PlanType = 'FREE' | 'MONTHLY';

export type SubscriptionStatus = 'active' | 'canceled' | 'past_due';

export interface Subscription {
  id: string;
  userId: string;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  planType: PlanType;
  status: SubscriptionStatus;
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