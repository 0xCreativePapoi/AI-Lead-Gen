"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import axios from "axios";
import MagnetRenderer from "@/components/magnet/MagnetRenderer";
import Button from "@/components/ui/button/Button";
import Link from "next/link";

interface MagnetConfig {
  id: string;
  title: string;
  description: string;
  type: "calculator" | "quiz" | "checklist" | "assessment" | "document" | "interactive";
  fields: any[];
  logic: any[];
  styling: any;
}

export default function TemplateViewPage() {
  const params = useParams();
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const [originalMagnet, setOriginalMagnet] = useState<MagnetConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    
    if (!isSignedIn) {
      router.push("/signin");
      return;
    }

    const fetchOriginalMagnet = async () => {
      try {
        const response = await axios.get(`/api/templates/${params.id}`);
        setOriginalMagnet(response.data.template.content);
      } catch (error: any) {
        console.error("Error fetching template:", error);
        setError(error.response?.data?.error || "Failed to load template");
      } finally {
        setLoading(false);
      }
    };

    fetchOriginalMagnet();
  }, [params.id, isLoaded, isSignedIn, router]);

  const handleSubmit = async (data: Record<string, any>, result: any) => {
    try {
      const response = await axios.post("/api/leads", {
        magnetId: params.id,
        data: {
          inputs: data,
          result: result,
          timestamp: new Date().toISOString()
        }
      });
      
      console.log("Lead captured successfully:", response.data);
    } catch (error: any) {
      console.error("Error saving lead:", error);
    }
  };

  if (!isLoaded || loading) {
    return (
      <div className="bg-gray-50 dark:bg-gray-950">
        <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 128px)' }}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading template...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !originalMagnet) {
    return (
      <div className="bg-gray-50 dark:bg-gray-950">
        <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 128px)' }}>
          <div className="text-center">
            <div className="text-6xl mb-4">❌</div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Template Not Found
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {error || "The template you're looking for doesn't exist or has been removed."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-950 min-h-screen">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {originalMagnet.title}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Original template - view and use as is
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/templates">
                <Button variant="outline" className="flex items-center gap-2">
                  ← Back to Templates
                </Button>
              </Link>
              <Link href={`/magnet/${params.id}`}>
                <Button variant="primary" className="flex items-center gap-2">
                  🎨 Customize This Template
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Template Preview */}
      <div className="flex items-center justify-center py-8">
        <div className="max-w-4xl w-full">
          <MagnetRenderer magnet={originalMagnet} onSubmit={handleSubmit} />
        </div>
      </div>
    </div>
  );
} 