"use client";

import React, { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import axios from "axios";
import { FileIcon } from "@/icons";

interface Magnet {
  id: string;
  title: string;
  description: string;
  type: string;
  createdAt: string;
  isPublished: boolean;
}

export default function EditLeadFormsPage() {
  const { isSignedIn, isLoaded, user } = useUser();
  const router = useRouter();
  const [magnets, setMagnets] = useState<Magnet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoaded) return;
    
    if (!isSignedIn) {
      router.push("/signin");
      return;
    }

    fetchUserMagnets();
  }, [isLoaded, isSignedIn, router]);

  const fetchUserMagnets = async () => {
    try {
      const response = await axios.get("/api/user-magnets");
      console.log("API Response:", response.data);
      
      // The API returns userMagnets, not magnets
      const userMagnets = response.data.userMagnets || [];
      
      // Transform the data to match our interface
      const transformedMagnets = userMagnets.map((userMagnet: any) => ({
        id: userMagnet.originalTemplateId || userMagnet.id,
        title: userMagnet.name || "Untitled Magnet",
        description: userMagnet.description || "No description",
        type: userMagnet.type || "unknown",
        createdAt: userMagnet.createdAt || new Date().toISOString(),
        isPublished: userMagnet.magnetInfo?.published || false
      }));
      
      console.log("Transformed magnets:", transformedMagnets);
      
      // If no user magnets found, try to get templates
      if (transformedMagnets.length === 0) {
        console.log("No user magnets found, trying to get templates...");
        try {
          const templatesResponse = await axios.get("/api/templates");
          const templates = templatesResponse.data.templates || [];
          console.log("Templates found:", templates);
          
          // Transform templates to show as available magnets
          const templateMagnets = templates.map((template: any) => ({
            id: `template-${template.id}`, // Add prefix to avoid ID conflicts
            title: template.name || "Template",
            description: template.description || "Template description",
            type: template.type || "unknown",
            createdAt: template.createdAt || new Date().toISOString(),
            isPublished: false // Templates are not published by default
          }));
          
          setMagnets(templateMagnets);
        } catch (templateError) {
          console.error("Error fetching templates:", templateError);
          setMagnets([]);
        }
      } else {
        // Ensure unique IDs by adding a prefix if needed
        const uniqueMagnets = transformedMagnets.map((magnet: any, index: number) => ({
          ...magnet,
          id: magnet.id || `magnet-${index}-${Date.now()}` // Fallback unique ID
        }));
        
        // Remove duplicates based on ID
        const seenIds = new Set();
        const deduplicatedMagnets = uniqueMagnets.filter((magnet: any) => {
          if (seenIds.has(magnet.id)) {
            return false;
          }
          seenIds.add(magnet.id);
          return true;
        });
        
        console.log("Deduplicated magnets:", deduplicatedMagnets);
        setMagnets(deduplicatedMagnets);
      }
    } catch (error) {
      console.error("Error fetching magnets:", error);
      setMagnets([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEditLeadForm = (magnetId: string) => {
    // Navigate to magnet page and automatically open lead gating tab
    router.push(`/magnet/${magnetId}?tab=lead-gating`);
  };

  if (loading) {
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

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Edit Lead Forms
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Select a magnet to edit its lead capture form
          </p>
        </div>

        {magnets.length === 0 ? (
          <div className="text-center py-12">
            <FileIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No magnets found yet
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              You need to create magnets first before you can edit their lead forms. 
              Start with a template or create from scratch.
            </p>
            <div className="space-x-4">
              <button
                onClick={() => router.push("/create-magnet")}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
              >
                Create Magnet
              </button>
              <button
                onClick={() => router.push("/templates")}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg"
              >
                Browse Templates
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
            {magnets.map((magnet, index) => (
              <div
                key={`${magnet.id}-${index}`}
                className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] flex flex-col justify-between shadow-theme-xs min-h-[400px]"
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
                      {magnet.type === 'multistep-form' && '📋'}
                    </span>
                  </div>
                </div>

                {/* Magnet Content */}
                <div className="flex flex-col flex-1 p-6 gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg text-gray-900 dark:text-white">{magnet.title}</h3>
                    <div className="flex gap-2">
                      {magnet.isPublished ? (
                        <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">✅&nbsp;Published</span>
                      ) : (
                        <span className="px-2 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-semibold">⏳ Draft</span>
                      )}
                    </div>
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
                      Lead Form
                    </span>
                    <span className="inline-flex items-center px-2 py-1 rounded-full font-medium text-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      Customizable
                    </span>
                  </div>

                  {/* Edit Lead Form Button */}
                  <button
                    onClick={() => handleEditLeadForm(magnet.id)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    Edit Lead Form
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
} 