"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import axios from "axios";
import MagnetRenderer from "@/components/magnet/MagnetRenderer";
import Button from "@/components/ui/button/Button";
import { DownloadIcon } from "@/icons";
import PublishModal from "@/components/magnet/PublishModal";
import PublishResultsModal from "@/components/magnet/PublishResultsModal";
import GatingStrategy from "@/components/magnet/GatingStrategy";
import Notification from "@/components/ui/Notification";
import QuizBuilder from "@/components/magnet/QuizBuilder";
import AssessmentBuilder from "@/components/magnet/AssessmentBuilder";
import MultiStepFormBuilder from "@/components/magnet/MultiStepFormBuilder";
import CalculatorBuilder from "@/components/magnet/CalculatorBuilder";

interface MagnetConfig {
  id: string;
  title: string;
  description: string;
  type: "calculator" | "quiz" | "checklist" | "assessment" | "document" | "multistep-form";
  fields: any[];
  logic: any[];
  resultLabel?: string;
  resultUnit?: string;
  styling: any;
  documentData?: {
    title: string;
    summary: string;
    file: {
      name: string;
      size: number;
      type: string;
      data: string;
    };
  };
  // Quiz-specific configuration
  quizConfig?: {
    results: Array<{
      id: string;
      name: string;
      description: string;
      nextSteps: string;
      color?: string;
      order: number;
    }>;
    questions: Array<{
      id: string;
      question: string;
      order: number;
      options: Array<{
        id: string;
        text: string;
        scores: { [resultId: string]: number };
        order: number;
      }>;
    }>;
    showProgressBar: boolean;
    allowBackNavigation: boolean;
    resultDisplayStyle: 'simple' | 'detailed' | 'visual';
  };
  
  // Assessment-specific configuration
  assessmentConfig?: {
    questions: Array<{
      id: string;
      question: string;
      order: number;
      options: Array<{
        id: string;
        text: string;
        isCorrect: boolean;
        order: number;
      }>;
    }>;
    showProgressBar: boolean;
    allowBackNavigation: boolean;
    resultDisplayStyle: 'simple' | 'detailed' | 'performance';
    scoring: {
      passingScore: number;
      showCorrectAnswers: boolean;
      showScore: boolean;
      showPercentage: boolean;
    };
  };
  
  // Multi-step form configuration
  multiStepFormConfig?: {
    steps: Array<{
      id: string;
      order: number;
      title: string;
      description?: string;
      fields: Array<{
        id: string;
        type: "text" | "email" | "phone" | "name" | "select" | "radio" | "checkbox" | "textarea" | "number" | "url" | "date";
        label: string;
        placeholder?: string;
        required: boolean;
        description?: string;
        options?: string[];
        validation?: {
          minLength?: number;
          maxLength?: number;
          pattern?: string;
          min?: number;
          max?: number;
        };
      }>;
    }>;
    showProgressBar: boolean;
    allowBackNavigation: boolean;
    showStepNumbers: boolean;
    navigationStyle: "buttons" | "dots" | "progress";
    completionAction: {
      type: "message" | "redirect";
      message?: string;
      redirectUrl?: string;
      buttonText?: string;
    };
    styling: {
      primaryColor: string;
      backgroundColor: string;
      textColor: string;
      buttonTextColor: string;
      borderRadius: number;
      fontFamily: string;
      showLogo: boolean;
      theme: "light" | "dark" | "auto";
    };
  };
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
  const searchParams = useSearchParams();
  const { isLoaded, isSignedIn } = useUser();
  const [originalMagnet, setOriginalMagnet] = useState<MagnetConfig | null>(null);
  const [customizedMagnet, setCustomizedMagnet] = useState<MagnetConfig | null>(null);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [showCustomization, setShowCustomization] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showPublishResultsModal, setShowPublishResultsModal] = useState(false);
  const [showGatingSettings, setShowGatingSettings] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showQuizBuilder, setShowQuizBuilder] = useState(false);
  const [showAssessmentBuilder, setShowAssessmentBuilder] = useState(false);
  const [showMultiStepFormBuilder, setShowMultiStepFormBuilder] = useState(false);
  const [showCalculatorBuilder, setShowCalculatorBuilder] = useState(false);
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

  // Sample prompts for each magnet type
  const samplePrompts = {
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
    checklist: [
      "Create an SEO audit checklist with progress tracking and priority levels for website optimization",
      "Build a project launch checklist with timeline tracking and team assignment features",
      "Design a security audit checklist for small businesses with compliance requirements and risk assessment",
      "Make an employee onboarding checklist with task dependencies and completion tracking",
      "Create a content marketing checklist with editorial calendar integration and performance metrics"
    ],
    assessment: [
      "Create a team performance assessment with 360-degree feedback and improvement recommendations",
      "Build a customer experience assessment with journey mapping and pain point identification",
      "Design a market opportunity assessment with competitive analysis and growth potential evaluation",
      "Make a financial health assessment for small businesses with cash flow analysis and risk indicators",
      "Create a technology readiness assessment with infrastructure evaluation and migration planning"
    ],
    document: [
      "Create a document upload magnet for resume review and career advice",
      "Build a document upload magnet for business plan analysis and feedback",
      "Design a document upload magnet for marketing materials review and optimization",
      "Make a document upload magnet for legal document consultation and advice",
      "Create a document upload magnet for academic paper review and feedback"
    ],
    "multistep-form": [
      "Create a multi-step form for collecting detailed user information for a lead generation campaign.",
      "Design a form to gather user preferences and demographics for targeted marketing.",
      "Build a registration form for a new user onboarding process.",
      "Make a survey form to collect feedback on a product or service.",
      "Create a contact form for user inquiries and support."
    ]
  };

  // Sample lead forms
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
          type: "name" as const,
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
          type: "name" as const,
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

  // Handler functions for configuration updates
  const handleCalculatorConfigUpdate = (config: any) => {
    if (customizedMagnet) {
      setCustomizedMagnet({
        ...customizedMagnet,
        fields: config.fields,
        logic: config.logic,
        resultLabel: config.resultLabel,
        resultUnit: config.resultUnit,
        styling: config.styling
      });
    }
    setShowCalculatorBuilder(false);
    setNotification({
      type: "success",
      title: "Calculator Updated!",
      message: "Calculator configuration has been updated successfully!",
      isVisible: true
    });
  };

  const handleQuizConfigUpdate = (config: any) => {
    if (customizedMagnet) {
      setCustomizedMagnet({
        ...customizedMagnet,
        quizConfig: config
      });
    }
    setShowQuizBuilder(false);
    setNotification({
      type: "success",
      title: "Quiz Updated!",
      message: "Quiz configuration has been updated successfully!",
      isVisible: true
    });
  };

  const handleAssessmentConfigUpdate = (config: any) => {
    if (customizedMagnet) {
      setCustomizedMagnet({
        ...customizedMagnet,
        assessmentConfig: config
      });
    }
    setShowAssessmentBuilder(false);
    setNotification({
      type: "success",
      title: "Assessment Updated!",
      message: "Assessment configuration has been updated successfully!",
      isVisible: true
    });
  };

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

  // Auto-open Lead Gating tab when coming from Edit Lead Form
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'lead-gating') {
      setShowCustomization(false);
      setShowGatingSettings(true);
    }
  }, [searchParams]);



  const handleAIGeneration = async () => {
    if (!aiPrompt.trim() || !customizedMagnet) return;
    
    setAiGenerating(true);
    try {
      console.log("🔍 AI Generation - Original magnet:", customizedMagnet);
      console.log("🔍 AI Generation - Prompt:", aiPrompt);
      
      // For multi-step forms, use generate endpoint if no proper config exists
      if (customizedMagnet.type === "multistep-form" && 
          (!customizedMagnet.multiStepFormConfig || !customizedMagnet.multiStepFormConfig.steps)) {
        console.log("🔍 Multi-step form detected without config, using generate endpoint");
        
        const response = await axios.post("/api/ai/generate-magnet", {
          prompt: aiPrompt,
          type: "multistep-form"
        });
        
        console.log("🔍 AI Generation Response:", response.data);
        setCustomizedMagnet(response.data.magnet);
      } else {
        console.log("🔍 Using customize endpoint for existing magnet");
        
        const response = await axios.post("/api/ai/customize-magnet", {
          originalMagnet: customizedMagnet,
          prompt: aiPrompt,
          templateId: params.id
        });
        
        console.log("🔍 AI Customization Response:", response.data);
        setCustomizedMagnet(response.data.customizedMagnet);
      }
      
      setAiPrompt("");
    } catch (error) {
      console.error("Error generating with AI:", error);
    } finally {
      setAiGenerating(false);
    }
  };

  // Sample prompts for AI customization based on magnet type
  const getSamplePrompts = () => {
    const magnetType = customizedMagnet?.type || 'calculator';
    return samplePrompts[magnetType as keyof typeof samplePrompts] || samplePrompts.calculator;
  };

  const handleSubmit = async (data: Record<string, any>, result: any) => {
    console.log("🚀 handleSubmit FUNCTION CALLED!");
    console.log("🔍 handleSubmit called with data:", data);
    console.log("🔍 handleSubmit called with result:", result);
    console.log("🔍 handleSubmit - customizedMagnet:", customizedMagnet);
    console.log("🔍 handleSubmit - customizedMagnet.id:", customizedMagnet?.id);
    console.log("🔍 handleSubmit - params.id:", params.id);
    
    // Check if magnet is published (has a real database ID, not template ID)
    const isPublished = customizedMagnet?.id && 
                       customizedMagnet.id !== params.id && 
                       !customizedMagnet.id.startsWith('template-') &&
                       customizedMagnet.id.length > 20; // Real UUIDs are longer than template IDs
    
    console.log("🔍 handleSubmit - isPublished check:", isPublished);
    console.log("🔍 handleSubmit - Magnet ID length:", customizedMagnet?.id?.length);
    console.log("🔍 handleSubmit - Is template ID:", customizedMagnet?.id === params.id);
    console.log("🔍 handleSubmit - Starts with template:", customizedMagnet?.id?.startsWith('template-'));
    
    if (!isPublished) {
      console.log("❌ handleSubmit - Magnet not published, showing warning");
      setNotification({
        type: "warning",
        title: "Magnet Not Published",
        message: "Please publish your magnet first before using it. Click the 'Publish' button to save it to My Magnets.",
        isVisible: true
      });
      return;
    }
    
    // Check if this is a lead form submission by looking for lead form fields
    const isLeadFormSubmission = data.email || data.name || data.phone || 
                                Object.keys(data).some(key => ['email', 'name', 'phone'].includes(key));
    
    console.log("🔍 Is lead form submission:", isLeadFormSubmission);
    console.log("🔍 Data keys:", Object.keys(data));
    console.log("🔍 Data values:", data);
    
    if (!isLeadFormSubmission) {
      console.log("Calculator result - not saving as lead");
      return;
    }
    
    // Use the magnet ID (can be template ID or real magnet ID)
    const magnetId = customizedMagnet?.id || params.id;
    
    console.log("🔍 About to make API call to /api/leads");
    console.log("🔍 API call data:", {
      magnetId: magnetId,
      data: {
        inputs: data,
        formType: "lead_capture",
        magnetType: customizedMagnet?.type,
        magnetTitle: customizedMagnet?.title,
        timestamp: new Date().toISOString()
      }
    });
    
    try {
      console.log("Submitting lead with magnetId:", magnetId);
      console.log("customizedMagnet:", customizedMagnet);
      
      const response = await axios.post("/api/leads", {
        magnetId: magnetId,
        data: {
          inputs: data,
          formType: "lead_capture",
          magnetType: customizedMagnet?.type,
          magnetTitle: customizedMagnet?.title,
          timestamp: new Date().toISOString()
        }
      });
      
      console.log("Lead captured successfully:", response.data);
      console.log("API response status:", response.status);
      console.log("API response headers:", response.headers);
      
      // Show success notification
      setNotification({
        type: "success",
        title: "Lead Captured",
        message: "✅ Lead information saved successfully!",
        isVisible: true
      });
      
    } catch (error: any) {
      console.error("Error saving lead:", error);
      console.error("Error response:", error.response?.data);
      console.error("Error status:", error.response?.status);
      console.error("Error message:", error.message);
      console.error("Full error object:", error);
      
      // Show error notification
      setNotification({
        type: "error",
        title: "Lead Capture Failed",
        message: `❌ Failed to save lead information: ${error.response?.data?.error || error.message}`,
        isVisible: true
      });
    }
  };

    const handlePublish = async (publishingOption: string) => {
    console.log("Publishing magnet:", { publishingOption });
    
    if (!customizedMagnet) {
      setNotification({
        type: "error",
        title: "Cannot Publish",
        message: "No customized magnet found. Please customize the template first.",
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
    
    // Check if magnet has required content based on type
    console.log("🔍 Publishing validation - magnet type:", customizedMagnet.type);
    console.log("🔍 Publishing validation - customizedMagnet:", customizedMagnet);
    
    if (customizedMagnet.type === "document") {
      console.log("🔍 Document magnet validation - documentData:", customizedMagnet.documentData);
      console.log("🔍 Document magnet validation - file:", customizedMagnet.documentData?.file);
      
      // For document magnets, check if documentData exists
      if (!customizedMagnet.documentData || !customizedMagnet.documentData.file) {
        console.log("❌ Document magnet validation failed - missing documentData or file");
        setNotification({
          type: "warning",
          title: "Document Magnet Configuration Incomplete",
          message: "Please upload a document and set title/summary before publishing. Use the Document Editor panel to add content.",
          isVisible: true
        });
        return;
      }
      console.log("✅ Document magnet validation passed");
           } else if (customizedMagnet.type === "quiz") {
         console.log("🔍 Quiz magnet validation - quizConfig:", customizedMagnet.quizConfig);
         console.log("🔍 Quiz magnet validation - questions:", customizedMagnet.quizConfig?.questions);
         
         // For quiz magnets, check if quizConfig and questions exist
         if (!customizedMagnet.quizConfig || !customizedMagnet.quizConfig.questions || customizedMagnet.quizConfig.questions.length === 0) {
           console.log("❌ Quiz magnet validation failed - missing quizConfig or questions");
           setNotification({
             type: "warning",
             title: "Quiz Magnet Configuration Incomplete",
             message: "Please configure your quiz with questions and results before publishing. Use the Quiz Builder to add content.",
             isVisible: true
           });
           return;
         }
         console.log("✅ Quiz magnet validation passed");
       } else if (customizedMagnet.type === "assessment") {
         console.log("🔍 Assessment magnet validation - assessmentConfig:", customizedMagnet.assessmentConfig);
         console.log("🔍 Assessment magnet validation - questions:", customizedMagnet.assessmentConfig?.questions);
         
         // For assessment magnets, check if assessmentConfig and questions exist
         if (!customizedMagnet.assessmentConfig || !customizedMagnet.assessmentConfig.questions || customizedMagnet.assessmentConfig.questions.length === 0) {
           console.log("❌ Assessment magnet validation failed - missing assessmentConfig or questions");
           setNotification({
             type: "warning",
             title: "Assessment Magnet Configuration Incomplete",
             message: "Please configure your assessment with questions and correct answers before publishing. Use the Assessment Builder to add content.",
             isVisible: true
           });
           return;
         }
         console.log("✅ Assessment magnet validation passed");
    } else if (customizedMagnet.type === "multistep-form") {
      console.log("🔍 Multi-step form validation - multiStepFormConfig:", customizedMagnet.multiStepFormConfig);
      console.log("🔍 Multi-step form validation - steps:", customizedMagnet.multiStepFormConfig?.steps);
      
      // For multi-step form magnets, check if multiStepFormConfig and steps exist
      if (!customizedMagnet.multiStepFormConfig || !customizedMagnet.multiStepFormConfig.steps || customizedMagnet.multiStepFormConfig.steps.length === 0) {
        console.log("❌ Multi-step form validation failed - missing multiStepFormConfig or steps");
        setNotification({
          type: "warning",
          title: "Multi-Step Form Configuration Incomplete",
          message: "Please configure your multi-step form with steps and fields before publishing. Use the Multi-Step Form Builder to add content.",
          isVisible: true
        });
        return;
      }
      console.log("✅ Multi-step form validation passed");
    } else {
      console.log("🔍 Other magnet validation - fields:", customizedMagnet.fields);
      console.log("🔍 Other magnet validation - fields length:", customizedMagnet.fields?.length);
      
      // For other magnet types, check if fields exist
      if (!customizedMagnet.fields || customizedMagnet.fields.length === 0) {
        console.log("❌ Other magnet validation failed - missing fields");
        setNotification({
          type: "warning",
          title: "Magnet Configuration Incomplete",
          message: "Please add some fields to your magnet before publishing. Use the Customize panel to add content.",
          isVisible: true
        });
        return;
      }
      console.log("✅ Other magnet validation passed");
    }
    
    try {
      // First, save the magnet to user-magnets (this is when it gets saved to my-magnets)
      const completeMagnetConfig = {
        ...customizedMagnet,
        id: customizedMagnet.id || `magnet-${Date.now()}`,
        gatingStrategy: gatingStrategy,
        leadForms: sampleLeadForms
      };
      
      const requestData = {
        name: customizedMagnet.title || "Customized Magnet",
        description: customizedMagnet.description || "Customized version of the template",
        type: customizedMagnet.type,
        content: completeMagnetConfig,
        originalTemplateId: params.id
      };
      
      console.log("Saving magnet to user-magnets before publishing:", requestData);
      
      // Always use POST - the API will handle create vs update internally
      const saveResponse = await axios.post("/api/user-magnets", requestData);
      console.log("Magnet saved to user-magnets:", saveResponse.data);
      
      // Ensure we have a valid magnet ID before proceeding
      if (!saveResponse.data.magnetId) {
        throw new Error("Failed to get magnet ID from save response");
      }
      
      // Update the customizedMagnet with the real database ID
      const updatedMagnetConfig = { ...completeMagnetConfig, id: saveResponse.data.magnetId };
      setCustomizedMagnet(updatedMagnetConfig);
      console.log("Updated magnet ID to:", saveResponse.data.magnetId);
      
      // Now publish the magnet
      const response = await axios.post("/api/publish-magnet", {
        magnetId: saveResponse.data.magnetId || customizedMagnet.id,
        publishingOption
      });
      
      const { publishData: apiPublishData } = response.data;
      
      // Store publish data and show results modal
      setPublishData(apiPublishData);
      setShowPublishModal(false);
      setShowPublishResultsModal(true);
      
      setNotification({
        type: "success",
        title: "Magnet Published Successfully",
        message: "✅ Your magnet has been saved to My Magnets and published!",
        isVisible: true
      });
      
    } catch (error: any) {
      // Clean error handling without verbose console logging
      if (error.response) {
        // Check if it's a subscription limit error
        if (error.response.status === 403) {
          // Assume 403 is plan limit error (most common case)
          setNotification({
            type: "error",
            title: "Plan Limit Reached",
            message: "You've reached your plan limit. Please upgrade to create more magnets.",
            isVisible: true
          });
          
          // Show upgrade modal
          setShowUpgradeModal(true);
        } else {
          // Other error
          setNotification({
            type: "error",
            title: "Operation Failed",
            message: `Failed to ${error.config?.url?.includes('user-magnets') ? 'save' : 'publish'} magnet. Please try again.`,
            isVisible: true
          });
        }
      } else {
        // Network or other error
        setNotification({
          type: "error",
          title: "Operation Failed",
          message: "Failed to process magnet. Please check your connection and try again.",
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
      
      // Update the customizedMagnet with gating strategy (but don't save to database yet)
      const completeMagnetConfig = {
        ...customizedMagnet,
        gatingStrategy: gatingStrategy,
        leadForms: sampleLeadForms
      };
      
      console.log("Updated magnet config with gating strategy:", completeMagnetConfig);
      
      setCustomizedMagnet(completeMagnetConfig);
      
      setShowGatingSettings(false);
      setNotification({
        type: "success",
        title: "Lead Capture Settings Updated",
        message: "✅ Lead capture settings updated successfully! Your changes will be saved when you publish the magnet.",
        isVisible: true
      });
    } catch (error: any) {
      console.error("Error updating gating strategy:", error);
      setNotification({
        type: "error",
        title: "Update Failed",
        message: "❌ Failed to update lead capture settings. Please try again.",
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
                Customize this template and publish to save it to My Magnets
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
              {/* Lead Gating Button - Hidden for Multi-Step Forms */}
              {customizedMagnet?.type !== "multistep-form" && (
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
              )}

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
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Build
                  </h2>
                  
                  {/* AI Magnet Customizer - Hidden for Document Magnets */}
                  {customizedMagnet?.type !== "document" && (
                  <div className="bg-white dark:bg-gray-700 rounded-lg p-4 mb-6 border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-2xl">✨</span>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white" style={{ fontFamily: 'Geist Sans, sans-serif' }}>
                          AI Magnet Customizer
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          Describe what you want to change or improve
                        </p>
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Choose a customization prompt:
                      </label>
                      <select
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
                        style={{ fontFamily: 'Geist Sans, sans-serif' }}
                      >
                        <option value="">Select a prompt...</option>
                        {[
                          "Change the color scheme to a professional blue theme",
                          "Make all text fields larger and more prominent",
                          "Add more options to the dropdown menus",
                          "Make the form more mobile-friendly with better spacing",
                          "Add helpful tooltips and field descriptions",
                          "Change the font to Geist Sans for a modern look",
                          "Optimize the layout for better user flow"
                        ].map((prompt: string, index: number) => (
                          <option key={index} value={prompt}>
                            {prompt}
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    {/* Custom Prompt Input */}
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Or write your own custom prompt:
                      </label>
                      <textarea
                        placeholder="e.g., Change the color scheme to blue and green, make the fields larger, add more options to the dropdown, improve the calculation logic..."
                        className="w-full h-20 px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm resize-none"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        style={{ fontFamily: 'Geist Sans, sans-serif' }}
                      />
                    </div>
                    <Button
                      variant="primary"
                      onClick={handleAIGeneration}
                      disabled={aiGenerating}
                      className="w-full mt-3 flex items-center justify-center gap-2"
                    >
                      {aiGenerating ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Customizing...
                        </>
                      ) : (
                        <>
                          ✨
                          Apply Customizations
                        </>
                      )}
                    </Button>
                  </div>
                  )}

                  {/* Document Editor - Only for Document Magnets */}
                  {customizedMagnet?.type === "document" && (
                    <div className="bg-white dark:bg-gray-700 rounded-lg p-4 mb-6 border border-gray-200 dark:border-gray-600">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="text-2xl">📄</span>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">
                            Document Editor
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            Update your document file, title, and summary
                          </p>
                        </div>
                      </div>
                      
                      {/* Document Title */}
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Document Title
                        </label>
                        <input
                          type="text"
                          value={customizedMagnet?.title || ""}
                          onChange={(e) => {
                            if (!customizedMagnet) return;
                            setCustomizedMagnet({
                              ...customizedMagnet,
                              title: e.target.value
                            });
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
                          placeholder="Enter document title"
                        />
                      </div>

                      {/* Document Summary */}
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Document Summary
                        </label>
                        <textarea
                          value={customizedMagnet?.description || ""}
                          onChange={(e) => {
                            if (!customizedMagnet) return;
                            setCustomizedMagnet({
                              ...customizedMagnet,
                              description: e.target.value
                            });
                          }}
                          className="w-full h-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm resize-none"
                          placeholder="Enter document description"
                        />
                      </div>

                      {/* Document File Upload */}
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Document File
                        </label>
                        <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
                          <input
                            type="file"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file && customizedMagnet) {
                                // Check file size (50MB = 50 * 1024 * 1024 bytes)
                                const maxSize = 50 * 1024 * 1024; // 50MB
                                if (file.size > maxSize) {
                                  alert(`File size too large. Maximum allowed size is 50MB. Current file size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
                                  return;
                                }
                                
                                const reader = new FileReader();
                                reader.onload = () => {
                                  const base64Data = reader.result as string;
                                  setCustomizedMagnet({
                                    ...customizedMagnet,
                                    documentData: {
                                      title: customizedMagnet.title || file.name,
                                      summary: customizedMagnet.description || "",
                                      file: {
                                        name: file.name,
                                        size: file.size,
                                        type: file.type,
                                        data: base64Data
                                      }
                                    }
                                  } as MagnetConfig);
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
                              {customizedMagnet?.documentData?.file?.name 
                                ? `Current: ${customizedMagnet.documentData.file.name}`
                                : "Click to upload new document"
                              }
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                              PDF, DOC, DOCX, TXT, RTF (Max 50MB)
                            </p>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Customization Buttons Section */}
                  {customizedMagnet?.type !== "document" && (
                    <div className="mb-6">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                        <span className="text-blue-500">⚙️</span>
                        ADVANCED CUSTOMIZATION
                      </h3>
                      
                      {/* Quiz Builder Button - Only for Quiz Magnets */}
                      {customizedMagnet?.type === "quiz" && (
                        <div className="mb-3">
                          <Button
                            onClick={() => setShowQuizBuilder(true)}
                            variant="outline"
                            className="w-full"
                          >
                            🎯 Customize Quiz
                          </Button>
                        </div>
                      )}
                      
                      {/* Assessment Builder Button - Only for Assessment Magnets */}
                      {customizedMagnet?.type === "assessment" && (
                        <div className="mb-3">
                          <Button
                            onClick={() => setShowAssessmentBuilder(true)}
                            variant="outline"
                            className="w-full"
                          >
                            📊 Customize Assessment
                          </Button>
                        </div>
                      )}
                      
                      {/* Multi-Step Form Builder Button - Only for Multi-Step Form Magnets */}
                      {customizedMagnet?.type === "multistep-form" && (
                        <div className="mb-3">
                          <Button
                            onClick={() => setShowMultiStepFormBuilder(true)}
                            variant="outline"
                            className="w-full"
                          >
                            📝 Customize Multi-Step Form
                          </Button>
                        </div>
                      )}

                      {/* Calculator Builder Button - Only for Calculator Magnets */}
                      {customizedMagnet?.type === "calculator" && (
                        <div className="mb-3">
                          <Button
                            onClick={() => setShowCalculatorBuilder(true)}
                            variant="outline"
                            className="w-full"
                          >
                            🧮 Customize Calculator
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Color Selection Section */}
                  <div className="mb-6">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                      <span className="text-green-500">🎨</span>
                      COLOR THEME
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { name: "Blue Theme", primary: "#3B82F6", secondary: "#6B7280", bg: "#FFFFFF", text: "#1F2937" },
                        { name: "Green Theme", primary: "#10B981", secondary: "#6B7280", bg: "#FFFFFF", text: "#1F2937" },
                        { name: "Purple Theme", primary: "#8B5CF6", secondary: "#6B7280", bg: "#FFFFFF", text: "#1F2937" },
                        { name: "Red Theme", primary: "#EF4444", secondary: "#6B7280", bg: "#FFFFFF", text: "#1F2937" },
                        { name: "Orange Theme", primary: "#F59E0B", secondary: "#6B7280", bg: "#FFFFFF", text: "#1F2937" },
                        { name: "Teal Theme", primary: "#14B8A6", secondary: "#6B7280", bg: "#FFFFFF", text: "#1F2937" },
                        { name: "Dark Blue", primary: "#1E40AF", secondary: "#374151", bg: "#1F2937", text: "#F9FAFB" },
                        { name: "Dark Purple", primary: "#7C3AED", secondary: "#374151", bg: "#1F2937", text: "#F9FAFB" }
                      ].map((theme, index) => (
                        <div key={index} className="flex items-center">
                          <input
                            type="radio"
                            name="colorTheme"
                            id={`theme-${index}`}
                            checked={customizedMagnet?.styling?.primaryColor === theme.primary}
                            onChange={() => {
                              if (!customizedMagnet) return;
                              setCustomizedMagnet({
                                ...customizedMagnet,
                                styling: {
                                  ...customizedMagnet.styling,
                                  primaryColor: theme.primary,
                                  secondaryColor: theme.secondary,
                                  backgroundColor: theme.bg,
                                  resultBackgroundColor: theme.primary,
                                  textColor: theme.text
                                }
                              });
                            }}
                            className="mr-3"
                          />
                          <label htmlFor={`theme-${index}`} className="flex items-center gap-2 cursor-pointer">
                            <div 
                              className="w-4 h-4 rounded-full border-2 border-gray-300"
                              style={{ backgroundColor: theme.primary }}
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">{theme.name}</span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Info Message */}
                  <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg">
                    <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                      <span>💡</span>
                      <span className="text-sm">
                        Your changes are automatically saved when you publish the magnet. No need to save manually!
                      </span>
                    </div>
                  </div>

                </div>
              </div>

              {/* Right Side - Style Customization and Preview - 66.66% */}
              <div className="lg:col-span-2">
                <div className="grid grid-cols-1 gap-6">
                  {/* Formula Display Section - Only for Calculator Magnets */}
                  {customizedMagnet?.type === "calculator" && (
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                        Calculator Formula
                      </h2>
                      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                          Current calculation logic:
                        </div>
                        <div className="font-mono text-xs bg-white dark:bg-gray-900 p-4 rounded border border-gray-200 dark:border-gray-600 overflow-x-auto">
                          {customizedMagnet?.logic?.map((rule: any, index: number) => (
                            <div key={index} className="mb-3 last:mb-0">
                              <div className="text-blue-600 dark:text-blue-400 font-semibold">
                                IF: {rule.condition}
                              </div>
                              <div className="text-green-600 dark:text-green-400 ml-4 font-medium">
                                THEN: {rule.action} = {rule.value}
                              </div>
                              {rule.resultUnit && (
                                <div className="text-purple-600 dark:text-purple-400 ml-4 text-xs opacity-80">
                                  Unit: {rule.resultUnit}
                                </div>
                              )}
                            </div>
                          )) || (
                            <div className="text-gray-500 dark:text-gray-400 italic">
                              No calculation logic defined
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Magnet Preview */}
                  <div>
                    <div className="space-y-6">
                      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                        Live Preview
                      </h2>
                      <div className="rounded-lg p-4 border border-gray-200 dark:border-gray-600">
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
                    magnetType={customizedMagnet?.type === "multistep-form" ? "calculator" : customizedMagnet?.type}
                  />
                  
                  <div className="flex gap-2 mt-6">
                    <Button
                      variant="primary"
                      onClick={handleSaveGatingStrategy}
                      className="flex-1 flex items-center justify-center gap-2"
                    >
                      ✅
                      Update Settings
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
                  <div className="rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                    {(() => {
                      const magnetToRender = {
                        ...customizedMagnet,
                        gatingStrategy: gatingStrategy,
                        leadForms: sampleLeadForms
                      };
                      console.log("🔍 MagnetRenderer Debug - Magnet to render:", magnetToRender);
                      console.log("🔍 MagnetRenderer Debug - Magnet type:", magnetToRender.type);
                      console.log("🔍 MagnetRenderer Debug - Has quizConfig:", !!magnetToRender.quizConfig);
                      console.log("🔍 MagnetRenderer Debug - QuizConfig:", magnetToRender.quizConfig);
                      
                      return (
                        <MagnetRenderer 
                          magnet={magnetToRender} 
                          onSubmit={handleSubmit} 
                        />
                      );
                    })()}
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
            {(() => {
              const magnetToRender = {
                ...customizedMagnet,
                gatingStrategy: gatingStrategy,
                leadForms: sampleLeadForms
              };
              console.log("🔍 Main Preview Debug - Magnet to render:", magnetToRender);
              console.log("🔍 Main Preview Debug - Magnet type:", magnetToRender.type);
              console.log("🔍 Main Preview Debug - Has quizConfig:", !!magnetToRender.quizConfig);
              console.log("🔍 Main Preview Debug - QuizConfig:", magnetToRender.quizConfig);
              
              return (
                <MagnetRenderer 
                  magnet={magnetToRender} 
                  onSubmit={handleSubmit} 
                />
              );
            })()}
          </div>
        </div>
      )}

      {/* Lead Capture Status Display - When no panels are open - Hidden for Multi-Step Forms */}
      {!showCustomization && !showGatingSettings && customizedMagnet?.type !== "multistep-form" && (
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
        magnet={customizedMagnet as any}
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
      
      {/* Quiz Builder Modal */}
      {showQuizBuilder && customizedMagnet?.type === "quiz" && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                🎯 Quiz Builder - {customizedMagnet.title}
              </h2>
              <button
                onClick={() => setShowQuizBuilder(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            
            <QuizBuilder
              initialConfig={customizedMagnet.quizConfig}
              onSave={handleQuizConfigUpdate}
              onCancel={() => setShowQuizBuilder(false)}
            />
          </div>
        </div>
      )}

      {/* Assessment Builder Modal */}
      {showAssessmentBuilder && customizedMagnet?.type === "assessment" && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                📊 Assessment Builder - {customizedMagnet.title}
              </h2>
              <button
                onClick={() => setShowAssessmentBuilder(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            
            <AssessmentBuilder
              initialConfig={customizedMagnet.assessmentConfig}
              onSave={handleAssessmentConfigUpdate}
              onCancel={() => setShowAssessmentBuilder(false)}
            />
          </div>
        </div>
      )}
      
      {/* Multi-Step Form Builder Modal */}
      {showMultiStepFormBuilder && customizedMagnet?.type === "multistep-form" && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                📝 Multi-Step Form Builder - {customizedMagnet.title}
              </h2>
              <button
                onClick={() => setShowMultiStepFormBuilder(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            
            <MultiStepFormBuilder
              initialConfig={customizedMagnet.multiStepFormConfig}
              onSave={(config) => {
                if (customizedMagnet) {
                  setCustomizedMagnet({ ...customizedMagnet, multiStepFormConfig: config });
                }
                setShowMultiStepFormBuilder(false);
              }}
              onCancel={() => setShowMultiStepFormBuilder(false)}
            />
          </div>
        </div>
      )}

      {/* Calculator Builder Modal */}
      {showCalculatorBuilder && customizedMagnet?.type === "calculator" && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                🧮 Calculator Builder - {customizedMagnet.title}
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
                fields: customizedMagnet.fields || [],
                logic: customizedMagnet.logic || [],
                resultLabel: customizedMagnet.resultLabel || "Result",
                resultUnit: customizedMagnet.resultUnit || "",
                styling: customizedMagnet.styling || {}
              }}
              onSave={handleCalculatorConfigUpdate}
              onCancel={() => setShowCalculatorBuilder(false)}
            />
          </div>
        </div>
      )}

      {/* Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 max-w-md w-full mx-4">
            <div className="text-center">
              <div className="text-6xl mb-4">🚀</div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                Plan Limit Reached
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                You've reached your current plan limit. Upgrade to unlock more magnets and features!
              </p>
              
              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Current Plan:</span>
                  <span className="font-medium text-gray-900 dark:text-white">Free Plan</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Magnets Limit:</span>
                  <span className="font-medium text-gray-900 dark:text-white">1 magnet</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Leads Limit:</span>
                  <span className="font-medium text-gray-900 dark:text-white">20/month</span>
                </div>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowUpgradeModal(false);
                    window.location.href = "/pricing";
                  }}
                  className="flex-1 bg-brand-500 hover:bg-brand-600 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Upgrade Now
                </button>
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-900 dark:text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Maybe Later
                </button>
              </div>
            </div>
          </div>
        </div>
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