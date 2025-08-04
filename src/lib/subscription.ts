import { PLANS, PlanType } from './stripe';
import type { Subscription, SubscriptionStatus } from '@/types/subscription';

export function getTrialEndDate(): Date {
  const trialEnd = new Date();
  trialEnd.setDate(trialEnd.getDate() + 14); // 14 days trial
  return trialEnd;
}

export function isSubscriptionActive(subscription: Subscription | null): boolean {
  if (!subscription) return false;
  
  if (subscription.status === 'active') return true;
  if (subscription.status === 'trial' && subscription.trialEndsAt && subscription.trialEndsAt > new Date()) return true;
  
  return false;
}

export function isTrialExpired(subscription: Subscription | null): boolean {
  if (!subscription) return true;
  
  if (subscription.status === 'trial' && subscription.trialEndsAt) {
    return subscription.trialEndsAt <= new Date();
  }
  
  return false;
}

export function getDaysLeftInTrial(subscription: Subscription | null): number {
  if (!subscription || !subscription.trialEndsAt) return 0;
  
  const now = new Date();
  const trialEnd = new Date(subscription.trialEndsAt);
  const diffTime = trialEnd.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return Math.max(0, diffDays);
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

export function canCreateMagnet(subscription: Subscription | null, currentMagnetCount: number): boolean {
  if (!subscription) return currentMagnetCount < 3; // Free trial limit
  
  if (subscription.planType === 'free') {
    return currentMagnetCount < 3;
  }
  
  // Paid plans have unlimited magnets
  return true;
}

export function canCaptureLeads(subscription: Subscription | null, currentMonthLeads: number): boolean {
  if (!subscription) return currentMonthLeads < 100; // Free trial limit
  
  if (subscription.planType === 'free') {
    return currentMonthLeads < 100;
  }
  
  // Paid plans have unlimited leads
  return true;
} 