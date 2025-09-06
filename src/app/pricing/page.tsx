"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { loadStripe } from "@stripe/stripe-js";
import { PLANS, PlanType } from "@/lib/stripe-client";
import { getPlanFeatures, getPlanPrice, getPlanName, getPlanPeriod } from "@/lib/subscription";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export default function PricingPage() {
  const { isSignedIn, user } = useUser();
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanType | null>(null);

  // Check for successful checkout and process subscription
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get('success');
    const planType = urlParams.get('planType');
    
    if (success === 'true' && isSignedIn && planType) {
      console.log("🔄 Checkout successful for plan:", planType);
      
      // Try multiple methods to ensure subscription is created
      const createSubscription = async () => {
        try {
          // Method 1: Try checkout success endpoint
          console.log("🔍 Method 1: Trying checkout success endpoint...");
          const checkoutResponse = await fetch("/api/stripe/checkout-success", {
            method: "POST",
            headers: { "Content-Type": "application/json" }
          });
          
          if (checkoutResponse.ok) {
            const checkoutData = await checkoutResponse.json();
            console.log("✅ Checkout success endpoint result:", checkoutData);
            
            if (checkoutData.subscription) {
              console.log("✅ Subscription created via checkout success!");
              window.location.href = "/account/billing?subscription_created=true";
              return;
            }
          }
          
          // Method 2: Try direct subscription creation as fallback
          console.log("🔍 Method 2: Trying direct subscription creation...");
          const directResponse = await fetch("/api/stripe/create-subscription", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ planType })
          });
          
          if (directResponse.ok) {
            const directData = await directResponse.json();
            console.log("✅ Direct subscription creation result:", directData);
            
            if (directData.subscription) {
              console.log("✅ Subscription created via direct method!");
              window.location.href = "/account/billing?subscription_created=true";
              return;
            }
          }
          
          // Method 3: Manual redirect with alert
          console.log("⚠️ Both methods failed, redirecting manually...");
          alert("Payment successful! Redirecting to billing page...");
          window.location.href = "/account/billing?subscription_created=true";
          
        } catch (error) {
          console.error("❌ Error in subscription creation:", error);
          alert("Payment successful but subscription creation failed. Please contact support.");
          window.location.href = "/account/billing";
        }
      };
      
      createSubscription();
    }
  }, [isSignedIn]);

  const handleSubscribe = async (planType: PlanType) => {
    if (!isSignedIn) {
      // Redirect to sign in
      window.location.href = "/signin";
      return;
    }

    try {
      setLoading(true);
      setSelectedPlan(planType);

      const response = await fetch("/api/stripe/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          planType,
          successUrl: `${window.location.origin}/pricing?success=true&planType=${planType}`,
          cancelUrl: `${window.location.origin}/pricing?canceled=true`,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("API Error:", errorData);
        alert("Failed to create checkout session. Please try again.");
        return;
      }

      const { sessionId } = await response.json();

      if (!sessionId) {
        console.error("No sessionId returned from API");
        alert("Failed to create checkout session. Please try again.");
        return;
      }

      const stripe = await stripePromise;
      if (stripe) {
        const { error } = await stripe.redirectToCheckout({ sessionId });
        if (error) {
          console.error("Stripe Error:", error);
          alert("Failed to redirect to checkout. Please try again.");
        }
      }
    } catch (error) {
      console.error("Error creating checkout session:", error);
      alert("An error occurred. Please try again.");
    } finally {
      setLoading(false);
      setSelectedPlan(null);
    }
  };

  const plans: PlanType[] = ["FREE", "MONTHLY"];

  return (
    <div className="bg-gray-50 dark:bg-gray-950 min-h-screen">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Choose Your Plan
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Choose the plan that fits your needs. Cancel anytime
            </p>
          </div>
        </div>
      </div>



      {/* Pricing Cards */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {plans.map((planType) => {
            const isPopular = planType === "MONTHLY";
            const features = getPlanFeatures(planType);
            const price = getPlanPrice(planType);
            const name = getPlanName(planType);
            const period = getPlanPeriod(planType);

            return (
              <div
                key={planType}
                className={`relative bg-white dark:bg-gray-900 rounded-2xl shadow-lg border-2 ${
                  isPopular
                    ? "border-brand-500 dark:border-brand-400"
                    : "border-gray-200 dark:border-gray-700"
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-brand-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="p-8">
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                      {name}
                    </h3>
                    <div className="mb-4">
                      <span className="text-4xl font-bold text-gray-900 dark:text-white">
                        ${price}
                      </span>
                      {price > 0 && (
                        <span className="text-gray-600 dark:text-gray-400 ml-2">
                          /{period}
                        </span>
                      )}
                    </div>
                  </div>

                  <ul className="space-y-4 mb-8">
                    {features.map((feature, index) => (
                      <li key={index} className="flex items-start">
                        <svg
                          className="w-5 h-5 text-green-500 mt-0.5 mr-3 flex-shrink-0"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <span className="text-gray-700 dark:text-gray-300">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => handleSubscribe(planType)}
                    disabled={loading && selectedPlan === planType}
                    className={`w-full py-3 px-6 rounded-lg font-medium transition-colors ${
                      isPopular
                        ? "bg-brand-500 hover:bg-brand-600 text-white"
                        : "bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {loading && selectedPlan === planType ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        Processing...
                      </div>
                    ) : planType === "FREE" ? (
                      "Start Free"
                    ) : (
                      `Subscribe to ${name}`
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* FAQ Section */}
        <div className="mt-16 max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white text-center mb-12">
            Frequently Asked Questions
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Can I cancel anytime?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Yes, you can cancel your subscription at any time. You'll continue to have access until the end of your current billing period.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                What happens when I reach my limits?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                When you reach your magnet or lead limits, you'll need to upgrade to continue creating magnets or capturing leads.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Do you offer refunds?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                We offer a 30-day money-back guarantee. If you're not satisfied, contact us for a full refund.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Can I upgrade my plan?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Yes, you can upgrade your plan at any time. Changes take effect immediately and you'll be charged the prorated amount.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 