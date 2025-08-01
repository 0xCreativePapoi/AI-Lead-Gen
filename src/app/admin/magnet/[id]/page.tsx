"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import axios from "axios";
import MagnetRenderer from "@/components/magnet/MagnetRenderer";

interface MagnetConfig {
  id: string;
  title: string;
  description: string;
  type: "calculator" | "quiz" | "checklist" | "assessment" | "document" | "interactive";
  fields: any[];
  logic: any[];
  styling: any;
}

export default function AdminMagnetViewPage() {
  const params = useParams();
  const [magnet, setMagnet] = useState<MagnetConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMagnet = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`/api/templates/${params.id}`);
        const template = response.data.template;
        setMagnet(template.content);
      } catch (err: any) {
        setError("Template not found or access denied");
        console.error("Error fetching template:", err);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchMagnet();
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="bg-gray-50 dark:bg-gray-950">
        <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 128px)' }}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading magnet...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !magnet) {
    return (
      <div className="bg-gray-50 dark:bg-gray-950">
        <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 128px)' }}>
          <div className="text-center">
            <div className="text-6xl mb-4">❌</div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Magnet Not Found
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {error || "The magnet you're looking for doesn't exist or has been removed."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-950" style={{ minHeight: 'calc(100vh - 128px)' }}>
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {magnet.title}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Admin View - Magnet Preview
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.history.back()}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              >
                ← Back
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Magnet Preview */}
      <div className="flex items-center justify-center py-8">
        <div className="max-w-4xl w-full">
          <MagnetRenderer 
            magnet={magnet}
            onSubmit={(data, result) => {
              console.log("Lead submitted:", data);
              console.log("Result:", result);
            }}
          />
        </div>
      </div>
    </div>
  );
} 