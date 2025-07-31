"use client";

import React, { useEffect, useState } from "react";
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

export default function AdminMagnetPage() {
  const params = useParams();
  const [magnet, setMagnet] = useState<MagnetConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMagnet = async () => {
      try {
        const response = await axios.get(`/api/templates/${params.id}`);
        setMagnet(response.data.template.content);
      } catch (err) {
        setError("Magnet not found or access denied");
        console.error("Error fetching magnet:", err);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchMagnet();
    }
  }, [params.id]);

  const handleSubmit = async (data: Record<string, any>, result: any) => {
    try {
      // Save the lead data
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
      // Don't show error to user, just log it
      // The magnet functionality should still work even if lead capture fails
    }
  };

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
    <div className="bg-gray-50 dark:bg-gray-950">
      <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 128px)' }}>
        <MagnetRenderer magnet={magnet} onSubmit={handleSubmit} />
      </div>
    </div>
  );
} 