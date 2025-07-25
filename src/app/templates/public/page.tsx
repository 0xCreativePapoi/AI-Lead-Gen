"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";
import { DownloadIcon } from "@/icons";
import Link from "next/link";
import Image from "next/image";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";

const mockTemplates = [
  {
    id: 1,
    name: "Website Quiz",
    description: "Assess website performance across key metrics",
    image: null,
    rating: 4.8,
    tags: ["Quiz"],
    categories: ["Website"],
    type: "Quiz",
    users: 1247,
    premium: false,
  },
  {
    id: 2,
    name: "ROI Calculator",
    description: "Interactive calculator to help prospects understand potential returns",
    image: null,
    rating: 4.9,
    tags: ["Sales", "ROI", "Finance", "B2B"],
    categories: ["Calculator"],
    type: "Calculator",
    users: 892,
    premium: true,
  },
  {
    id: 3,
    name: "Marketing Checklist",
    description: "Step-by-step checklist for launching successful marketing campaigns",
    image: null,
    rating: 4.7,
    tags: ["Marketing", "Strategy", "Planning", "Campaign"],
    categories: ["Checklist"],
    type: "Checklist",
    users: 2156,
    premium: false,
  },
  {
    id: 4,
    name: "Skills Assessment",
    description: "Evaluate team skills with this assessment template",
    image: null,
    rating: 4.6,
    tags: ["HR", "Skills", "Assessment"],
    categories: ["Assessment"],
    type: "Assessment",
    users: 678,
    premium: true,
  },
  {
    id: 5,
    name: "Mortgage Calculator",
    description: "Help users calculate monthly mortgage payments and total costs",
    image: null,
    rating: 4.9,
    tags: ["Finance", "Real Estate", "Mortgage"],
    categories: ["Calculator"],
    type: "Calculator",
    users: 1543,
    premium: false,
  },
  {
    id: 6,
    name: "Product Pricing Quiz",
    description: "Determine the best pricing strategy for your products",
    image: null,
    rating: 4.7,
    tags: ["Pricing", "Strategy", "Business"],
    categories: ["Quiz"],
    type: "Quiz",
    users: 987,
    premium: false,
  },
  {
    id: 7,
    name: "Customer Satisfaction Survey",
    description: "Gather feedback and measure customer satisfaction levels",
    image: null,
    rating: 4.8,
    tags: ["Customer", "Feedback", "Survey"],
    categories: ["Survey"],
    type: "Survey",
    users: 2134,
    premium: false,
  },
  {
    id: 8,
    name: "Project Timeline Calculator",
    description: "Calculate project timelines and resource allocation",
    image: null,
    rating: 4.5,
    tags: ["Project", "Timeline", "Management"],
    categories: ["Calculator"],
    type: "Calculator",
    users: 756,
    premium: true,
  },
  {
    id: 9,
    name: "Brand Personality Quiz",
    description: "Discover your brand's personality and voice",
    image: null,
    rating: 4.6,
    tags: ["Brand", "Personality", "Marketing"],
    categories: ["Quiz"],
    type: "Quiz",
    users: 1123,
    premium: false,
  },
];

const allCategories = ["All Categories", "Website", "Calculator", "Checklist", "Assessment", "Survey"];
const allTypes = ["All Types", "Quiz", "Calculator", "Checklist", "Assessment", "Survey"];

export default function PublicTemplatesPage() {
  const [category, setCategory] = useState("All Categories");
  const [type, setType] = useState("All Types");
  const [search, setSearch] = useState("");

  const filteredTemplates = mockTemplates.filter((tpl) => {
    const matchesCategory = category === "All Categories" || tpl.categories.includes(category);
    const matchesType = type === "All Types" || tpl.type === type;
    const matchesSearch =
      tpl.name.toLowerCase().includes(search.toLowerCase()) ||
      tpl.description.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesType && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="w-full border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur z-20 sticky top-0">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3">
              <Image src="/images/logo/logo-icon.svg" alt="Lead Magnet Logo" width={32} height={32} />
              <span className="text-xl font-bold text-gray-800 dark:text-white tracking-tight">AI-Driven Lead Magnet</span>
            </Link>
          </div>
          <div className="flex gap-2 items-center">
            <ThemeToggleButton />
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

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">Template Catalog</h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Choose from our collection of high-converting templates designed to capture leads and grow your business.
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 mb-8 shadow-theme-xs">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <input
              type="text"
              placeholder="Search templates..."
              className="flex-1 h-11 rounded-lg border border-gray-200 dark:border-gray-800 px-4 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {/* Category Select */}
            <div className="relative w-full md:w-auto">
              <select
                className="appearance-none h-11 w-full rounded-lg border border-gray-200 dark:border-gray-800 px-4 pr-10 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-gray-400"
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4.5 7.5L9 12L13.5 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            </div>
            {/* Type Select */}
            <div className="relative w-full md:w-auto">
              <select
                className="appearance-none h-11 w-full rounded-lg border border-gray-200 dark:border-gray-800 px-4 pr-10 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-gray-400"
                value={type}
                onChange={e => setType(e.target.value)}
              >
                {allTypes.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4.5 7.5L9 12L13.5 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-6">
          <p className="text-gray-600 dark:text-gray-400">
            Showing {filteredTemplates.length} of {mockTemplates.length} templates
          </p>
        </div>

        {/* Template Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {filteredTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] flex flex-col justify-between shadow-theme-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1 min-h-[400px]"
            >
              {/* Template Image */}
              <div className="flex items-center justify-center h-48 bg-gradient-to-br from-brand-50 to-brand-100 dark:from-brand-900/20 dark:to-brand-800/20 rounded-t-2xl border-b border-gray-100 dark:border-gray-800">
                <div className="flex flex-col items-center justify-center w-20 h-20 rounded-full bg-white dark:bg-gray-800 shadow-lg">
                  <span className="text-3xl">
                    {tpl.type === 'Calculator' && '🧮'}
                    {tpl.type === 'Quiz' && '❓'}
                    {tpl.type === 'Checklist' && '✅'}
                    {tpl.type === 'Assessment' && '📊'}
                    {tpl.type === 'Survey' && '📝'}
                  </span>
                </div>
              </div>

              {/* Template Content */}
              <div className="flex flex-col flex-1 p-6 gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-lg text-gray-900 dark:text-white">{tpl.name}</h3>
                  {tpl.premium && (
                    <span className="px-2 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-semibold">Premium</span>
                  )}
                </div>
                
                <p className="text-gray-600 dark:text-gray-300 text-sm flex-1">{tpl.description}</p>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-yellow-500 font-bold text-sm">★ {tpl.rating}</span>
                    <span className="text-gray-400 text-sm">({tpl.users.toLocaleString()})</span>
                  </div>
                  <span className="px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-medium">
                    {tpl.type}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  {tpl.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="inline-flex items-center px-2 py-1 rounded-full font-medium text-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      {tag}
                    </span>
                  ))}
                  {tpl.tags.length > 3 && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full font-medium text-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      +{tpl.tags.length - 3}
                    </span>
                  )}
                </div>

                <SignedIn>
                  <Button variant="primary" className="w-full flex items-center justify-center gap-2">
                    <DownloadIcon className="w-6 h-5" />
                    Use Template
                  </Button>
                </SignedIn>
                <SignedOut>
                  <Link href="/signin">
                    <Button variant="primary" className="w-full flex items-center justify-center gap-2">
                      <DownloadIcon className="w-6 h-5" />
                      Sign In to Use
                    </Button>
                  </Link>
                </SignedOut>
              </div>
            </div>
          ))}
        </div>

        {/* No Results */}
        {filteredTemplates.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No templates found</h3>
            <p className="text-gray-600 dark:text-gray-400">Try adjusting your search or filters</p>
          </div>
        )}
      </div>
    </div>
  );
} 