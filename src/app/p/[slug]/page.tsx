"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import axios from "axios";
import MagnetRenderer from "@/components/magnet/MagnetRenderer";

interface MagnetConfig {
  id: string;
  title: string;
  description: string;
  type: "calculator" | "quiz" | "checklist" | "assessment" | "document";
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

  // Sample lead forms for gating strategy - matching the customize page
  const sampleLeadForms = [
    {
      id: "default-email",
      name: "Default Email Form",
      fields: [
        {
          id: "email",
          type: "email" as const,
          label: "Email Address",
          placeholder: "Enter your email address",
          required: true
        }
      ]
    },
    {
      id: "name-email",
      name: "Name & Email Form",
      fields: [
        {
          id: "name",
          type: "text" as const,
          label: "Full Name",
          placeholder: "Enter your full name",
          required: true
        },
        {
          id: "email",
          type: "email" as const,
          label: "Email Address",
          placeholder: "Enter your email address",
          required: true
        }
      ]
    },
    {
      id: "phone-email",
      name: "Phone & Email Form",
      fields: [
        {
          id: "name",
          type: "text" as const,
          label: "Full Name",
          placeholder: "Enter your full name",
          required: true
        },
        {
          id: "email",
          type: "email" as const,
          label: "Email Address",
          placeholder: "Enter your email address",
          required: true
        },
        {
          id: "phone",
          type: "phone" as const,
          label: "Phone Number",
          placeholder: "Enter your phone number",
          required: true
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
          console.log("Magnet type:", magnetConfig.type);
          console.log("Gating strategy:", magnetConfig.gatingStrategy);
          console.log("Document data:", magnetConfig.documentData);
          
          setMagnet(magnetConfig);
          
          // Let MagnetRenderer handle gating strategy - no need to check here
          console.log("Magnet config loaded:", magnetConfig);
          console.log("Magnet type:", magnetConfig.type);
          console.log("Gating strategy:", magnetConfig.gatingStrategy);
        } catch (err: any) {
          console.error("Error details:", err.response?.data || err.message);
          
          let errorMessage = "Magnet not found or access denied";
          
          if (err.response?.status === 404) {
            if (err.response?.data?.details) {
              errorMessage = err.response.data.details;
            } else {
              errorMessage = `Magnet not found for slug: ${params.slug}`;
            }
            
            // Log additional debugging info
            console.error("404 Error - Slug:", params.slug);
            console.error("Response data:", err.response?.data);
          } else if (err.response?.status === 500) {
            errorMessage = "Server error occurred while fetching magnet";
          } else if (err.message) {
            errorMessage = `Error: ${err.message}`;
          }
          
          setError(errorMessage);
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
            onSubmit={async (data: any, result: any) => {
              console.log("🎯 STANDALONE PAGE: Lead submitted:", data);
              console.log("🎯 STANDALONE PAGE: Result:", result);
              console.log("🎯 STANDALONE PAGE: Magnet data:", magnetData);
              
              // For standalone magnets with gating, let MagnetRenderer handle lead capture
              // This onSubmit is only for non-gated magnets or direct form submissions
              // EXCEPT for multi-step forms, which should always save leads
              if (magnet?.gatingStrategy?.type && data.formType !== "multistep-form") {
                console.log("Magnet has gating strategy (not multi-step form), letting MagnetRenderer handle lead capture");
                return;
              }
              
              // For multi-step forms, always save the lead regardless of gating strategy
              if (data.formType === "multistep-form") {
                console.log("🎯 Multi-step form detected - proceeding with lead save");
              }
              
              // Check if this is a lead form submission
              const isLeadFormSubmission = data.email || data.name || data.phone || 
                                        data.inputs?.email || data.inputs?.name || data.inputs?.phone ||
                                        Object.keys(data).some(key => ['email', 'name', 'phone'].includes(key));
              
              if (!isLeadFormSubmission) {
                console.log("Not a lead form submission, skipping save");
                return;
              }
              
              try {
                console.log("Saving lead data to database...");
                console.log("magnetData:", magnetData);
                console.log("magnetData.id:", magnetData?.id);
                console.log("magnetData.userId:", magnetData?.userId);
                console.log("magnetData.content:", magnetData?.content);
                console.log("magnetData.config:", magnetData?.config);
                console.log("magnet:", magnet);
                console.log("Complete magnetData object:", JSON.stringify(magnetData, null, 2));
                
                if (!magnetData?.id) {
                  console.error("No magnet ID found in magnetData");
                  alert("❌ Error: Magnet ID not found. Please try again.");
                  return;
                }
                
                // Check if we have a userId from the magnet owner
                if (!magnetData?.userId) {
                  console.error("No userId found in magnetData - this magnet may not have an owner");
                  console.log("Will attempt to save lead with userId: null (anonymous lead)");
                }
                
                // Prepare the data structure for the leads API
                const leadData: any = {
                  inputs: data.inputs || data, // Use data.inputs if available (multi-step form), otherwise use data directly
                  formType: data.formType || "lead_capture",
                  magnetType: data.magnetType || magnet.type || 'unknown',
                  magnetTitle: data.magnetTitle || magnet.title || 'Untitled Magnet',
                  timestamp: data.timestamp || new Date().toISOString()
                };
                
                // Add multi-step form specific data if available
                if (data.multiStepResponses) {
                  leadData.multiStepResponses = data.multiStepResponses;
                  leadData.totalSteps = data.totalSteps;
                  leadData.completedSteps = data.completedSteps;
                }
                
                console.log("Sending lead data to API:", leadData);
                
                const response = await axios.post("/api/leads", {
                  magnetId: magnetData.id,
                  userId: magnetData?.userId || null, // Explicitly set to null if undefined
                  data: leadData
                });
                
                console.log("Lead saved successfully:", response.data);
                
                // Show success message (you can add a notification system here if needed)
                alert("✅ Lead captured successfully!");
                
              } catch (error: any) {
                console.error("Failed to save lead:", error);
                console.error("Error response:", error.response?.data);
                
                // Show more specific error messages
                let errorMessage = "Failed to save lead";
                if (error.response?.data?.details) {
                  if (error.response.data.details.includes('Lead_userId_fkey')) {
                    errorMessage = "Database error: Invalid user ID. Please contact support.";
                  } else if (error.response.data.details.includes('prisma')) {
                    errorMessage = "Database error: " + error.response.data.details;
                  } else {
                    errorMessage = error.response.data.details;
                  }
                } else if (error.response?.data?.error) {
                  errorMessage = error.response.data.error;
                }
                
                alert(`❌ ${errorMessage}`);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
} 