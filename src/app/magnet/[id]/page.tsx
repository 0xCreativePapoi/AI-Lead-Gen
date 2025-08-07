"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import axios from "axios";
import MagnetRenderer from "@/components/magnet/MagnetRenderer";
import Button from "@/components/ui/button/Button";
import { DownloadIcon } from "@/icons";
import PublishModal from "@/components/magnet/PublishModal";
import PublishResultsModal from "@/components/magnet/PublishResultsModal";
import GatingStrategy from "@/components/magnet/GatingStrategy";
import Notification from "@/components/ui/Notification";

interface MagnetConfig {
  id: string;
  title: string;
  description: string;
  type: "calculator" | "quiz" | "checklist" | "assessment" | "document" | "interactive";
  fields: any[];
  logic: any[];
  styling: any;
}

interface UserMagnet {
  id: string;
  name: string;
  description: string;
  type: string;
  content: MagnetConfig;
  isPublic: boolean;
  createdAt: string;
  originalTemplateId: string;
}

export default function UserMagnetCustomizationPage() {
  const params = useParams();
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const [originalMagnet, setOriginalMagnet] = useState<MagnetConfig | null>(null);
  const [customizedMagnet, setCustomizedMagnet] = useState<MagnetConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCustomization, setShowCustomization] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [editingField, setEditingField] = useState<number | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showPublishResultsModal, setShowPublishResultsModal] = useState(false);
  const [showGatingSettings, setShowGatingSettings] = useState(false);
  const [publishData, setPublishData] = useState<any>(null);
  const [notification, setNotification] = useState<{
    type: "warning" | "success" | "error" | "info";
    title: string;
    message: string;
    isVisible: boolean;
  }>({
    type: "info",
    title: "",
    message: "",
    isVisible: false
  });
  const [gatingStrategy, setGatingStrategy] = useState<{
    type: "no-gate" | "gate-before" | "gate-output";
    leadFormId?: string;
    ctaText?: string;
  }>({
    type: "no-gate",
    leadFormId: undefined,
    ctaText: ""
  });

  // Sample lead forms for demonstration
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
          required: false
        }
      ]
    }
  ];

  useEffect(() => {
    if (!isLoaded) return;
    
    if (!isSignedIn) {
      router.push("/signin");
      return;
    }

    const fetchOriginalMagnet = async () => {
      try {
        const response = await axios.get(`/api/templates/${params.id}`);
        const template = response.data.template;
        setOriginalMagnet(template.content);
        
        // Check if user already has a customized version
        try {
          const userMagnetResponse = await axios.get(`/api/user-magnets?templateId=${params.id}`);
          if (userMagnetResponse.data.userMagnet) {
            const userMagnetContent = userMagnetResponse.data.userMagnet.content;
            // Update the magnet ID with the real database ID if available
            if (userMagnetResponse.data.magnetId) {
              setCustomizedMagnet({
                ...userMagnetContent,
                id: userMagnetResponse.data.magnetId
              });
              console.log("Loaded existing magnet with ID:", userMagnetResponse.data.magnetId);
            } else {
              setCustomizedMagnet(userMagnetContent);
            }
          } else {
            setCustomizedMagnet(template.content);
          }
        } catch (err) {
          // No customized version exists, use original
          setCustomizedMagnet(template.content);
        }
      } catch (err) {
        setError("Template not found or access denied");
        console.error("Error fetching template:", err);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchOriginalMagnet();
    }
  }, [params.id, isLoaded, isSignedIn, router]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activeDropdown !== null) {
        setActiveDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeDropdown]);

  const handleSaveCustomization = async () => {
    if (!customizedMagnet) return;
    
    setSaving(true);
    try {
      const requestData = {
        name: customizedMagnet.title || "Customized Magnet",
        description: customizedMagnet.description || "Customized version of the template",
        type: customizedMagnet.type,
        content: customizedMagnet,
        originalTemplateId: params.id
      };
      
      console.log("Sending data to API:", requestData);
      
      const response = await axios.post("/api/user-magnets", requestData);
      
      console.log("Customized magnet saved successfully:", response.data);
      
      // Update the customizedMagnet with the real database ID
      if (response.data.magnetId) {
        setCustomizedMagnet({
          ...customizedMagnet,
          id: response.data.magnetId
        });
        console.log("Updated magnet ID to:", response.data.magnetId);
      }
      
      setShowCustomization(false);
    } catch (error: any) {
      console.error("Error saving customized magnet:", error);
      if (error.response) {
        console.error("Response data:", error.response.data);
        console.error("Response status:", error.response.status);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAIGeneration = async () => {
    if (!aiPrompt.trim() || !customizedMagnet) return;
    
    setAiGenerating(true);
    try {
      const response = await axios.post("/api/ai/customize-magnet", {
        originalMagnet: customizedMagnet,
        prompt: aiPrompt,
        templateId: params.id
      });
      
      setCustomizedMagnet(response.data.customizedMagnet);
      setAiPrompt("");
    } catch (error) {
      console.error("Error generating with AI:", error);
    } finally {
      setAiGenerating(false);
    }
  };

  const addField = () => {
    if (!customizedMagnet) return;
    
    const newField = {
      id: `field_${Date.now()}`,
      type: "text",
      label: "New Field",
      placeholder: "Enter value",
      required: false
    };
    
    setCustomizedMagnet({
      ...customizedMagnet,
      fields: [...customizedMagnet.fields, newField]
    });
  };

  const removeField = (index: number) => {
    if (!customizedMagnet) return;
    
    const newFields = customizedMagnet.fields.filter((_, i) => i !== index);
    setCustomizedMagnet({
      ...customizedMagnet,
      fields: newFields
    });
    setActiveDropdown(null);
  };

  const editField = (index: number) => {
    console.log("Edit field clicked:", index);
    // Simple prompt-based editing
    if (!customizedMagnet) return;
    
    const newLabel = prompt("Enter new field label:", customizedMagnet.fields[index].label);
    if (newLabel !== null) {
      const updatedField = {
        ...customizedMagnet.fields[index],
        label: newLabel
      };
      updateField(index, updatedField);
    }
    setActiveDropdown(null);
  };

  const updateField = (index: number, updatedField: any) => {
    if (!customizedMagnet) return;
    
    const newFields = [...customizedMagnet.fields];
    newFields[index] = updatedField;
    setCustomizedMagnet({
      ...customizedMagnet,
      fields: newFields
    });
    setEditingField(null);
  };

  const handleSubmit = async (data: Record<string, any>, result: any) => {
    // Only save leads if this is a lead form submission (not calculator results)
    // Check if data contains lead form fields (email, name, phone, etc.)
    const isLeadFormSubmission = data.email || data.name || data.phone;
    
    if (!isLeadFormSubmission) {
      console.log("Calculator result - not saving as lead");
      return;
    }
    
    // Use the magnet ID (can be template ID or real magnet ID)
    const magnetId = customizedMagnet?.id || params.id;
    
    try {
      console.log("Submitting lead with magnetId:", magnetId);
      console.log("customizedMagnet:", customizedMagnet);
      
      const response = await axios.post("/api/leads", {
        magnetId: magnetId,
        data: {
          inputs: data,
          formType: "lead_capture",
          timestamp: new Date().toISOString()
        }
      });
      
      console.log("Lead captured successfully:", response.data);
    } catch (error: any) {
      console.error("Error saving lead:", error);
    }
  };

  const handlePublish = async (publishingOption: string, customUrl?: string) => {
    console.log("Publishing magnet:", { publishingOption, customUrl });
    
    if (!customizedMagnet?.id) {
      setNotification({
        type: "error",
        title: "Cannot Publish",
        message: "Please save your magnet customization first before publishing.",
        isVisible: true
      });
      return;
    }

    // Check if lead gating is configured
    if (gatingStrategy.type !== "no-gate" && !gatingStrategy.leadFormId) {
      setNotification({
        type: "warning",
        title: "Lead Capture Not Configured",
        message: "Please configure lead capture settings before publishing. Click 'Lead Gating' to set up your capture form.",
        isVisible: true
      });
      return;
    }
    
    try {
      const response = await axios.post("/api/publish-magnet", {
        magnetId: customizedMagnet.id,
        publishingOption,
        customUrl
      });
      
      const { publishData: apiPublishData } = response.data;
      
      // Store publish data and show results modal
      setPublishData(apiPublishData);
      setShowPublishModal(false);
      setShowPublishResultsModal(true);
      
    } catch (error: any) {
      console.error("Error publishing magnet:", error);
      
      // Show more detailed error information
      if (error.response) {
        console.error("Response data:", error.response.data);
        console.error("Response status:", error.response.status);
        setNotification({
          type: "error",
          title: "Publish Failed",
          message: `Failed to publish magnet: ${error.response.data?.error || 'Unknown error'}`,
          isVisible: true
        });
      } else {
        setNotification({
          type: "error",
          title: "Publish Failed",
          message: "Failed to publish magnet. Please try again.",
          isVisible: true
        });
      }
    }
  };

  const handleSaveGatingStrategy = async () => {
    if (!customizedMagnet) return;
    
    try {
      console.log("Saving gating strategy:", gatingStrategy);
      console.log("Gating strategy type:", gatingStrategy.type);
      console.log("Lead form ID:", gatingStrategy.leadFormId);
      
      // Save the complete magnet configuration with gating strategy
      const completeMagnetConfig = {
        ...customizedMagnet,
        id: customizedMagnet?.id || `magnet-${Date.now()}`, // Ensure proper magnet ID
        gatingStrategy: gatingStrategy,
        leadForms: sampleLeadForms
      };
      
      console.log("Complete magnet config:", completeMagnetConfig);
      console.log("Gating strategy in config:", completeMagnetConfig.gatingStrategy);
      
      setCustomizedMagnet(completeMagnetConfig);
      
      const requestData = {
        name: customizedMagnet.title || "Customized Magnet",
        description: customizedMagnet.description || "Customized version of the template",
        type: customizedMagnet.type,
        content: completeMagnetConfig,
        originalTemplateId: params.id
      };
      
      console.log("Saving gating strategy to API:", requestData);
      console.log("Gating strategy in request data:", requestData.content.gatingStrategy);
      
      const response = await axios.post("/api/user-magnets", requestData);
      
      console.log("Gating strategy saved successfully:", response.data);
      
      // Update the customizedMagnet with the real database ID
      if (response.data.magnetId) {
        const updatedMagnetConfig = { ...completeMagnetConfig, id: response.data.magnetId };
        setCustomizedMagnet(updatedMagnetConfig);
        console.log("Updated magnet ID to:", response.data.magnetId);
      }
      
      setShowGatingSettings(false);
      setNotification({
        type: "success",
        title: "Lead Capture Settings Saved",
        message: "✅ Lead capture settings saved successfully!",
        isVisible: true
      });
    } catch (error: any) {
      console.error("Error saving gating strategy:", error);
      setNotification({
        type: "error",
        title: "Save Failed",
        message: "❌ Failed to save lead capture settings. Please try again.",
        isVisible: true
      });
    }
  };

  if (!isLoaded) {
    return (
      <div className="bg-gray-50 dark:bg-gray-950">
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

  if (error || !customizedMagnet) {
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
                {customizedMagnet.title}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Customize this template to match your brand
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  if (showGatingSettings) {
                    setShowGatingSettings(false);
                  }
                  setShowCustomization(!showCustomization);
                }}
                className="flex items-center gap-2"
              >
                🎨
                Customize
              </Button>
              <Button
                variant="outline"
                data-lead-gating-button
                onClick={() => {
                  if (showCustomization) {
                    setShowCustomization(false);
                  }
                  setShowGatingSettings(!showGatingSettings);
                }}
                className="flex items-center gap-2"
              >
                🔒
                Lead Gating
              </Button>

              <Button
                variant="primary"
                onClick={() => setShowPublishModal(true)}
                className="flex items-center gap-2"
              >
                🚀
                Publish
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Customization Panel */}
      {showCustomization && (
        <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 p-6">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Sidebar - Build Interface - 33.33% */}
              <div className="lg:col-span-1">
                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
                  {editingField !== null ? (
                    // Field Editor Interface
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                          Edit Field
                        </h2>
                        <button
                          onClick={() => setEditingField(null)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          ✕
                        </button>
                      </div>
                      
                      {customizedMagnet?.fields[editingField] && (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Field Label
                            </label>
                            <input
                              type="text"
                              value={customizedMagnet.fields[editingField].label || ""}
                              onChange={(e) => {
                                if (!customizedMagnet) return;
                                const updatedField = {
                                  ...customizedMagnet.fields[editingField],
                                  label: e.target.value
                                };
                                updateField(editingField, updatedField);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                            />
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Field Type
                            </label>
                            <select
                              value={customizedMagnet.fields[editingField].type || "text"}
                              onChange={(e) => {
                                if (!customizedMagnet) return;
                                const updatedField = {
                                  ...customizedMagnet.fields[editingField],
                                  type: e.target.value
                                };
                                updateField(editingField, updatedField);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                            >
                              <option value="text">Text Input</option>
                              <option value="number">Number Input</option>
                              <option value="slider">Slider</option>
                              <option value="select">Dropdown</option>
                              <option value="radio">Radio Buttons</option>
                              <option value="checkbox">Checkbox</option>
                            </select>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Placeholder Text
                            </label>
                            <input
                              type="text"
                              value={customizedMagnet.fields[editingField].placeholder || ""}
                              onChange={(e) => {
                                if (!customizedMagnet) return;
                                const updatedField = {
                                  ...customizedMagnet.fields[editingField],
                                  placeholder: e.target.value
                                };
                                updateField(editingField, updatedField);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                            />
                          </div>
                          
                          {/* Range Settings for Slider/Number Type */}
                          {(customizedMagnet.fields[editingField].type === "slider" || customizedMagnet.fields[editingField].type === "number") && (
                            <div className="space-y-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  Minimum Value
                                </label>
                                <input
                                  type="number"
                                  value={customizedMagnet.fields[editingField].min || 0}
                                  onChange={(e) => {
                                    if (!customizedMagnet) return;
                                    const updatedField = {
                                      ...customizedMagnet.fields[editingField],
                                      min: parseInt(e.target.value) || 0
                                    };
                                    updateField(editingField, updatedField);
                                  }}
                                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                />
                              </div>
                              
                              <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  Maximum Value
                                </label>
                                <input
                                  type="number"
                                  value={customizedMagnet.fields[editingField].max || 100}
                                  onChange={(e) => {
                                    if (!customizedMagnet) return;
                                    const updatedField = {
                                      ...customizedMagnet.fields[editingField],
                                      max: parseInt(e.target.value) || 100
                                    };
                                    updateField(editingField, updatedField);
                                  }}
                                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                />
                              </div>
                              
                              <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  Default Value
                                </label>
                                <input
                                  type="number"
                                  value={customizedMagnet.fields[editingField].defaultValue || customizedMagnet.fields[editingField].min || 0}
                                  onChange={(e) => {
                                    if (!customizedMagnet) return;
                                    const updatedField = {
                                      ...customizedMagnet.fields[editingField],
                                      defaultValue: parseInt(e.target.value) || 0
                                    };
                                    updateField(editingField, updatedField);
                                  }}
                                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                />
                              </div>
                            </div>
                          )}
                          
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              checked={customizedMagnet.fields[editingField].required || false}
                              onChange={(e) => {
                                if (!customizedMagnet) return;
                                const updatedField = {
                                  ...customizedMagnet.fields[editingField],
                                  required: e.target.checked
                                };
                                updateField(editingField, updatedField);
                              }}
                              className="mr-2"
                            />
                            <label className="text-sm text-gray-700 dark:text-gray-300">
                              Required field
                            </label>
                          </div>
                          
                          <div className="pt-4">
                            <button
                              onClick={() => setEditingField(null)}
                              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                            >
                              Save Changes
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    // Original Build Interface
                    <>
                      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                        Build
                      </h2>
                  
                      {/* AI Generator Card */}
                      <div className="bg-white dark:bg-gray-700 rounded-lg p-4 mb-6 border border-gray-200 dark:border-gray-600">
                        <div className="flex items-center gap-3 mb-3">
                          <span className="text-2xl">✨</span>
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white">AI Magnet Generator</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                              Describe your changes in plain language
                            </p>
                          </div>
                        </div>
                        <textarea
                          placeholder="Describe how you want to modify this magnet... (e.g., 'Change the color to blue, make the font larger, add a new field for phone number')"
                          className="w-full h-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm resize-none"
                          value={aiPrompt}
                          onChange={(e) => setAiPrompt(e.target.value)}
                        />
                        <Button
                          variant="primary"
                          onClick={handleAIGeneration}
                          disabled={aiGenerating}
                          className="w-full mt-3 flex items-center justify-center gap-2"
                        >
                          {aiGenerating ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              Generating...
                            </>
                          ) : (
                            <>
                              ✨
                              Generate with AI
                            </>
                          )}
                        </Button>
                      </div>

                      {/* Fields Section */}
                      <div className="mb-6">
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                          <span className="text-purple-500">📋</span>
                          FIELDS
                        </h3>
                        <div className="space-y-2">
                          {customizedMagnet?.fields?.map((field, index) => (
                            <div key={index} className="relative">
                              <div className="flex items-center justify-between bg-white dark:bg-gray-700 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                                <div className="flex items-center gap-2">
                                  <span className="text-purple-500">📝</span>
                                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                                    {field.label}
                                  </span>
                                </div>
                                <button
                                  onClick={() => {
                                    console.log("Dropdown clicked for field:", index);
                                    setActiveDropdown(activeDropdown === index ? null : index);
                                  }}
                                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1"
                                >
                                  ⋯
                                </button>
                              </div>
                              
                              {/* Dropdown Menu */}
                              {activeDropdown === index && (
                                <div className="absolute right-0 top-full mt-1 bg-gray-800 dark:bg-gray-700 rounded-lg shadow-lg border border-gray-600 z-10 min-w-[120px]">
                                  <button
                                    onClick={() => editField(index)}
                                    className="w-full flex items-center justify-between px-3 py-2 text-sm text-white hover:bg-gray-700 dark:hover:bg-gray-600 rounded-t-lg"
                                  >
                                    <span>Edit</span>
                                    <span>✏️</span>
                                  </button>
                                  <button
                                    onClick={() => removeField(index)}
                                    className="w-full flex items-center justify-between px-3 py-2 text-sm text-red-400 hover:bg-gray-700 dark:hover:bg-gray-600 rounded-b-lg"
                                  >
                                    <span>Delete</span>
                                    <span>🗑️</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                          <button
                            onClick={addField}
                            className="w-full text-left text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white py-2 px-3 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
                          >
                            + Add Field
                          </button>
                        </div>
                      </div>

                      {/* Save/Cancel Buttons */}
                      <div className="flex gap-2 mt-6">
                        <Button
                          variant="primary"
                          onClick={handleSaveCustomization}
                          disabled={saving}
                          className="flex-1 flex items-center justify-center gap-2"
                        >
                          💾
                          {saving ? "Saving..." : "Save Changes"}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setShowCustomization(false)}
                          className="flex-1"
                        >
                          Cancel
                        </Button>
                      </div>

                    </>
                  )}
                </div>
              </div>

              {/* Right Side - Style Customization and Preview - 66.66% */}
              <div className="lg:col-span-2">
                <div className="grid grid-cols-1 gap-6">
                  {/* Magnet Preview */}
                  <div>
                    <div className="space-y-6">
                      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                        Live Preview
                      </h2>
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                        <MagnetRenderer 
                          magnet={{
                            ...customizedMagnet,
                            gatingStrategy: gatingStrategy,
                            leadForms: sampleLeadForms
                          }} 
                          onSubmit={handleSubmit} 
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
                </div>
      )}

      {/* Lead Gating Settings Panel - Replaces customization panel */}
      {showGatingSettings && (
        <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 p-6">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Sidebar - Gating Settings - 33.33% */}
              <div className="lg:col-span-1">
                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      Lead Capture Settings
                    </h2>
                    <button
                      onClick={() => setShowGatingSettings(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      ✕
                    </button>
                  </div>
                  
                  <GatingStrategy
                    gatingStrategy={gatingStrategy}
                    onGatingStrategyChange={setGatingStrategy}
                    leadForms={sampleLeadForms}
                    onLeadFormChange={(formId) => setGatingStrategy(prev => ({ ...prev, leadFormId: formId }))}
                  />
                  
                  <div className="flex gap-2 mt-6">
                    <Button
                      variant="primary"
                      onClick={handleSaveGatingStrategy}
                      className="flex-1 flex items-center justify-center gap-2"
                    >
                      💾
                      Save Settings
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowGatingSettings(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>

              {/* Right Side - Preview with Gating - 66.66% */}
              <div className="lg:col-span-2">
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Preview with Lead Capture
                  </h2>
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                    <MagnetRenderer 
                      magnet={{
                        ...customizedMagnet,
                        gatingStrategy: gatingStrategy,
                        leadForms: sampleLeadForms
                      }} 
                      onSubmit={handleSubmit} 
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Magnet Preview - When no panels are open */}
      {!showCustomization && !showGatingSettings && (
        <div className="flex items-center justify-center py-8">
          <div className="max-w-4xl w-full">
            <MagnetRenderer 
              magnet={{
                ...customizedMagnet,
                gatingStrategy: gatingStrategy,
                leadForms: sampleLeadForms
              }} 
              onSubmit={handleSubmit} 
            />
          </div>
        </div>
      )}

      {/* Lead Capture Status Display - When no panels are open */}
      {!showCustomization && !showGatingSettings && (
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="bg-white dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              🔒 Lead Capture Status
            </h3>
            {gatingStrategy.type === "no-gate" ? (
              <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
                <span>⚠️</span>
                <span className="text-sm">No lead capture configured. Click "Lead Gating" to set up capture forms.</span>
              </div>
            ) : gatingStrategy.leadFormId ? (
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                <span>✅</span>
                <span className="text-sm">
                  Lead capture configured: {gatingStrategy.type === "gate-before" ? "Gate Before Access" : 
                    gatingStrategy.type === "gate-output" ? "Gate Output" : "Unknown"}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <span>❌</span>
                <span className="text-sm">Lead capture type selected but no form configured. Click "Lead Gating" to complete setup.</span>
              </div>
            )}
          </div>
        </div>
      )}





      {/* Publish Modal */}
      <PublishModal
        isOpen={showPublishModal}
        onClose={() => setShowPublishModal(false)}
        onPublish={handlePublish}
        magnet={customizedMagnet}
        gatingStrategy={gatingStrategy}
      />
      
      {/* Publish Results Modal */}
      {publishData && (
        <PublishResultsModal
          isOpen={showPublishResultsModal}
          onClose={() => setShowPublishResultsModal(false)}
          publishData={publishData}
        />
      )}
      
      {/* Notification */}
      <Notification
        type={notification.type}
        title={notification.title}
        message={notification.message}
        isVisible={notification.isVisible}
        onClose={() => setNotification(prev => ({ ...prev, isVisible: false }))}
      />
    </div>
  );
}