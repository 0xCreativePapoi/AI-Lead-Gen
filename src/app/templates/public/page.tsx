"use client";

import React, { useState, useEffect } from "react";
import Button from "@/components/ui/button/Button";
import { DownloadIcon } from "@/icons";
import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import Header from "@/components/common/Header";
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

const allCategories = ["All Categories", "Calculator", "Quiz", "Checklist", "Assessment", "Document", "Interactive"];
const allTypes = ["All Types", "calculator", "quiz", "checklist", "assessment", "document", "interactive"];

export default function PublicTemplatesPage() {
  const [category, setCategory] = useState("All Categories");
  const [type, setType] = useState("All Types");
  const [search, setSearch] = useState("");
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPublicTemplates = async () => {
      try {
        const response = await axios.get("/api/templates?public=true");
        setTemplates(response.data.templates);
      } catch (error) {
        console.error("Error fetching templates:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPublicTemplates();
  }, []);

  const filteredTemplates = templates.filter((tpl: Template) => {
    const matchesCategory = category === "All Categories" || tpl.type === category.toLowerCase();
    const matchesType = type === "All Types" || tpl.type === type;
    const matchesSearch =
      tpl.name.toLowerCase().includes(search.toLowerCase()) ||
      tpl.description.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesType && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <Header showNavigation={true} />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">Public Templates</h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Browse our collection of public templates. Sign in to access the full catalog and create your own.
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

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading templates...</p>
          </div>
        )}

        {/* Results Count */}
        {!loading && (
          <div className="mb-6">
            <p className="text-gray-600 dark:text-gray-400">
              Showing {filteredTemplates.length} of {templates.length} public templates
            </p>
          </div>
        )}

        {/* Template Grid */}
        {!loading && (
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
                      {tpl.type === 'calculator' && '🧮'}
                      {tpl.type === 'quiz' && '❓'}
                      {tpl.type === 'checklist' && '✅'}
                      {tpl.type === 'assessment' && '📊'}
                      {tpl.type === 'document' && '📄'}
                      {tpl.type === 'interactive' && '⚡'}
                    </span>
                  </div>
                </div>

                {/* Template Content */}
                <div className="flex flex-col flex-1 p-6 gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg text-gray-900 dark:text-white">{tpl.name}</h3>
                    <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">Public</span>
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-300 text-sm flex-1">{tpl.description}</p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 text-sm">
                        Created by {tpl.user?.name || 'Unknown User'}
                      </span>
                    </div>
                    <span className="px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-medium capitalize">
                      {tpl.type}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-4">
                    <span className="inline-flex items-center px-2 py-1 rounded-full font-medium text-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      {tpl.content?.fields?.length || 0} fields
                    </span>
                    <span className="inline-flex items-center px-2 py-1 rounded-full font-medium text-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      {new Date(tpl.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <SignedIn>
                    <Link href={`/template/${tpl.id}`}>
                      <Button variant="primary" className="w-full flex items-center justify-center gap-2">
                        <DownloadIcon className="w-6 h-5" />
                        Use Template
                      </Button>
                    </Link>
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
        )}

        {/* No Results */}
        {!loading && filteredTemplates.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {templates.length === 0 ? "No public templates available" : "No templates match your search"}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              {templates.length === 0 
                ? "Check back later for new templates" 
                : "Try adjusting your search or filters"
              }
            </p>
          </div>
        )}

        {/* Sign In CTA */}
        <SignedOut>
          <div className="text-center mt-12">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-theme-xs">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Want More Templates?</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">Sign in to access the full catalog and create your own templates.</p>
              <Link href="/signin">
                <Button variant="primary" size="md">Sign In</Button>
              </Link>
            </div>
          </div>
        </SignedOut>
      </div>
    </div>
  );
} 