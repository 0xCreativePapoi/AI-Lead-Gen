import { PLANS, PlanType } from './stripe-client';
import type { Subscription, SubscriptionStatus } from '@/types/subscription';

export function isSubscriptionActive(subscription: Subscription | null): boolean {
  if (!subscription) return false;
  
  if (subscription.status === 'active') return true;
  
  return false;
}

export function getPlanFeatures(planType: PlanType): string[] {
  return [...(PLANS[planType]?.features || [])];
}

export function getPlanPrice(planType: PlanType): number {
  return PLANS[planType]?.price || 0;
}

export function getPlanName(planType: PlanType): string {
  return PLANS[planType]?.name || 'Unknown Plan';
}

export function getPlanPeriod(planType: PlanType): string {
  return PLANS[planType]?.period || '';
}

export function getPlanMagnetLimit(planType: PlanType): number {
  return PLANS[planType]?.magnets || 1;
}

export function getPlanLeadLimit(planType: PlanType): number {
  return PLANS[planType]?.leadsPerMonth || 20;
}

export function canCreateMagnet(subscription: Subscription | null, currentMagnetCount: number): boolean {
  if (!subscription) return currentMagnetCount < 1; // Free plan limit
  
  const planType = subscription.planType;
  const magnetLimit = getPlanMagnetLimit(planType);
  
  return currentMagnetCount < magnetLimit;
}

export function canCaptureLeads(subscription: Subscription | null, currentMonthLeads: number): boolean {
  if (!subscription) return currentMonthLeads < 20; // Free plan limit
  
  const planType = subscription.planType;
  const leadLimit = getPlanLeadLimit(planType);
  
  return currentMonthLeads < leadLimit;
}

export function getRemainingMagnets(subscription: Subscription | null, currentMagnetCount: number): number {
  if (!subscription) return Math.max(0, 1 - currentMagnetCount);
  
  const planType = subscription.planType;
  const magnetLimit = getPlanMagnetLimit(planType);
  
  return Math.max(0, magnetLimit - currentMagnetCount);
}

export function getRemainingLeads(subscription: Subscription | null, currentMonthLeads: number): number {
  if (!subscription) return Math.max(0, 20 - currentMonthLeads);
  
  const planType = subscription.planType;
  const leadLimit = getPlanLeadLimit(planType);
  
  return Math.max(0, leadLimit - currentMonthLeads);
} 