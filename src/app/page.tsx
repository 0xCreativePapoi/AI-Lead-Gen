"use client";
import React from "react";
import Link from "next/link";
import Button from "@/components/ui/button/Button";
import Image from "next/image";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <header className="w-full border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur z-20 sticky top-0">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Image src="/images/logo/logo-icon.svg" alt="Lead Magnet Logo" width={32} height={32} />
            <span className="text-xl font-bold text-gray-800 dark:text-white tracking-tight">AI-Driven Lead Magnet</span>
          </div>
          <div className="flex gap-2 items-center">
            <SignedOut>
              <Link href="/signin"><Button variant="outline">Sign In</Button></Link>
              <Link href="/signup"><Button variant="primary">Sign Up</Button></Link>
            </SignedOut>
            <SignedIn>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
          </div>
        </div>
      </header>
      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-4 py-16 bg-gradient-to-b from-white to-gray-50 dark:from-gray-900 dark:to-gray-950">
        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 dark:text-white mb-4">Turn Visitors Into Leads With <span className="text-brand-500">AI-Powered Magnets</span></h1>
        <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">Create quizzes, calculators, polls, and more—instantly, with AI. Capture more leads and grow your business, no coding required.</p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/signup"><Button variant="primary" size="md">Get Started Free</Button></Link>
          <Link href="#why-choose"><Button variant="outline" size="md">Why Choose Us?</Button></Link>
        </div>
      </section>
      {/* Why Choose Us */}
      <section id="why-choose" className="py-16 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">Why Choose Our Platform?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-xl bg-gray-50 dark:bg-white/5 p-6 shadow-theme-xs flex flex-col items-center">
              <span className="text-brand-500 text-4xl mb-2">⚡</span>
              <h3 className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Instant AI Generation</h3>
              <p className="text-gray-500 dark:text-gray-300">Create high-converting lead magnets in seconds using powerful AI—no technical skills needed.</p>
            </div>
            <div className="rounded-xl bg-gray-50 dark:bg-white/5 p-6 shadow-theme-xs flex flex-col items-center">
              <span className="text-brand-500 text-4xl mb-2">🎨</span>
              <h3 className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Customizable Templates</h3>
              <p className="text-gray-500 dark:text-gray-300">Choose from quizzes, calculators, polls, and more. Edit and personalize every detail to match your brand.</p>
            </div>
            <div className="rounded-xl bg-gray-50 dark:bg-white/5 p-6 shadow-theme-xs flex flex-col items-center">
              <span className="text-brand-500 text-4xl mb-2">📈</span>
              <h3 className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Lead Collection & Analytics</h3>
              <p className="text-gray-500 dark:text-gray-300">Capture leads, export data, and track performance with built-in analytics—grow your business smarter.</p>
            </div>
          </div>
        </div>
      </section>
      {/* Create Your Magnet */}
      <section className="py-16 bg-gradient-to-b from-gray-50 to-white dark:from-gray-950 dark:to-gray-900 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Create Your First Magnet in Minutes</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">Sign up, pick a template, and let AI do the rest. Launch your lead magnet and start collecting leads today.</p>
          <Link href="/analytics"><Button variant="primary" size="md">Start Free</Button></Link>
        </div>
      </section>
      {/* FAQs */}
      <section className="py-16 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">Frequently Asked Questions</h2>
          <div className="space-y-6">
            <details className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 group" open>
              <summary className="font-semibold text-gray-900 dark:text-white cursor-pointer">What is a lead magnet?</summary>
              <p className="mt-2 text-gray-500 dark:text-gray-300">A lead magnet is a valuable resource (like a quiz, calculator, or form) offered to website visitors in exchange for their contact information.</p>
            </details>
            <details className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 group">
              <summary className="font-semibold text-gray-900 dark:text-white cursor-pointer">Do I need to know how to code?</summary>
              <p className="mt-2 text-gray-500 dark:text-gray-300">No coding required! Our platform uses AI to generate and customize your lead magnets for you.</p>
            </details>
            <details className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 group">
              <summary className="font-semibold text-gray-900 dark:text-white cursor-pointer">Can I export my leads?</summary>
              <p className="mt-2 text-gray-500 dark:text-gray-300">Yes, you can export all collected leads to CSV or Excel for use in your marketing tools.</p>
            </details>
            <details className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 group">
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