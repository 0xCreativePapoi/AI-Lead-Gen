"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";

interface UsageData {
  magnets: {
    current: number;
    limit: number;
    remaining: number;
  };
  leads: {
    current: number;
    limit: number;
    remaining: number;
  };
  plan: {
    type: string;
    isActive: boolean;
  };
}

export default function UsageDisplay() {
  const { isSignedIn, user } = useUser();
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSignedIn) return;

    const fetchUsage = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/usage");
        
        if (!response.ok) {
          throw new Error("Failed to fetch usage data");
        }
        
        const data = await response.json();
        setUsage(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load usage");
      } finally {
        setLoading(false);
      }
    };

    fetchUsage();
  }, [isSignedIn]);

  if (!isSignedIn) {
    return null;
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-lg p-6 shadow-sm">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !usage) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-lg p-6 shadow-sm">
        <div className="text-center text-gray-500 dark:text-gray-400">
          <p>Failed to load usage data</p>
          <button 
            onClick={() => window.location.reload()}
            className="text-blue-600 hover:text-blue-800 mt-2"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const { magnets, leads, plan } = usage;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Usage This Month
        </h3>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          plan.isActive 
            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300'
            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
        }`}>
          {plan.type} Plan
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Magnets Usage */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Live Magnets
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {magnets.current}/{magnets.limit}
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                magnets.remaining === 0 
                  ? 'bg-red-500' 
                  : magnets.remaining <= 1 
                    ? 'bg-yellow-500' 
                    : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(100, (magnets.current / magnets.limit) * 100)}%` }}
            ></div>
          </div>
          {magnets.remaining === 0 && (
            <p className="text-xs text-red-600 dark:text-red-400">
              Magnet limit reached. <Link href="/pricing" className="underline">Upgrade</Link> to create more.
            </p>
          )}
        </div>

        {/* Leads Usage */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Lead Responses
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {leads.current}/{leads.limit}
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                leads.remaining === 0 
                  ? 'bg-red-500' 
                  : leads.remaining <= 10 
                    ? 'bg-yellow-500' 
                    : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(100, (leads.current / leads.limit) * 100)}%` }}
            ></div>
          </div>
          {leads.remaining === 0 && (
            <p className="text-xs text-red-600 dark:text-red-400">
              Lead limit reached. <Link href="/pricing" className="underline">Upgrade</Link> to capture more.
            </p>
          )}
        </div>
      </div>

      {/* Upgrade Prompt */}
      {plan.type === 'FREE' && (magnets.remaining <= 1 || leads.remaining <= 10) && (
        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100">
                Need more capacity?
              </h4>
              <p className="text-xs text-blue-800 dark:text-blue-200 mt-1">
                Upgrade to Monthly plan for 5 magnets and 100 leads per month.
              </p>
            </div>
            <Link
              href="/pricing"
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              Upgrade Now
            </Link>
          </div>
        </div>
      )}
    </div>
  );
} 