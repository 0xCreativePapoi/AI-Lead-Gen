"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { loadStripe } from "@stripe/stripe-js";
import { getPlanName, getPlanPrice, getPlanPeriod, getDaysLeftInTrial, isSubscriptionActive } from "@/lib/subscription";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

interface Subscription {
  id: string;
  planType: string;
  status: string;
  trialEndsAt?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  canceledAt?: string;
  isActive: boolean;
  daysLeftInTrial: number;
}

export default function BillingPage() {
  const { isSignedIn, user } = useUser();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    if (isSignedIn) {
      fetchSubscription();
    }
  }, [isSignedIn]);

  const fetchSubscription = async () => {
    try {
      const response = await fetch("/api/subscriptions/current");
      if (response.ok) {
        const data = await response.json();
        setSubscription(data.subscription);
      }
    } catch (error) {
      console.error("Error fetching subscription:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleManageBilling = async () => {
    try {
      setPortalLoading(true);
      const response = await fetch("/api/stripe/create-portal-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          returnUrl: `${window.location.origin}/account/billing`,
        }),
      });

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error("Error creating portal session:", error);
    } finally {
      setPortalLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-50 dark:bg-gray-950 min-h-screen">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-950 min-h-screen">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-4xl mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Billing & Subscription
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your subscription and billing information
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Current Plan */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Current Plan
          </h2>

          {subscription ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {getPlanName(subscription.planType as any)}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    ${getPlanPrice(subscription.planType as any)}/{getPlanPeriod(subscription.planType as any)}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      subscription.isActive
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                    }`}
                  >
                    {subscription.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>

              {subscription.status === "trial" && subscription.daysLeftInTrial > 0 && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 text-blue-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    <span className="text-blue-800 dark:text-blue-200">
                      {subscription.daysLeftInTrial} days left in your free trial
                    </span>
                  </div>
                </div>
              )}

              {subscription.currentPeriodEnd && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  <p>Next billing date: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}</p>
                </div>
              )}

              <div className="flex gap-4">
                <button
                  onClick={handleManageBilling}
                  disabled={portalLoading}
                  className="bg-brand-500 hover:bg-brand-600 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {portalLoading ? "Loading..." : "Manage Billing"}
                </button>
                <button
                  onClick={() => window.location.href = "/pricing"}
                  className="bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-900 dark:text-white px-6 py-2 rounded-lg font-medium"
                >
                  Change Plan
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">🎯</div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                No Active Subscription
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                You're currently on the free trial. Upgrade to unlock all features.
              </p>
              <button
                onClick={() => window.location.href = "/pricing"}
                className="bg-brand-500 hover:bg-brand-600 text-white px-6 py-3 rounded-lg font-medium"
              >
                View Plans
              </button>
            </div>
          )}
        </div>

        {/* Usage Stats */}
        {/* <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Magnet Usage
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Magnets Created</span>
                <span className="font-semibold text-gray-900 dark:text-white">0</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Leads Captured</span>
                <span className="font-semibold text-gray-900 dark:text-white">0</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Plan Limits
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Magnets Limit</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {subscription?.planType === "FREE" ? "3" : "Unlimited"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Leads Limit</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {subscription?.planType === "FREE" ? "100/month" : "Unlimited"}
                </span>
              </div>
            </div>
          </div>
        </div> */}
      </div>
    </div>
  );
} 