"use client";

import React, { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import axios from "axios";
import Button from "@/components/ui/button/Button";
import { DownloadIcon } from "@/icons";
import Link from "next/link";

interface UserMagnet {
  id: string;
  name: string;
  description: string;
  type: string;
  content: any;
  originalTemplateId: string;
  createdAt: string;
}

export default function MyMagnetsPage() {
  const { isLoaded, isSignedIn } = useUser();
  const router = useRouter();
  const [userMagnets, setUserMagnets] = useState<UserMagnet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoaded) return;
    
    if (!isSignedIn) {
      router.push("/signin");
      return;
    }

    const fetchUserMagnets = async () => {
      try {
        const response = await axios.get("/api/user-magnets");
        setUserMagnets(response.data.userMagnets);
      } catch (error) {
        console.error("Error fetching user magnets:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserMagnets();
  }, [isLoaded, isSignedIn, router]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 128px)' }}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 128px)' }}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading your magnets...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">My Magnets</h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Your customized magnets and templates. Each magnet is unique to you and won't affect the original templates.
          </p>
        </div>

        {/* Magnets Grid */}
        {userMagnets.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
            {userMagnets.map((magnet) => (
              <div
                key={magnet.id}
                className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] flex flex-col justify-between shadow-theme-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1 min-h-[400px]"
              >
                {/* Magnet Image */}
                <div className="flex items-center justify-center h-48 bg-gradient-to-br from-brand-50 to-brand-100 dark:from-brand-900/20 dark:to-brand-800/20 rounded-t-2xl border-b border-gray-100 dark:border-gray-800">
                  <div className="flex flex-col items-center justify-center w-20 h-20 rounded-full bg-white dark:bg-gray-800 shadow-lg">
                    <span className="text-3xl">
                      {magnet.type === 'calculator' && '🧮'}
                      {magnet.type === 'quiz' && '❓'}
                      {magnet.type === 'checklist' && '✅'}
                      {magnet.type === 'assessment' && '📊'}
                      {magnet.type === 'document' && '📄'}
                      {magnet.type === 'interactive' && '⚡'}
                    </span>
                  </div>
                </div>

                {/* Magnet Content */}
                <div className="flex flex-col flex-1 p-6 gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg text-gray-900 dark:text-white">{magnet.name}</h3>
                    <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">Customized</span>
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-300 text-sm flex-1">{magnet.description}</p>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">
                      {new Date(magnet.createdAt).toLocaleDateString()}
                    </span>
                    <span className="px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-medium capitalize">
                      {magnet.type}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-4">
                    <span className="inline-flex items-center px-2 py-1 rounded-full font-medium text-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      {magnet.content?.fields?.length || 0} fields
                    </span>
                    <span className="inline-flex items-center px-2 py-1 rounded-full font-medium text-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      Customized
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <Link href={`/magnet/${magnet.originalTemplateId}`} className="flex-1">
                      <Button variant="outline" className="w-full flex items-center justify-center gap-2">
                        🎨
                        Edit
                      </Button>
                    </Link>
                    <Link href={`/template/${magnet.originalTemplateId}`} className="flex-1">
                      <Button variant="primary" className="w-full flex items-center justify-center gap-2">
                        <DownloadIcon className="w-6 h-5" />
                        View Original
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎨</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No customized magnets yet</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              Start customizing templates to create your own unique magnets
            </p>
            <Link href="/templates">
              <Button variant="primary" size="md">Browse Templates</Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
} 