"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Button from "@/components/ui/button/Button";
import Header from "@/components/common/Header";
import { SignedIn, SignedOut, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import axios from "axios";

interface Template {
  id: string;
  name: string;
  description: string;
  type: string;
  content: any;
  isPublic: boolean;
  createdAt: string;
  user: {
    name: string;
    email: string;
  };
}

export default function LandingPage() {
  const [featuredTemplates, setFeaturedTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();

  // Redirect authenticated users to analytics page
  useEffect(() => {
    if (!isLoaded) return;
    
    if (isSignedIn) {
      console.log("🔐 User authenticated, checking role for redirect...");
      setIsRedirecting(true);
      
      const redirectUser = async () => {
        try {
          // Small delay to ensure user is fully loaded
          await new Promise(resolve => setTimeout(resolve, 300));
          
          // First ensure user exists in database
          try {
            await axios.post('/api/users/ensure');
            console.log("✅ User ensured in database");
          } catch (ensureError) {
            console.warn("⚠️ Failed to ensure user:", ensureError);
          }
          
          // Get user role
          console.log("🔍 Fetching user role...");
          const response = await axios.get("/api/user/role");
          const role = response.data.role;
          console.log("👤 User role:", role);
          
          if (role === "admin") {
            // Admin goes to create-magnet page
            console.log("👑 Admin user - redirecting to create-magnet page");
            try {
              await router.push("/admin-create-magnet");
            } catch (redirectError) {
              console.error("❌ Admin redirect failed:", redirectError);
              // If redirect fails, stay on landing page
              setIsRedirecting(false);
            }
          } else {
            // Regular users go to analytics page
            console.log("📊 Regular user - redirecting to analytics page");
            try {
              await router.push("/analytics");
            } catch (redirectError) {
              console.error("❌ User redirect failed:", redirectError);
              // If redirect fails, stay on landing page
              setIsRedirecting(false);
            }
          }
        } catch (error) {
          console.error("❌ Error fetching user role:", error);
          // Fallback: regular users go to analytics
          console.log("🔄 Fallback: redirecting to analytics page");
          try {
            await router.push("/analytics");
          } catch (redirectError) {
            console.error("❌ Fallback redirect failed:", redirectError);
            // If redirect fails, stay on landing page
            setIsRedirecting(false);
          }
        }
      };
      
      redirectUser();
    } else {
      // User is not signed in, ensure redirecting state is false
      setIsRedirecting(false);
    }
  }, [isSignedIn, isLoaded, router]);

  useEffect(() => {
    const fetchFeaturedTemplates = async () => {
      try {
        const response = await axios.get("/api/templates?public=true&limit=3");
        setFeaturedTemplates(response.data.templates.slice(0, 3));
      } catch (error) {
        console.error("Error fetching featured templates:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedTemplates();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <Header showNavigation={true} />

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-4 py-16 bg-gradient-to-b from-white to-gray-50 dark:from-gray-900 dark:to-gray-950">
        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 dark:text-white mb-4">Turn Visitors Into Leads With <span className="text-brand-500">AI-Powered Magnets</span></h1>
        <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">Create quizzes, calculators, polls, and more—instantly, with AI. Capture more leads and grow your business, no coding required.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <SignedIn>
              <Link href="/templates"><Button variant="primary" size="md">Get Started Free</Button></Link>
            </SignedIn>
            <SignedOut>
              <Link href="/signup"><Button variant="primary" size="md">Get Started Free</Button></Link>
            </SignedOut>
            <Link href="#templates"><Button variant="outline" size="md">View Templates</Button></Link>
          </div>
        {/* )} */}
      </section>

      {/* Featured Templates Section */}
      <section id="templates" className="py-16 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Featured Templates</h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">Choose from our collection of high-converting templates designed to capture leads and grow your business.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {loading ? (
              // Loading state
              Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] shadow-theme-xs flex flex-col h-full animate-pulse">
                  <div className="h-48 bg-gray-200 dark:bg-gray-800 rounded-t-2xl"></div>
                  <div className="flex flex-col flex-1 p-6 gap-4">
                    <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded"></div>
                    <div className="h-3 bg-gray-200 dark:bg-gray-800 rounded flex-1"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded"></div>
                  </div>
                </div>
              ))
            ) : featuredTemplates.length > 0 ? (
              featuredTemplates.map((template) => (
                <div
                  key={template.id}
                  className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] shadow-theme-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1 flex flex-col h-full"
                >
                  {/* Template Image */}
                  <div className="flex items-center justify-center h-48 bg-gradient-to-br from-brand-50 to-brand-100 dark:from-brand-900/20 dark:to-brand-800/20 rounded-t-2xl border-b border-gray-100 dark:border-gray-800">
                    <div className="flex flex-col items-center justify-center w-20 h-20 rounded-full bg-white dark:bg-gray-800 shadow-lg">
                      <span className="text-3xl">
                        {template.type === 'calculator' && '🧮'}
                        {template.type === 'quiz' && '❓'}
                        {template.type === 'checklist' && '✅'}
                        {template.type === 'assessment' && '📊'}
                        {template.type === 'document' && '📄'}
                        {template.type === 'multistep-form' && '📋'}
                      </span>
                    </div>
                  </div>
                  
                  {/* Template Content */}
                  <div className="flex flex-col flex-1 p-6 gap-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-lg text-gray-900 dark:text-white">{template.name}</h3>
                      <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">Public</span>
                    </div>

                    <p className="text-gray-600 dark:text-gray-300 text-sm flex-1">{template.description}</p>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 text-sm">By {template.user?.name || 'Unknown'}</span>
                      </div>
                      <span className="px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-medium capitalize">
                        {template.type}
                      </span>
                    </div>
                    
                    <div className="mt-auto">
                      <SignedIn>
                        <Link href={`/template/${template.id}`}>
                          <Button variant="primary" className="w-full">Use Template</Button>
                        </Link>
                      </SignedIn>
                      <SignedOut>
                        <Link href="/signin">
                          <Button variant="primary" className="w-full">Sign In to Use</Button>
                        </Link>
                      </SignedOut>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              // No templates available
              <div className="col-span-3 text-center py-12">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No templates available</h3>
                <p className="text-gray-600 dark:text-gray-400">Check back later for new templates</p>
              </div>
            )}
          </div>
          
          <div className="text-center">
            <Link href="/templates/public">
              <Button variant="outline" size="md">Show More Templates</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-16 bg-gray-50 dark:bg-gray-950 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">Why Choose Our Platform?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-xl bg-white dark:bg-white/5 p-6 shadow-theme-xs flex flex-col items-center">
              <span className="text-brand-500 text-4xl mb-2">⚡</span>
              <h3 className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Instant AI Generation</h3>
              <p className="text-gray-500 dark:text-gray-300 text-center">Create high-converting lead magnets in seconds using powerful AI—no technical skills needed.</p>
            </div>
            <div className="rounded-xl bg-white dark:bg-white/5 p-6 shadow-theme-xs flex flex-col items-center">
              <span className="text-brand-500 text-4xl mb-2">🎨</span>
              <h3 className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Customizable Templates</h3>
              <p className="text-gray-500 dark:text-gray-300 text-center">Choose from quizzes, calculators, polls, and more. Edit and personalize every detail to match your brand.</p>
            </div>
            <div className="rounded-xl bg-white dark:bg-white/5 p-6 shadow-theme-xs flex flex-col items-center">
              <span className="text-brand-500 text-4xl mb-2">📈</span>
              <h3 className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Lead Collection & Analytics</h3>
              <p className="text-gray-500 dark:text-gray-300 text-center">Capture leads, export data, and track performance with built-in analytics—grow your business smarter.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Create Your Magnet */}
      <section className="py-16 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Create Your First Magnet in Minutes</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">Sign up, pick a template, and let AI do the rest. Launch your lead magnet and start collecting leads today.</p>
          <Link href="/signup"><Button variant="primary" size="md">Start Free</Button></Link>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-16 bg-gray-50 dark:bg-gray-950 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">Frequently Asked Questions</h2>
          <div className="space-y-6">
            <details className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 group bg-white dark:bg-white/5" open>
              <summary className="font-semibold text-gray-900 dark:text-white cursor-pointer">What is a lead magnet?</summary>
              <p className="mt-2 text-gray-500 dark:text-gray-300">A lead magnet is a valuable resource (like a quiz, calculator, or form) offered to website visitors in exchange for their contact information.</p>
            </details>
            <details className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 group bg-white dark:bg-white/5">
              <summary className="font-semibold text-gray-900 dark:text-white cursor-pointer">Do I need to know how to code?</summary>
              <p className="mt-2 text-gray-500 dark:text-gray-300">No coding required! Our platform uses AI to generate and customize your lead magnets for you.</p>
            </details>
            <details className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 group bg-white dark:bg-white/5">
              <summary className="font-semibold text-gray-900 dark:text-white cursor-pointer">Can I export my leads?</summary>
              <p className="mt-2 text-gray-500 dark:text-gray-300">Yes, you can export all collected leads to CSV or Excel for use in your marketing tools.</p>
            </details>
            <details className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 group bg-white dark:bg-white/5">
              <summary className="font-semibold text-gray-900 dark:text-white cursor-pointer">Is there a free plan?</summary>
              <p className="mt-2 text-gray-500 dark:text-gray-300">Yes! Get started for free and upgrade as your business grows.</p>
            </details>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 py-6 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-center px-6">
          <div className="text-gray-400 text-sm">&copy; {new Date().getFullYear()} All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
} 