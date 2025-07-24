"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";
import { DownloadIcon } from "@/icons";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import axios from "axios";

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
];

const allCategories = ["All Categories", "Website", "Calculator", "Checklist", "Assessment"];
const allTypes = ["All Types", "Quiz", "Calculator", "Checklist", "Assessment"];

export default function TemplatesLibraryPage() {
  const [category, setCategory] = useState("All Categories");
  const [type, setType] = useState("All Types");
  const [search, setSearch] = useState("");
  const { isLoaded, isSignedIn } = useUser();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.push("/signin");
      return;
    }
    // Fetch user role from backend
    const fetchRole = async () => {
      try {
        const res = await axios.get("/api/user/role");
        console.log(res.data);
        setRole(res.data.role);
        if (res.data.role !== "admin") {
          router.push("/");
        }
      } catch {
        router.push("/");
      }
    };
    fetchRole();
  }, [isLoaded, isSignedIn, router]);

  if (role !== "admin") return null;

  const filteredTemplates = mockTemplates.filter((tpl) => {
    const matchesCategory = category === "All Categories" || tpl.categories.includes(category);
    const matchesType = type === "All Types" || tpl.type === type;
    const matchesSearch =
      tpl.name.toLowerCase().includes(search.toLowerCase()) ||
      tpl.description.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesType && matchesSearch;
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-8 text-gray-800 dark:text-white">Browse Lead Magnet Templates</h1>
      {/* Top Controls */}
      <div className="flex flex-col md:flex-row md:items-center gap-4 mb-8">
        <input
          type="text"
          placeholder="Search templates..."
          className="w-full md:w-1/3 h-11 rounded-lg border border-gray-200 dark:border-gray-800 px-4 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {/* Category Select with custom arrow */}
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
              <path d="M4.5 7.5L9 12L13.5 7.5" stroke="#222" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        </div>
        {/* Type Select with custom arrow */}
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
              <path d="M4.5 7.5L9 12L13.5 7.5" stroke="#222" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        </div>
      </div>
      {/* Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        {filteredTemplates.map((tpl) => (
          <div
            key={tpl.id}
            className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] flex flex-col justify-between shadow-theme-xs hover:shadow-lg transition-shadow min-h-[340px] p-0"
          >
            {/* Image Placeholder */}
            <div className="flex items-center justify-center h-40 bg-gray-50 dark:bg-gray-900 rounded-t-2xl border-b border-gray-100 dark:border-gray-800">
              <div className="flex flex-col items-center justify-center w-24 h-24 rounded-full border-2 border-dashed border-gray-300">
                <svg width="40" height="40" fill="none" viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="18" stroke="#E5E7EB" strokeWidth="2" />
                  <path d="M20 13v14M13 20h14" stroke="#E5E7EB" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
            </div>
            {/* Card Content */}
            <div className="flex flex-col flex-1 p-6 gap-2">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-base text-gray-800 dark:text-white flex items-center">
                    {tpl.name}
                  </span>
                  {tpl.premium && (
                    <span className="ml-2 px-2 py-0.5 rounded bg-yellow-100 text-yellow-700 text-theme-xs font-semibold">Premium</span>
                  )}
                </div>
                <span className="text-gray-400 cursor-pointer text-xl">...</span>
              </div>
              <div className="text-gray-500 text-theme-sm mb-1">{tpl.description}</div>
              <div className="flex-1" />
              <div className="flex items-center gap-2 mb-2 mt-2">
                <span className="text-yellow-500 font-bold text-theme-sm">★&nbsp;{tpl.rating}</span>
                <div className="flex flex-wrap gap-1">
                  {tpl.tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center px-2.5 py-0.5 rounded-full font-medium text-theme-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      {tag}
                    </span>
                  ))}
                  {tpl.categories.map((cat) => (
                    <span key={cat} className="inline-flex items-center px-2.5 py-0.5 rounded-full font-medium text-theme-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      {cat}
                    </span>
                  ))}
                </div>
                <span className="ml-auto flex items-center gap-1 text-gray-400 text-theme-xs">
                  <svg width="16" height="16" fill="none" viewBox="0 0 16 16"><path d="M8 8a2 2 0 100-4 2 2 0 000 4z" stroke="currentColor" strokeWidth="1.5"/><path d="M14 13.333V12a4 4 0 00-8 0v1.333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  {tpl.users.toLocaleString()}
                </span>
                <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full font-medium text-theme-xs bg-gray-200 text-gray-600 dark:bg-white/5 dark:text-white/80">
                  {tpl.type}
                </span>
              </div>
              <Button variant="primary" className="w-full mt-auto flex items-center justify-center gap-2 text-base font-semibold h-11">
                <DownloadIcon className="w-6 h-5" /> Edit Template
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
} 