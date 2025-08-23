"use client"

import React, { useState, useEffect, Suspense } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import Button from "@/components/ui/button/Button";
import { 
  PlugInIcon, 
  FileIcon, 
  CheckLineIcon, 
  DocsIcon, 
  ListIcon,
  BoltIcon
} from "@/icons";
import Notification from "@/components/ui/Notification";
import QuizRenderer from "@/components/magnet/QuizRenderer";
import AssessmentRenderer from "@/components/magnet/AssessmentRenderer";
import MultiStepFormRenderer from "@/components/magnet/MultiStepFormRenderer";
import QuizBuilder from "@/components/magnet/QuizBuilder";
import AssessmentBuilder from "@/components/magnet/AssessmentBuilder";
import MultiStepFormBuilder from "@/components/magnet/MultiStepFormBuilder";
import CalculatorBuilder from "@/components/magnet/CalculatorBuilder";
import { QuizSubmission } from "@/types/quiz";
import { AssessmentSubmission } from "@/types/assessment";
import { MultiStepFormResponse } from "@/types/multistep-form";

const MAGNET_TYPES = [
  { 
    value: "calculator", 
    label: "Calculator", 
    icon: "🧮",
    description: "Interactive calculators for ROI, mortgage, BMI, etc."
  },
  { 
    value: "quiz", 
    label: "Quiz", 
    icon: "❓",
    description: "Personality quizzes and fun assessments"
  },
  { 
    value: "assessment", 
    label: "Assessment", 
    icon: "📊",
    description: "Professional skill and knowledge assessments"
  },
  { 
    value: "checklist", 
    label: "Checklist", 
    icon: "✅",
    description: "Step-by-step checklists and guides"
  },
  { 
    value: "document", 
    label: "Document", 
    icon: "📄",
    description: "Downloadable resources and guides"
  },
  { 
    value: "multistep-form", 
    label: "Multi-step Form", 
    icon: "📋",
    description: "Progressive forms for lead capture"
  }
];

const SAMPLE_PROMPTS = {
  calculator: [
    "Create a property investment ROI calculator that helps real estate investors calculate purchase price, selling price, commission, closing costs, and net profit",
    "Build a loan payment calculator with monthly payment breakdown, total interest, and amortization schedule for different loan terms",
    "Design a retirement savings calculator that shows compound interest growth with monthly contributions and different investment scenarios",
    "Make a business ROI calculator for marketing campaigns with cost per acquisition, lifetime value, and profit margins",
    "Create a mortgage affordability calculator with income, debt ratios, and down payment requirements"
  ],
  quiz: [
    "Create a personality quiz to help users discover their leadership style with detailed results and recommendations",
    "Build a knowledge test for digital marketing with multiple choice questions and score tracking",
    "Design a product matcher quiz that recommends the best software tools based on user needs and preferences",
    "Make a skill assessment quiz for project management with practical scenarios and skill level evaluation",
    "Create a customer satisfaction survey with rating scales and feedback collection"
  ],
  assessment: [
    "Create a team performance assessment with 360-degree feedback and improvement recommendations",
    "Build a customer experience assessment with journey mapping and pain point identification",
    "Design a market opportunity assessment with competitive analysis and growth potential evaluation",
    "Make a financial health assessment for small businesses with cash flow analysis and risk indicators",
    "Create a technology readiness assessment with infrastructure evaluation and migration planning"
  ],
  checklist: [
    "Create an SEO audit checklist with progress tracking and priority levels for website optimization",
    "Build a product launch checklist with timeline tracking and team assignment features",
    "Design a security audit checklist for small businesses with compliance requirements and risk assessment",
    "Make an employee onboarding checklist with task dependencies and completion tracking",
    "Create a content marketing checklist with editorial calendar integration and performance metrics"
  ],
  document: [
    "Business plan template download magnet",
    "Marketing strategy guide download magnet", 
    "Financial planning workbook download magnet",
    "Project management template download magnet",
    "Sales funnel blueprint download magnet"
  ],
  "multistep-form": [
    "Create a multi-step form for collecting detailed user information for a lead generation campaign.",
    "Design a form to gather user preferences and demographics for targeted marketing.",
    "Build a registration form for a new user onboarding process.",
    "Make a survey form to collect feedback on a product or service.",
    "Create a contact form for user inquiries and support."
  ]
};

// Component that uses useSearchParams - must be wrapped in Suspense
function CreateMagnetContent() {
  const { isLoaded, isSignedIn } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedMagnet, setGeneratedMagnet] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<string>("");
  const [selectedType, setSelectedType] = useState<"calculator" | "quiz" | "assessment" | "checklist" | "document" | "multistep-form">("calculator");
  const [notification, setNotification] = useState<{
    type: "success" | "error" | "info";
    title: string;
    message: string;
    isVisible: boolean;
  }>({
    type: "info",
    title: "",
    message: "",
    isVisible: false
  });
  
  // Document upload state for document magnets
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentSummary, setDocumentSummary] = useState("");
  const [uploadedDocument, setUploadedDocument] = useState<{
    name: string;
    size: number;
    type: string;
    data: string;
  } | null>(null);
  
  // Test functionality state
  const [testValues, setTestValues] = useState<{ [key: string]: any }>({});
  const [testResult, setTestResult] = useState<number | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Builder state
  const [showQuizBuilder, setShowQuizBuilder] = useState(false);
  const [showAssessmentBuilder, setShowAssessmentBuilder] = useState(false);
  const [showMultiStepFormBuilder, setShowMultiStepFormBuilder] = useState(false);
  const [showCalculatorBuilder, setShowCalculatorBuilder] = useState(false);

  // Auto-hide notifications after 5 seconds
  useEffect(() => {
    if (notification.isVisible) {
      const timer = setTimeout(() => {
        setNotification(prev => ({ ...prev, isVisible: false }));
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification.isVisible]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.push("/signin");
      return;
    }
    
    // Fetch user role from backend
    const fetchRole = async () => {
      try {
        // First ensure user exists in database
        try {
          await axios.post('/api/users/ensure');
        } catch (ensureError) {
          console.warn("Failed to ensure user:", ensureError);
        }
        
        const res = await axios.get("/api/user/role");
        setRole(res.data.role);
        
        // Redirect admin users to admin create-magnet page
        if (res.data.role === "admin") {
          router.push("/admin/create-magnet");
        }
      } catch {
        setRole("user");
      }
    };
    fetchRole();
  }, [isLoaded, isSignedIn, router]);

  // Handle type parameter from URL query string
  useEffect(() => {
    const typeFromUrl = searchParams.get('type');
    if (typeFromUrl && MAGNET_TYPES.find(t => t.value === typeFromUrl)) {
      setSelectedType(typeFromUrl as any);
      // Set default prompt based on type
      const typeInfo = MAGNET_TYPES.find(t => t.value === typeFromUrl);
      if (typeInfo) {
        setPrompt(SAMPLE_PROMPTS[typeFromUrl as keyof typeof SAMPLE_PROMPTS]?.[0] || "");
      }
    }
  }, [searchParams]);

  const handleTypeSelect = (type: "calculator" | "quiz" | "assessment" | "checklist" | "document" | "multistep-form") => {
    setSelectedType(type);
    setPrompt(SAMPLE_PROMPTS[type]?.[0] || "");
    setGeneratedMagnet(null);
    setTestValues({});
    setTestResult(null);
    
    // Reset document fields when switching to document type
    if (type === "document") {
      setDocumentTitle("");
      setDocumentSummary("");
      setUploadedDocument(null);
    }
  };

  const generateMagnet = async () => {
    if (!prompt.trim()) {
      setNotification({
        type: "error",
        title: "Missing Prompt",
        message: "❌ Please enter a description for your magnet",
        isVisible: true
      });
      return;
    }

    setIsGenerating(true);
    try {
      const response = await axios.post("/api/ai/generate-magnet", {
        prompt: prompt,
        type: selectedType
      });

      setGeneratedMagnet(response.data.magnet);
      setTestValues({});
      setTestResult(null);
      console.log("Generated magnet:", response.data.magnet);
      
      setNotification({
        type: "success",
        title: "Magnet Generated",
        message: "✅ Your magnet has been generated successfully!",
        isVisible: true
      });
    } catch (error) {
      console.error("Error generating magnet:", error);
      setNotification({
        type: "error",
        title: "Generation Failed",
        message: "❌ Failed to generate magnet. Please try again.",
        isVisible: true
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!generatedMagnet) return;

    setLoading(true);
    try {
      // Save to templates as a private template (draft)
      const response = await axios.post("/api/templates", {
        name: generatedMagnet.title || `My ${selectedType}`,
        description: generatedMagnet.description || `AI-generated ${selectedType}`,
        type: selectedType,
        content: generatedMagnet,
        isPublic: false // Keep it private to the user
      });

      console.log("Magnet saved:", response.data);
      setNotification({
        type: "success",
        title: "Draft Saved!",
        message: "✅ Your magnet has been saved as a private draft. You can find it in 'My Magnets' where you can edit, customize, and publish it when ready.",
        isVisible: true
      });
      
      // Reset form
      setSelectedType("calculator");
      setPrompt("");
      setGeneratedMagnet(null);
      setTestValues({});
      setTestResult(null);
      
      // Redirect to My Magnets page after a short delay
      setTimeout(() => {
        router.push("/my-magnets");
      }, 2000);
    } catch (error) {
      console.error("Error saving magnet:", error);
      setNotification({
        type: "error",
        title: "Save Failed",
        message: "❌ Failed to save magnet. Please try again.",
        isVisible: true
      });
    } finally {
      setLoading(false);
    }
  };

  const testMagnet = () => {
    if (!generatedMagnet) return;
    
    setIsTesting(true);
    try {
      // Debug: Log current test values
      console.log("Test Values:", testValues);
      console.log("Generated Magnet Logic:", generatedMagnet.logic);
      
      // Execute the logic based on the generated magnet
      let result = 0;
      
      generatedMagnet.logic.forEach((logic: any) => {
        try {
          // Create a safe evaluation context
          const context = { ...testValues };
          
          // Replace field references in condition
          let condition = logic.condition;
          Object.keys(context).forEach(fieldId => {
            const regex = new RegExp(`\\b${fieldId}\\b`, 'g');
            condition = condition.replace(regex, JSON.stringify(context[fieldId]));
          });
          
          // Evaluate condition safely
          let conditionResult = false;
          try {
            conditionResult = eval(condition);
          } catch (e) {
            console.warn("Error evaluating condition:", condition, e);
          }
          
          if (conditionResult) {
            // Execute the action
            if (logic.action === "calculate") {
              let calculation = logic.value;
              
              // Replace field references in calculation
              Object.keys(context).forEach(fieldId => {
                const regex = new RegExp(`\\b${fieldId}\\b`, 'g');
                calculation = calculation.replace(regex, JSON.stringify(context[fieldId]));
              });
              
              try {
                result = eval(calculation);
              } catch (e) {
                console.warn("Error evaluating calculation:", calculation, e);
              }
            }
          }
        } catch (logicError) {
          console.warn("Error processing logic rule:", logic, logicError);
        }
      });
      
      // If no result was calculated, try a smart fallback based on the magnet type
      if (result === 0 && Object.keys(testValues).length > 0) {
        if (generatedMagnet.type === "calculator") {
          // For calculators, use a simple sum of numeric values
          const numericValues = Object.values(testValues).filter(v => typeof v === 'number');
          result = numericValues.reduce((sum, val) => sum + val, 0);
          console.log("Using simple fallback calculation:", result);
        } else if (generatedMagnet.type === "checklist") {
          // For checklists, calculate completion percentage
          let totalItems = 0;
          let completedItems = 0;
          
          generatedMagnet.fields.forEach((field: any) => {
            if (field.type === "checkbox" && Array.isArray(field.options)) {
              totalItems += field.options.length;
              if (Array.isArray(testValues[field.id])) {
                completedItems += testValues[field.id].length;
              }
            }
          });
          
          if (totalItems > 0) {
            result = Math.round((completedItems / totalItems) * 100);
            console.log("Checklist completion calculation:", { completedItems, totalItems, result });
          } else {
            result = 0;
          }
        } else {
          // For other types, use a simple sum
          const numericValues = Object.values(testValues).filter(v => typeof v === 'number');
          result = numericValues.reduce((sum, val) => sum + val, 0);
          console.log("Using simple fallback calculation:", result);
        }
      }
      
      setTestResult(result);
    } catch (error) {
      console.error("Error testing magnet:", error);
      setNotification({
        type: "error",
        title: "Test Failed",
        message: "❌ Error testing magnet. Please check your inputs.",
        isVisible: true
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleContinue = () => {
    // For non-calculator magnets, just show success
    setNotification({
      type: "success",
      title: "Ready to Save",
      message: "✅ Your magnet is ready to be saved!",
      isVisible: true
    });
  };

  // Handle quiz configuration updates
  const handleQuizConfigUpdate = (quizConfig: any) => {
    setGeneratedMagnet((prev: any) => prev ? {
      ...prev,
      quizConfig: quizConfig
    } : null);
    setShowQuizBuilder(false);
    setNotification({
      type: "success",
      title: "Quiz Updated!",
      message: "Quiz configuration has been updated successfully!",
      isVisible: true
    });
  };

  // Handle assessment configuration updates
  const handleAssessmentConfigUpdate = (assessmentConfig: any) => {
    setGeneratedMagnet((prev: any) => prev ? {
      ...prev,
      assessmentConfig: assessmentConfig
    } : null);
    setShowAssessmentBuilder(false);
    setNotification({
      type: "success",
      title: "Assessment Updated!",
      message: "Assessment configuration has been updated successfully!",
      isVisible: true
    });
  };

  if (!isLoaded || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Notification */}
      {notification.isVisible && (
        <Notification
          type={notification.type}
          title={notification.title}
          message={notification.message}
          isVisible={notification.isVisible}
          onClose={() => setNotification(prev => ({ ...prev, isVisible: false }))}
        />
      )}
      
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          Create {selectedType ? selectedType.charAt(0).toUpperCase() + selectedType.slice(1) : 'Your Lead Magnet'}
        </h1>
      </div>

      {/* Magnet Type Selection */}
      {/* <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-theme-xs">
        <div className="flex items-center space-x-2 mb-4">
          <span className="text-2xl">🎯</span>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Choose Magnet Type
          </h2>
        </div>
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          Select the type of lead magnet you want to create
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {MAGNET_TYPES.map((type) => (
            <button
              key={type.value}
              onClick={() => handleTypeSelect(type.value as any)}
              className={`p-6 rounded-xl border-2 transition-all duration-200 text-left hover:shadow-lg ${
                selectedType === type.value
                  ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                  : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">{type.icon}</span>
                <h3 className="font-semibold text-gray-900 dark:text-white">{type.label}</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">{type.description}</p>
            </button>
          ))}
        </div>
      </div> */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Side - Document Creation Form (for Documents) or AI Prompt (for others) */}
        <div className="space-y-6">
          {selectedType === "document" ? (
            // Document Creation Form (No AI needed)
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-theme-xs">
              <div className="flex items-center space-x-2 mb-4">
                <span className="text-2xl">📄</span>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Create Document Magnet
                </h2>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Upload a document and configure the gating system. No AI generation needed.
              </p>
              
              <div className="space-y-6">
                {/* Document Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Document Title *
                  </label>
                  <input
                    type="text"
                    value={documentTitle}
                    onChange={(e) => setDocumentTitle(e.target.value)}
                    placeholder="Enter document title (e.g., Business Plan Template)"
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-3 py-2 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
                    required
                  />
                </div>

                {/* Document Summary */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Document Summary *
                  </label>
                  <textarea
                    value={documentSummary}
                    onChange={(e) => setDocumentSummary(e.target.value)}
                    placeholder="Describe what this document contains and its value to users"
                    rows={3}
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-3 py-2 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
                    required
                  />
                </div>

                {/* Document Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Upload Document *
                  </label>
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
                    <input
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          // Check file size (50MB = 50 * 1024 * 1024 bytes)
                          const maxSize = 50 * 1024 * 1024; // 50MB
                          if (file.size > maxSize) {
                            alert(`File size too large. Maximum allowed size is 50MB. Current file size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
                            return;
                          }
                          
                          const reader = new FileReader();
                          reader.onload = () => {
                            const base64Data = reader.result as string;
                            setUploadedDocument({
                              name: file.name,
                              size: file.size,
                              type: file.type,
                              data: base64Data
                            });
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                      id="document-file-upload"
                      accept=".pdf,.doc,.docx,.txt,.rtf"
                    />
                    <label htmlFor="document-file-upload" className="cursor-pointer">
                      <div className="text-gray-600 dark:text-gray-400 mb-2">
                        <span className="text-2xl">📎</span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {uploadedDocument?.name 
                          ? `Uploaded: ${uploadedDocument.name}`
                          : "Click to upload document"
                        }
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                        PDF, DOC, DOCX, TXT, RTF (Max 50MB)
                      </p>
                    </label>
                  </div>
                </div>

                {/* Create Document Magnet Button */}
                <Button
                  onClick={() => {
                    // Create a simple document magnet structure with NO gating
                    const documentMagnet = {
                      id: `document_${Date.now()}`,
                      type: "document" as const,
                      title: documentTitle || "Document Download",
                      description: documentSummary || "Download this valuable resource",
                      fields: [], // No fields needed for document magnets
                      logic: [{
                        id: "doc_logic_1",
                        condition: "true",
                        action: "set",
                        target: "result",
                        value: "Document available for download"
                      }],
                      styling: {
                        primaryColor: "#3B82F6",
                        secondaryColor: "#6B7280",
                        backgroundColor: "#FFFFFF",
                        resultBackgroundColor: "#F3F4F6",
                        textColor: "#1F2937",
                        borderRadius: 8,
                        fontFamily: "Inter, sans-serif",
                        showLogo: false,
                        theme: "light"
                      },
                      gatingStrategy: {
                        type: "gate-before" as const,
                        leadFormId: "name-email", // Default to name & email form
                        ctaText: "Download Document"
                      },
                      leadForms: [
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
                        }
                      ],
                      documentData: {
                        title: documentTitle,
                        summary: documentSummary,
                        file: uploadedDocument
                      }
                    };
                    
                    setGeneratedMagnet(documentMagnet);
                  }}
                  disabled={!documentTitle.trim() || !documentSummary.trim() || !uploadedDocument}
                  variant="primary"
                  className="w-full"
                >
                  Create Gated Document Magnet
                </Button>
              </div>
            </div>
          ) : (
            // AI Prompt Interface (for other magnet types)
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-theme-xs">
              <div className="flex items-center space-x-2 mb-4">
                <span className="text-2xl">✨</span>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Generate with AI
                </h2>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Create a custom {selectedType} using AI. Describe what you want to build.
              </p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Describe your {selectedType}
                  </label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={`e.g., ${SAMPLE_PROMPTS[selectedType]?.[0]?.substring(0, 60) || 'Create a useful tool for your audience'}...`}
                    className="w-full h-32 rounded-lg border border-gray-200 dark:border-gray-800 px-3 py-3 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white resize-none"
                  />
                </div>

                {/* Sample Prompts */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Examples for {selectedType.charAt(0).toUpperCase() + selectedType.slice(1)}:
                  </h4>
                  <div className="space-y-2">
                    {SAMPLE_PROMPTS[selectedType]?.map((samplePrompt, index) => (
                      <button
                        key={index}
                        onClick={() => setPrompt(samplePrompt)}
                        className="block w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-brand-300 dark:hover:border-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/10 transition-all duration-200 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                      >
                        {samplePrompt}
                      </button>
                    ))}
                  </div>
                </div>
                
                <Button
                  onClick={generateMagnet}
                  disabled={isGenerating || !prompt.trim()}
                  variant="primary"
                  className="w-full"
                >
                  {isGenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <BoltIcon className="w-4 h-4 mr-2" />
                      Generate with AI
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side - Live Preview & Testing OR Document Magnet Preview */}
        <div className="space-y-6">
          {selectedType === "document" ? (
            // Document Magnet Preview (shows how it will look when saved)
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-theme-xs">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              📄 Document Magnet Preview
            </h3>
            
            {generatedMagnet ? (
              <div className="space-y-4">
                {/* Document Preview Card */}
                <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 text-center">
                  <div className="text-4xl mb-4">📄</div>
                  <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                    {generatedMagnet.title || "Document Title"}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {generatedMagnet.description || "Document description"}
                  </p>
                  
                  {/* Document Info */}
                  {uploadedDocument && (
                    <div className="flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-4">
                      <span>📎 {uploadedDocument.name}</span>
                      <span>•</span>
                      <span>{(uploadedDocument.size / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                  )}
                  
                  {/* Download Button Preview */}
                  <button
                    disabled
                    className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg opacity-75 cursor-not-allowed"
                  >
                    📥 Download Document
                  </button>
                </div>
                
                {/* Magnet Details */}
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
                    Magnet Details
                  </h4>
                  <div className="space-y-2 text-xs text-blue-800 dark:text-blue-200">
                    <p><strong>Type:</strong> Document Magnet</p>
                    <p><strong>Gating:</strong> Gate Before (Email Required)</p>
                    <p><strong>Status:</strong> Ready to Save</p>
                    {uploadedDocument && (
                      <p><strong>File:</strong> {uploadedDocument.name}</p>
                    )}
                  </div>
                </div>
                
                {/* Save Instructions */}
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-green-900 dark:text-green-100 mb-2">
                    ✅ Ready to Save
                  </h4>
                                       <p className="text-xs text-green-800 dark:text-green-200">
                       This document magnet is ready to be saved. Users will need to provide their name and email before they can download the document.
                     </p>
                </div>
                
                {/* Save Button for Document */}
                <Button
                  onClick={handleSave}
                  disabled={loading}
                  variant="primary"
                  className="w-full"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      💾 Save as Draft
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                <div className="text-4xl mb-4">📄</div>
                <p>Fill out the document form on the left to see the preview here</p>
              </div>
            )}
          </div>
        ) : (
          // Live Preview & Testing (for other magnet types)
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-theme-xs">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Live Preview & Testing
            </h3>
            
            {generatedMagnet ? (
              <div className="space-y-4">
                {/* Quiz Preview - Show actual quiz for quiz magnets */}
                {generatedMagnet.type === "quiz" && generatedMagnet.quizConfig ? (
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-800">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
                      🎯 Quiz Preview
                    </h4>
                    <QuizRenderer
                      config={generatedMagnet.quizConfig}
                      onComplete={(submission: QuizSubmission) => {
                        console.log('Quiz completed in preview:', submission);
                        // Don't save lead in preview mode
                      }}
                      styling={{
                        primaryColor: generatedMagnet.styling?.primaryColor || '#3B82F6',
                        backgroundColor: generatedMagnet.styling?.backgroundColor || '#ffffff',
                        textColor: generatedMagnet.styling?.textColor || '#111827',
                        buttonTextColor: generatedMagnet.styling?.textColor || '#ffffff'
                      }}
                    />
                  </div>
                ) : generatedMagnet.type === "assessment" && generatedMagnet.assessmentConfig ? (
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-800">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
                      📊 Assessment Preview
                    </h4>
                    <AssessmentRenderer
                      config={generatedMagnet.assessmentConfig}
                      onComplete={(submission: AssessmentSubmission) => {
                        console.log('Assessment completed in preview:', submission);
                        // Don't save lead in preview mode
                      }}
                      styling={{
                        primaryColor: generatedMagnet.styling?.primaryColor || '#10B981',
                        backgroundColor: generatedMagnet.styling?.backgroundColor || '#ffffff',
                        textColor: generatedMagnet.styling?.textColor || '#111827',
                        buttonTextColor: generatedMagnet.styling?.textColor || '#ffffff'
                      }}
                    />
                  </div>
                ) : generatedMagnet.type === "multistep-form" && generatedMagnet.multiStepFormConfig ? (
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-800">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
                      📝 Multi-Step Form Preview
                    </h4>
                    <MultiStepFormRenderer
                      config={generatedMagnet.multiStepFormConfig}
                      onComplete={(responses: MultiStepFormResponse[]) => {
                        console.log('Multi-step form completed in preview:', responses);
                        // Don't save lead in preview mode
                      }}
                      styling={{
                        primaryColor: generatedMagnet.styling?.primaryColor || '#10B981',
                        backgroundColor: generatedMagnet.styling?.backgroundColor || '#ffffff',
                        textColor: generatedMagnet.styling?.textColor || '#111827',
                        buttonTextColor: generatedMagnet.styling?.textColor || '#ffffff'
                      }}
                    />
                  </div>
                ) : (
                  /* Test Inputs for other magnet types */
                  <div className="space-y-3">
                    {generatedMagnet.fields && generatedMagnet.fields.map((field: any) => (
                      <div key={field.id}>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          {field.label}
                          {field.unit && <span className="text-gray-500 ml-1">({field.unit})</span>}
                        </label>
                        {field.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                            {field.description}
                          </p>
                        )}
                        {field.type === "number" && (
                          <input
                            type="number"
                            value={testValues[field.id] || ""}
                            onChange={(e) => setTestValues({
                              ...testValues,
                              [field.id]: parseFloat(e.target.value) || 0
                            })}
                            placeholder={field.placeholder}
                            min={field.min}
                            max={field.max}
                            step={field.step}
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-3 py-2 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
                          />
                        )}
                        {field.type === "select" && (
                          <select
                            value={testValues[field.id] || ""}
                            onChange={(e) => setTestValues({
                              ...testValues,
                              [field.id]: e.target.value
                            })}
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-3 py-2 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
                          >
                            <option value="">Select...</option>
                            {field.options?.map((option: string) => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                        )}
                        
                        {field.type === "radio" && (
                          <div className="space-y-2">
                            {field.options?.map((option: string) => (
                              <div key={option} className="flex items-center">
                                <input
                                  type="radio"
                                  name={field.id}
                                  value={option}
                                  checked={testValues[field.id] === option}
                                  onChange={(e) => setTestValues({
                                    ...testValues,
                                    [field.id]: e.target.value
                                  })}
                                  className="rounded-full border-gray-300 text-brand-500 focus:ring-brand-500"
                                />
                                <label className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                                  {option}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                        {field.type === "checkbox" && (
                          <div className="space-y-2">
                            {field.options?.map((option: string) => (
                              <div key={option} className="flex items-center">
                                <input
                                  type="checkbox"
                                  checked={testValues[field.id]?.includes?.(option) || false}
                                  onChange={(e) => {
                                    const currentValues = testValues[field.id] || [];
                                    const newValues = e.target.checked 
                                      ? [...currentValues, option]
                                      : currentValues.filter((v: any) => v !== option);
                                    setTestValues({
                                      ...testValues,
                                      [field.id]: newValues
                                    });
                                  }}
                                  className="rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                                />
                                <label className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                                  {option}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                        {field.type === "text" && (
                          <input
                            type="text"
                            value={testValues[field.id] || ""}
                            onChange={(e) => setTestValues({
                              ...testValues,
                              [field.id]: e.target.value
                            })}
                            placeholder={field.placeholder || "Enter text..."}
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-3 py-2 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
                          />
                        )}
                        {field.type === "slider" && (
                          <div>
                            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
                              <span>{field.min || 0}</span>
                              <span className="font-medium">{testValues[field.id] || field.min || 0}</span>
                              <span>{field.max || 100}</span>
                            </div>
                            <input
                              type="range"
                              min={field.min || 0}
                              max={field.max || 100}
                              step={field.step || 1}
                              value={testValues[field.id] || field.min || 0}
                              onChange={(e) => setTestValues({
                                ...testValues,
                                [field.id]: parseFloat(e.target.value)
                              })}
                              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Action Button - Only for non-quiz and non-assessment magnets */}
                {generatedMagnet.type !== "quiz" && generatedMagnet.type !== "assessment" && (
                  <Button
                    onClick={generatedMagnet.type === "calculator" ? testMagnet : handleContinue}
                    disabled={isTesting || isSubmitting}
                    variant="outline"
                    className="w-full"
                  >
                    {isTesting || isSubmitting ? (
                      generatedMagnet.type === "calculator" ? "Calculating..." :
                      generatedMagnet.type === "checklist" ? "Processing..." :
                      generatedMagnet.type === "document" ? "Processing..." :
                      "Processing..."
                    ) : (
                      generatedMagnet.type === "calculator" ? "Test Calculation" :
                      generatedMagnet.type === "checklist" ? "Continue" :
                      generatedMagnet.type === "document" ? "Continue" :
                      "Continue"
                    )}
                  </Button>
                )}
                
                {/* Quiz Builder Button for Quiz Magnets */}
                {generatedMagnet.type === "quiz" && (
                  <Button
                    onClick={() => setShowQuizBuilder(true)}
                    variant="outline"
                    className="w-full"
                  >
                    🎯 Customize Quiz
                  </Button>
                )}
                
                {/* Assessment Builder Button for Assessment Magnets */}
                {generatedMagnet.type === "assessment" && (
                  <Button
                    onClick={() => setShowAssessmentBuilder(true)}
                    variant="outline"
                    className="w-full"
                  >
                    📊 Customize Assessment
                  </Button>
                )}
                
                {/* Multi-Step Form Builder Button for Multi-Step Form Magnets */}
                {generatedMagnet.type === "multistep-form" && (
                  <Button
                    onClick={() => setShowMultiStepFormBuilder(true)}
                    variant="outline"
                    className="w-full"
                  >
                    📝 Customize Multi-Step Form
                  </Button>
                )}

                {/* Calculator Builder Button for Calculator Magnets */}
                {generatedMagnet.type === "calculator" && (
                  <Button
                    onClick={() => setShowCalculatorBuilder(true)}
                    variant="outline"
                    className="w-full"
                  >
                    🧮 Customize Calculator
                  </Button>
                )}
                
                {/* Draft Information */}
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="text-center">
                    <div className="text-2xl mb-2">💾</div>
                    <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                      Save as Draft
                    </h4>
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      Your magnet will be saved as a draft in "My Magnets" where you can edit, customize, and publish it when ready.
                    </p>
                  </div>
                </div>
                
                {/* Save Button */}
                <Button
                  onClick={handleSave}
                  disabled={!generatedMagnet}
                  variant="primary"
                  className="w-full"
                >
                  {loading ? "Saving Draft..." : "Save as Draft"}
                </Button>
                
                {/* Test Result - Only for Calculators */}
                {testResult !== null && generatedMagnet.type === "calculator" && (
                  <div className="p-4 bg-brand-50 dark:bg-brand-900/20 rounded-lg border border-brand-200 dark:border-brand-800">
                    <div className="text-sm font-medium text-brand-700 dark:text-brand-300 mb-1">
                      Result:
                    </div>
                    <div className="text-2xl font-bold text-brand-900 dark:text-brand-100">
                      {testResult}
                      {generatedMagnet.logic?.[0]?.resultUnit && (
                        <span className="text-lg font-normal text-brand-700 dark:text-brand-300 ml-1">
                          {generatedMagnet.logic[0].resultUnit}
                        </span>
                      )}
                    </div>
                    {generatedMagnet.logic?.[0]?.resultDescription && (
                      <div className="text-sm text-brand-600 dark:text-brand-400 mt-2">
                        {generatedMagnet.logic[0].resultDescription}
                      </div>
                    )}
                  </div>
                )}

                {/* Lead Capture Info - For Checklists and Documents Only */}
                {(generatedMagnet.type === "checklist" || generatedMagnet.type === "document") && (
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="text-center">
                      <div className="text-2xl mb-2">📧</div>
                      <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                        Lead Capture Enabled
                      </h4>
                      <p className="text-xs text-blue-700 dark:text-blue-300">
                        {generatedMagnet.type === "document" 
                          ? "Click 'Continue' to capture leads and upload documents"
                          : "Click 'Continue' to capture leads and get personalized results"
                        }
                      </p>
                    </div>
                  </div>
                )}
                
                {/* Draft Information */}
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="text-center">
                    <div className="text-2xl mb-2">💾</div>
                    <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                      Save as Draft
                    </h4>
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      Your magnet will be saved as a draft in "My Magnets" where you can edit, customize, and publish it when ready.
                    </p>
                  </div>
                </div>
                
                {/* Save Button */}
                <Button
                  onClick={handleSave}
                  disabled={loading}
                  variant="primary"
                  className="w-full"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      💾 Save as Draft
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                <div className="text-4xl mb-4">
                  {(() => {
                    const icons: Record<string, string> = {
                      calculator: "🧮",
                      quiz: "❓", 
                      checklist: "✅",
                      assessment: "📊",
                      document: "📄",
                      "multistep-form": "📋"
                    };
                    return icons[selectedType] || "🧮";
                  })()}
                </div>
                <p>Generate a {selectedType} to see the live preview here</p>
              </div>
            )}
          </div>
        )}
      </div>
      </div>

      {/* Quiz Builder Modal */}
      {showQuizBuilder && generatedMagnet?.type === "quiz" && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                🎯 Quiz Builder - {generatedMagnet.title}
              </h2>
              <button
                onClick={() => setShowQuizBuilder(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            
            <QuizBuilder
              initialConfig={generatedMagnet.quizConfig}
              onSave={handleQuizConfigUpdate}
              onCancel={() => setShowQuizBuilder(false)}
            />
          </div>
        </div>
      )}

      {/* Assessment Builder Modal */}
      {showAssessmentBuilder && generatedMagnet?.type === "assessment" && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                📊 Assessment Builder - {generatedMagnet.title}
              </h2>
              <button
                onClick={() => setShowAssessmentBuilder(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            
            <AssessmentBuilder
              initialConfig={generatedMagnet.assessmentConfig}
              onSave={handleAssessmentConfigUpdate}
              onCancel={() => setShowAssessmentBuilder(false)}
            />
          </div>
        </div>
      )}

      {/* Multi-Step Form Builder Modal */}
      {showMultiStepFormBuilder && generatedMagnet?.type === "multistep-form" && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                📝 Multi-Step Form Builder - {generatedMagnet.title}
              </h2>
              <button
                onClick={() => setShowMultiStepFormBuilder(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            
            <MultiStepFormBuilder
              initialConfig={generatedMagnet.multiStepFormConfig}
              onSave={(config: any) => {
                if (generatedMagnet) {
                  setGeneratedMagnet({ ...generatedMagnet, multiStepFormConfig: config });
                }
              }}
              onCancel={() => setShowMultiStepFormBuilder(false)}
            />
          </div>
        </div>
      )}

      {/* Calculator Builder Modal */}
      {showCalculatorBuilder && generatedMagnet?.type === "calculator" && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                🧮 Calculator Builder - {generatedMagnet.title}
              </h2>
              <button
                onClick={() => setShowCalculatorBuilder(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            
            <CalculatorBuilder
              initialConfig={{
                fields: generatedMagnet.fields || [],
                logic: generatedMagnet.logic || [],
                resultLabel: "Result",
                resultUnit: "",
                styling: generatedMagnet.styling || {}
              }}
              onSave={(config: any) => {
                if (generatedMagnet) {
                  setGeneratedMagnet({ 
                    ...generatedMagnet, 
                    fields: config.fields, 
                    logic: config.logic, 
                    resultLabel: config.resultLabel,
                    resultUnit: config.resultUnit,
                    styling: config.styling 
                  });
                }
                setShowCalculatorBuilder(false);
              }}
              onCancel={() => setShowCalculatorBuilder(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// Main wrapper component with Suspense boundary
export default function CreateMagnetPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading create magnet page...</p>
        </div>
      </div>
    }>
      <CreateMagnetContent />
    </Suspense>
  );
} 