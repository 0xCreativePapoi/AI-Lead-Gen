"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { loadStripe } from "@stripe/stripe-js";
import { getPlanName, getPlanPrice, getPlanPeriod, isSubscriptionActive, getPlanMagnetLimit, getPlanLeadLimit } from "@/lib/subscription";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

interface Subscription {
  id: string;
  planType: string;
  status: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  canceledAt?: string;
  isActive: boolean;
}

interface Usage {
  magnetCount: number;
  leadCount: number;
  magnetLimit: number;
  leadLimit: number;
  remainingMagnets: number;
  remainingLeads: number;
}

export default function BillingPage() {
  const { isSignedIn, user } = useUser();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [loading, setLoading] = useState(true);
  const [usageLoading, setUsageLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  // Check for subscription creation success
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const subscriptionCreated = urlParams.get('subscription_created');
    
    if (subscriptionCreated === 'true') {
      setShowSuccessMessage(true);
      // Remove the query parameter
      window.history.replaceState({}, document.title, window.location.pathname);
      
      // Auto-hide success message after 5 seconds
      setTimeout(() => setShowSuccessMessage(false), 5000);
      
      // Refresh subscription data
      fetchSubscription();
    }
  }, []);

  // Poll for subscription updates every 10 seconds
  useEffect(() => {
    if (!subscription && isSignedIn) {
      const interval = setInterval(() => {
        console.log("🔍 Polling for subscription updates...");
        fetchSubscription();
      }, 10000); // Check every 10 seconds

      return () => clearInterval(interval);
    }
  }, [subscription, isSignedIn]);

  useEffect(() => {
    if (isSignedIn) {
      fetchSubscription();
      fetchUsage();
    }
  }, [isSignedIn]);

  const fetchSubscription = async () => {
    try {
      console.log("🔍 Fetching subscription data...");
      const response = await fetch("/api/subscriptions/current");
      console.log("Response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log("Subscription data received:", data);
        
        if (data.subscription) {
          console.log("✅ Subscription found:", {
            planType: data.subscription.planType,
            status: data.subscription.status,
            isActive: data.subscription.isActive
          });
        } else {
          console.log("❌ No subscription found in response");
        }
        
        setSubscription(data.subscription);
      } else {
        console.error("Failed to fetch subscription:", response.status, response.statusText);
      }
    } catch (error) {
      console.error("Error fetching subscription:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsage = async () => {
    try {
      setUsageLoading(true);
      console.log("🔍 Fetching usage data...");
      const response = await fetch("/api/usage");
      console.log("Usage response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log("Usage data received:", data);
        
        if (data.usage) {
          console.log("✅ Usage found:", {
            magnetCount: data.usage.magnetCount,
            leadCount: data.usage.leadCount,
            magnetLimit: data.usage.magnetLimit,
            leadLimit: data.usage.leadLimit
          });
        } else {
          console.log("❌ No usage data found in response");
        }
        
        setUsage(data.usage);
      } else {
        console.error("Failed to fetch usage:", response.status, response.statusText);
      }
    } catch (error) {
      console.error("Error fetching usage:", error);
    } finally {
      setUsageLoading(false);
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Billing & Subscription
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Manage your subscription and billing information
              </p>
            </div>
            {/* <div className="flex gap-2">
              <button
                onClick={async () => {
                  try {
                    const response = await fetch("/api/debug/stripe-subscription");
                    const data = await response.json();
                    console.log("🔍 Debug subscription data:", data);
                    alert("Check console for debug info");
                  } catch (error) {
                    console.error("Debug error:", error);
                  }
                }}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm"
              >
                Debug Subscription
              </button>
              {subscription?.planType === 'MONTHLY' && (
                <button
                  onClick={async () => {
                    try {
                      const response = await fetch("/api/debug/all-subscriptions");
                      const data = await response.json();
                      console.log("🔍 All users subscription data:", data);
                      alert("Check console for all users data");
                    } catch (error) {
                      console.error("Debug all users error:", error);
                    }
                  }}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm"
                >
                  Debug All Users
                </button>
              )}
              <button
                onClick={async () => {
                  try {
                    const response = await fetch("/api/debug/test-subscription", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ planType: "MONTHLY" })
                    });
                    const data = await response.json();
                    console.log("🔍 Test subscription result:", data);
                    if (data.subscription) {
                      alert("Test subscription created! Check console for details.");
                      // Refresh the page to show the new subscription
                      window.location.reload();
                    } else {
                      alert("Test failed: " + (data.error || "Unknown error"));
                    }
                  } catch (error) {
                    console.error("Test subscription error:", error);
                    alert("Test failed: " + error);
                  }
                }}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm"
              >
                Test Subscription
              </button>
              <button
                onClick={async () => {
                  try {
                    const response = await fetch("/api/debug/webhook-test", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ test: "webhook" })
                    });
                    const data = await response.json();
                    console.log("🔍 Webhook test result:", data);
                    alert("Webhook test completed! Check console for details.");
                  } catch (error) {
                    console.error("Webhook test error:", error);
                    alert("Webhook test failed: " + error);
                  }
                }}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm"
              >
                Test Webhook
              </button>
              <button
                onClick={async () => {
                  try {
                    const response = await fetch("/api/debug/webhook-status");
                    const data = await response.json();
                    console.log("🔍 Webhook status:", data);
                    alert("Check console for webhook configuration instructions!");
                  } catch (error) {
                    console.error("Webhook status error:", error);
                    alert("Webhook status check failed: " + error);
                  }
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
              >
                Webhook Status
              </button>
              <button
                onClick={async () => {
                  try {
                    console.log("🔍 Manually checking subscription status...");
                    await fetchSubscription();
                    await fetchUsage();
                    alert("Subscription status refreshed! Check the page for updates.");
                  } catch (error) {
                    console.error("Manual refresh error:", error);
                    alert("Refresh failed: " + error);
                  }
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
              >
                Check Status
              </button>
              <button
                onClick={async () => {
                  try {
                    console.log("🔍 Creating direct subscription...");
                    const response = await fetch("/api/stripe/create-subscription", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ planType: "MONTHLY" })
                    });
                    const data = await response.json();
                    console.log("🔍 Direct subscription result:", data);
                    if (data.subscription) {
                      alert("Direct subscription created! Refreshing page...");
                      window.location.reload();
                    } else {
                      alert("Direct subscription failed: " + (data.error || "Unknown error"));
                    }
                  } catch (error) {
                    console.error("Direct subscription error:", error);
                    alert("Direct subscription failed: " + error);
                  }
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm"
              >
                Direct Subscribe
              </button>
              <button
                onClick={async () => {
                  try {
                    console.log("🔍 Debugging subscription data...");
                    const [subResponse, usageResponse] = await Promise.all([
                      fetch("/api/subscriptions/current"),
                      fetch("/api/usage")
                    ]);
                    
                    const subData = await subResponse.json();
                    const usageData = await usageResponse.json();
                    
                    console.log("🔍 Raw subscription data:", subData);
                    console.log("🔍 Raw usage data:", usageData);
                    
                    alert("Check console for raw subscription and usage data!");
                  } catch (error) {
                    console.error("Debug error:", error);
                    alert("Debug failed: " + error);
                  }
                }}
                className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg text-sm"
              >
                Debug Data
              </button>
            </div> */}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Success Message */}
        {/* {showSuccessMessage && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-green-800">
                  🎉 Subscription activated successfully! You now have access to 20 magnets and 100 leads.
                </p>
              </div>
            </div>
          </div>
        )} */}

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

              {subscription.currentPeriodEnd && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  <p>Next billing date: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}</p>
                </div>
              )}

              <div className="flex gap-4">
                {/* <button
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
                </button> */}
                <button
                  onClick={() => window.location.href = "/pricing"}
                  className="bg-brand-500 hover:bg-brand-600 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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
                You're currently on the free plan. Upgrade to unlock more features and higher limits.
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
        {usageLoading ? (
          <div className="grid md:grid-cols-2 gap-8 mb-8">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
              </div>
            </div>
          </div>
        ) : usage ? (
          <div className="grid md:grid-cols-2 gap-8 mb-8">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Magnet Usage
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-400">Magnets Created</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {usage.magnetCount}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-400">Remaining Magnets</span>
                  <span className={`font-semibold ${
                    usage.remainingMagnets > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {usage.remainingMagnets}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-brand-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min((usage.magnetCount / usage.magnetLimit) * 100, 100)}%` }}
                  ></div>
                </div>
                <div className="text-xs text-gray-500 text-center">
                  {usage.magnetCount} of {usage.magnetLimit} magnets used
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Lead Capture Usage
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-400">Leads This Month</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {usage.leadCount}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-400">Remaining Leads</span>
                  <span className={`font-semibold ${
                    usage.remainingLeads > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {usage.remainingLeads}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-brand-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min((usage.leadCount / usage.leadLimit) * 100, 100)}%` }}
                  ></div>
                </div>
                <div className="text-xs text-gray-500 text-center">
                  {usage.leadCount} of {usage.leadLimit} leads used this month
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Plan Limits Summary */}
        {subscription && (
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Plan Limits & Features
            </h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">Current Plan Features</h4>
                <ul className="space-y-2">
                  <li className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    {getPlanMagnetLimit(subscription.planType as any)} live magnets
                  </li>
                  <li className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    {getPlanLeadLimit(subscription.planType as any)} leads per month
                  </li>
                  <li className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    All templates & analytics
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">Upgrade Benefits</h4>
                <ul className="space-y-2">
                  <li className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 text-blue-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Unlimited magnets
                  </li>
                  <li className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 text-blue-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Unlimited leads per month
                  </li>
                  <li className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <svg className="w-4 h-4 text-blue-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Priority support
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 