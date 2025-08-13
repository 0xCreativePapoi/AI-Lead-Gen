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
  gatingStrategy?: any;
  leadForms?: any[];
}

export default function StandaloneMagnetPage() {
  const params = useParams();
  const [magnet, setMagnet] = useState<MagnetConfig | null>(null);
  const [magnetData, setMagnetData] = useState<any>(null); // Store the full magnet data
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sample lead forms for gating strategy
  const sampleLeadForms = [
    {
      id: "basic-lead-form",
      name: "Basic Lead Capture",
      fields: [
        {
          id: "email",
          type: "email" as const,
          label: "Email Address",
          placeholder: "Enter your email",
          required: true
        },
        {
          id: "name",
          type: "text" as const,
          label: "Full Name",
          placeholder: "Enter your full name",
          required: true
        }
      ]
    },
    {
      id: "detailed-lead-form",
      name: "Detailed Lead Capture",
      fields: [
        {
          id: "email",
          type: "email" as const,
          label: "Email Address",
          placeholder: "Enter your email",
          required: true
        },
        {
          id: "name",
          type: "text" as const,
          label: "Full Name",
          placeholder: "Enter your full name",
          required: true
        },
        {
          id: "company",
          type: "text" as const,
          label: "Company",
          placeholder: "Enter your company name",
          required: false
        },
        {
          id: "phone",
          type: "phone" as const,
          label: "Phone Number",
          placeholder: "Enter your phone number",
          required: false
        }
      ]
    }
  ];

  useEffect(() => {
    if (params.slug) {
      const fetchMagnet = async () => {
        try {
          setLoading(true);
          console.log("Fetching magnet with slug:", params.slug);
          // Try to find the magnet by slug or ID
          const response = await axios.get(`/api/magnets/standalone/${params.slug}`);
          console.log("API response:", response.data);
          const magnetData = response.data.magnet;
          
          // Store the full magnet data for userId access
          setMagnetData(magnetData);
          
          // Use the customized config if available, otherwise use the original content
          const magnetConfig = magnetData.content || magnetData.config;
          console.log("Magnet config loaded:", magnetConfig);
          console.log("Gating strategy:", magnetConfig.gatingStrategy);
          
          setMagnet(magnetConfig);
          
          // Let MagnetRenderer handle gating strategy - no need to check here
          console.log("Magnet config loaded:", magnetConfig);
          console.log("Gating strategy:", magnetConfig.gatingStrategy);
        } catch (err: any) {
          console.error("Error details:", err.response?.data || err.message);
          setError("Magnet not found or access denied");
          console.error("Error fetching magnet:", err);
        } finally {
          setLoading(false);
        }
      };
      fetchMagnet();
    }
  }, [params.slug]);

  if (loading) {
    return (
      <div className="bg-gray-50 dark:bg-gray-950 min-h-screen">
        <div className="flex items-center justify-center" style={{ minHeight: '100vh' }}>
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
      <div className="bg-gray-50 dark:bg-gray-950 min-h-screen">
        <div className="flex items-center justify-center" style={{ minHeight: '100vh' }}>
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
    <div className="flex justify-center items-center bg-gray-50 dark:bg-gray-950 min-h-screen">
      {/* Magnet Content Only - No Header, No Sidebar */}
      <div className="flex items-center justify-center py-8">
        <div className="max-w-4xl w-full px-4">
          <MagnetRenderer
            magnet={{
              ...magnet,
              id: magnetData?.id, // Include the original magnet ID
              userId: magnetData?.userId, // Include the userId from the magnet data
              gatingStrategy: magnet.gatingStrategy,
              leadForms: magnet.leadForms || sampleLeadForms
            }}
            onSubmit={(data: any, result: any) => {
              console.log("Lead submitted:", data);
              console.log("Result:", result);
            }}
          />
        </div>
      </div>
    </div>
  );
} 