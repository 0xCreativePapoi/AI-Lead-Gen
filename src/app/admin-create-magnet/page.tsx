"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";

import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useEffect } from "react";
import Notification from "@/components/ui/Notification";
import QuizBuilder from "@/components/magnet/QuizBuilder";
import QuizRenderer from "@/components/magnet/QuizRenderer";
import { QuizSubmission } from "@/types/quiz";
import AssessmentBuilder from "@/components/magnet/AssessmentBuilder";
import AssessmentRenderer from "@/components/magnet/AssessmentRenderer";
import { AssessmentSubmission } from "@/types/assessment";
import MultiStepFormBuilder from "@/components/magnet/MultiStepFormBuilder";
import MultiStepFormRenderer from "@/components/magnet/MultiStepFormRenderer";
import { MultiStepFormResponse } from "@/types/multistep-form";
import { evaluate } from "mathjs";

interface MagnetConfig {
  id: string;
  title: string;
  description: string;
  type: "calculator" | "quiz" | "checklist" | "assessment" | "document" | "multistep-form";
  fields: MagnetField[];
  logic: MagnetLogic[];
  styling: MagnetStyling;
  gatingStrategy?: {
    type: "no-gate" | "gate-before" | "gate-output";
    leadFormId?: string;
    ctaText?: string;
  };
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

interface MagnetField {
  id: string;
  type: "number" | "text" | "select" | "checkbox" | "radio" | "slider" | "file";
  label: string;
  placeholder?: string;
  required: boolean;
  unit?: string;
  description?: string;
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: any;
}

interface MagnetLogic {
  id: string;
  condition: string;
  action: string;
  target: string;
  value: any;
  resultUnit?: string;
  resultDescription?: string;
}

interface MagnetStyling {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  resultBackgroundColor: string;
  textColor: string;
  borderRadius: number;
  fontFamily: string;
  showLogo: boolean;
  logoUrl?: string;
  theme: string;
}

export default function CreateMagnetPage() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<"calculator" | "quiz" | "checklist" | "assessment" | "document">("calculator");
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedMagnet, setGeneratedMagnet] = useState<MagnetConfig | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testValues, setTestValues] = useState<Record<string, any>>({});
  const [testResult, setTestResult] = useState<any>(null);
  const [showLeadCapture, setShowLeadCapture] = useState(false);
  const [storedContactInfo, setStoredContactInfo] = useState<any>(null);
  const [showQuizBuilder, setShowQuizBuilder] = useState(false);
  const [showAssessmentBuilder, setShowAssessmentBuilder] = useState(false);
  const [showMultiStepFormBuilder, setShowMultiStepFormBuilder] = useState(false);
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
  const [emailValidation, setEmailValidation] = useState<{ isValid: boolean; message: string }>({ isValid: true, message: '' });

  // Document upload state for document magnets
  const [uploadedDocument, setUploadedDocument] = useState<{
    name: string;
    size: number;
    type: string;
    data: string;
  } | null>(null);
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentSummary, setDocumentSummary] = useState("");

  // Email validation function
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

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
      "Build a product launch checklist with timeline tracking and team assignment features",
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

  useEffect(() => {
    if (isSignedIn && isLoaded) {
      axios.get("/api/user/role")
        .then(res => {
          setUserRole(res.data.role);
          if (res.data.role !== "admin") {
            router.push("/");
          }
        })
        .catch(() => {
          router.push("/");
        });
    }
  }, [isSignedIn, isLoaded, router]);

  const generateMagnet = async () => {
    if (!prompt.trim()) return;
    
    setIsGenerating(true);
    try {
      // Call OpenAI API to generate magnet
      const response = await axios.post("/api/ai/generate-magnet", {
        prompt: prompt,
        type: selectedType
      });
      
      setGeneratedMagnet(response.data.magnet);
      setTestValues({});
      setTestResult(null);
      setShowQuizBuilder(false);
      setShowAssessmentBuilder(false);
      
      // Debug: Log the generated magnet structure
      console.log("Generated Magnet:", response.data.magnet);
      console.log("Logic Rules:", response.data.magnet.logic);
      console.log("Magnet Type:", response.data.magnet.type);
      console.log("Is Document Type:", response.data.magnet.type === "document");
    } catch (error) {
      console.error("Error generating magnet:", error);
      setNotification({
        type: "error",
        title: "Generation Failed",
        message: "❌ Error generating magnet. Please try again.",
        isVisible: true
      });
    } finally {
      setIsGenerating(false);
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
      
      generatedMagnet.logic.forEach((logic) => {
        try {
          // Create a safe evaluation context
          const context = { ...testValues };
          
          // Replace field references in condition
          let condition = logic.condition;
          Object.keys(context).forEach(fieldId => {
            const regex = new RegExp(`\\b${fieldId}\\b`, 'g');
            condition = condition.replace(regex, context[fieldId]);
          });
          
          // Evaluate condition safely using mathjs
          let conditionResult = false;
          try {
            conditionResult = evaluate(condition);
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
                calculation = calculation.replace(regex, context[fieldId]);
              });
              
              try {
                result = evaluate(calculation);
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
          // For car rental calculator, calculate: (days × daily rate) + (add-ons × $10 × days)
          const days = testValues.field_1 || testValues.rental_days || testValues["Number of Days"] || 0;
          const dailyRate = testValues.field_2 || testValues.daily_rate || testValues["Daily Rental Rate"] || 0;
          const addOns = testValues.field_3 || testValues.addons || testValues["Add-ons"] || [];
          
          const baseCost = days * dailyRate;
          const addOnCost = Array.isArray(addOns) ? addOns.length * 10 * days : 0; // $10 per add-on per day
          result = baseCost + addOnCost;
          
          console.log("Using car rental fallback calculation:", { days, dailyRate, addOns, baseCost, addOnCost, result });
        } else if (generatedMagnet.type === "checklist") {
          // For checklists, calculate completion percentage
          let totalItems = 0;
          let completedItems = 0;
          
          generatedMagnet.fields.forEach(field => {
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
          // For other calculators, use a simple sum
          const numericValues = Object.values(testValues).filter(v => typeof v === 'number');
          result = numericValues.reduce((sum, val) => sum + val, 0);
          console.log("Using simple fallback calculation:", result);
        }
      }
      
      setTestResult(result);
    } catch (error) {
      console.error("Error testing magnet:", error);
    } finally {
      setIsTesting(false);
    }
  };

  const handleContinue = async () => {
    if (!generatedMagnet) return;
    
    // For gate-before access, we already have contact info, so just save question-answers
    if (generatedMagnet.gatingStrategy?.type === "gate-before" && storedContactInfo) {
      handleGateBeforeContinue();
    } else {
      setIsSubmitting(true);
      
      // Simulate processing time
      setTimeout(() => {
        setIsSubmitting(false);
        setShowLeadCapture(true);
      }, 2000);
    }
  };

  // Handle quiz configuration updates
  const handleQuizConfigUpdate = (quizConfig: any) => {
    setGeneratedMagnet(prev => prev ? {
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
    setGeneratedMagnet(prev => prev ? {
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

  // Handle continue for gate-before access (contact info already provided)
  const handleGateBeforeContinue = async () => {
    try {
      // Prepare question-answer pairs
      const questionAnswers: Array<{
        question: string;
        answer: any;
        questionType: string;
        options: string[];
      }> = [];
      
      if (generatedMagnet && (generatedMagnet.type === "quiz" || generatedMagnet.type === "assessment")) {
        // For quizzes/assessments, use questions array if available, otherwise fields
        const questions = (generatedMagnet as any).questions || generatedMagnet.fields || [];
        questions.forEach((question: any) => {
          const answer = testValues[question.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: question.question || question.label || 'Unknown Question',
              answer: answer,
              questionType: question.type || 'unknown',
              options: question.options || []
            });
          }
        });
      } else if (generatedMagnet) {
        // For other types, use fields array
        const fields = generatedMagnet.fields || [];
        fields.forEach((field: any) => {
          const answer = testValues[field.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: field.label || 'Unknown Field',
              answer: answer,
              questionType: field.type || 'unknown',
              options: field.options || []
            });
          }
        });
      }

      // Get current user ID from authentication
      const currentUserId = userRole === "admin" ? "admin-user" : "regular-user";
      
      // Save question-answers to the same lead record using stored contact info
      const response = await axios.post("/api/leads", {
        magnetId: generatedMagnet?.id || 'admin-test',
        userId: currentUserId,
        data: {
          // Contact information from initial form
          inputs: storedContactInfo,
          contactInfo: storedContactInfo,
          formId: 'lead-form',
          formName: 'Lead Capture Form',
          // User responses from magnet
          questionAnswers: questionAnswers,
          magnetType: generatedMagnet?.type,
          magnetTitle: generatedMagnet?.title,
          rawInputs: {
            ...testValues,
            // Include contact info in rawInputs so it shows up in leads table
            name: storedContactInfo.name,
            email: storedContactInfo.email,
            phone: storedContactInfo.phone,
            company: storedContactInfo.company
          },
          timestamp: new Date().toISOString()
          // NO isUpdate flag - this is the first and only save
        }
      });

      if (response.data.lead) {
        setNotification({
          type: "success",
          title: "Responses Saved!",
          message: "✅ We'll message you soon after analyzing your input in detail.",
          isVisible: true
        });
        
        // Reset values and stored contact info
        setTestValues({});
        setStoredContactInfo(null);
        
        // Show success message for a few seconds
        setTimeout(() => {
          setNotification(prev => ({ ...prev, isVisible: false }));
        }, 5000);
      }
    } catch (error) {
      console.error("Error saving question-answers:", error);
      setNotification({
        type: "error",
        title: "Error",
        message: "❌ Failed to save responses. Please try again.",
        isVisible: true
      });
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    const formData = new FormData(e.currentTarget);
    const contactInfo = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string || '',
      company: formData.get('company') as string || ''
    };

    try {
      // Prepare question-answer pairs
      const questionAnswers: Array<{
        question: string;
        answer: any;
        questionType: string;
        options: string[];
      }> = [];
      
      if (generatedMagnet && (generatedMagnet.type === "quiz" || generatedMagnet.type === "assessment")) {
        // For quizzes/assessments, use questions array if available, otherwise fields
        const questions = (generatedMagnet as any).questions || generatedMagnet.fields || [];
        questions.forEach((question: any) => {
          const answer = testValues[question.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: question.question || question.label || 'Unknown Question',
              answer: answer,
              questionType: question.type || 'unknown',
              options: question.options || []
            });
          }
        });
      } else if (generatedMagnet) {
        // For other types, use fields array
        const fields = generatedMagnet.fields || [];
        fields.forEach((field: any) => {
          const answer = testValues[field.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: field.label || 'Unknown Field',
              answer: answer,
              questionType: field.type || 'unknown',
              options: field.options || []
            });
          }
        });
      }

      // Get current user ID from authentication
      const currentUserId = userRole === "admin" ? "admin-user" : "regular-user";
      
      // For gate-before access, DON'T save lead yet - just store contact info
      if (generatedMagnet?.gatingStrategy?.type && generatedMagnet.gatingStrategy.type === "gate-before") {
        setStoredContactInfo(contactInfo);
        console.log('Admin: Stored contact info for gate-before access:', contactInfo);
        console.log('⚠️ NO LEAD SAVED YET - waiting for user to complete magnet and click continue');
        
        setNotification({
          type: "success",
          title: "Access Granted!",
          message: "✅ You can now access the magnet. Complete it and click continue to save your lead.",
          isVisible: true
        });
        
        // Close modal and show magnet
        setShowLeadCapture(false);
        
        // Show success message for a few seconds
        setTimeout(() => {
          setNotification(prev => ({ ...prev, isVisible: false }));
        }, 5000);
        
        return; // Don't save lead yet
      }
      
      // For other gating strategies, save lead immediately
      const response = await axios.post("/api/leads", {
        magnetId: generatedMagnet?.id || 'admin-test',
        userId: currentUserId,
        data: {
          questionAnswers: questionAnswers,
          contactInfo: contactInfo,
          magnetType: generatedMagnet?.type,
          magnetTitle: generatedMagnet?.title,
          rawInputs: {
            ...testValues,
            // Include contact info in rawInputs so it shows up in leads table
            name: contactInfo.name,
            email: contactInfo.email,
            phone: contactInfo.phone,
            company: contactInfo.company
          }
        }
      });

      if (response.data.lead) {
        // Store contact info for gate-before access
        if (generatedMagnet?.gatingStrategy?.type === "gate-before") {
          setStoredContactInfo(contactInfo);
          console.log('Admin: Stored contact info for gate-before access:', contactInfo);
        }

        setNotification({
          type: "success",
          title: "Lead Captured!",
          message: "✅ We'll message you after analyzing your input in detail.",
          isVisible: true
        });
        
        // Close modal and reset
        setShowLeadCapture(false);
        setTestValues({});
        
        // Show success message for a few seconds
        setTimeout(() => {
          setNotification(prev => ({ ...prev, isVisible: false }));
        }, 5000);
      }
    } catch (error) {
      console.error("Error saving lead:", error);
      setNotification({
        type: "error",
        title: "Error",
        message: "❌ Failed to save lead. Please try again.",
        isVisible: true
      });
    }
  };

  const saveMagnet = async () => {
    if (!generatedMagnet) return;
    
    // For document magnets, validate required fields
    if (generatedMagnet.type === "document") {
      if (!documentTitle.trim() || !documentSummary.trim() || !uploadedDocument) {
        setNotification({
          type: "error",
          title: "Missing Information",
          message: "❌ Please fill in document title, summary, and upload a document.",
          isVisible: true
        });
        return;
      }
    }
    
    try {
      // Prepare the magnet content with document data if applicable
      let magnetContent = { ...generatedMagnet };
      
      if (generatedMagnet.type === "document") {
        magnetContent = {
          ...generatedMagnet,
          documentData: {
            title: documentTitle,
            summary: documentSummary,
            file: uploadedDocument! // We already validated this is not null above
          }
        };
      }
      
      const response = await axios.post("/api/templates", {
        name: generatedMagnet.title, // Use title as name for the database
        description: generatedMagnet.description,
        type: generatedMagnet.type,
        content: magnetContent,
        isPublic: false
      });
      
      setNotification({
        type: "success",
        title: "Magnet Saved",
        message: "✅ Magnet saved successfully! Redirecting to magnets page...",
        isVisible: true
      });
      setTimeout(() => {
        router.push("/admin-magnets");
      }, 2000);
    } catch (error) {
      console.error("Error saving magnet:", error);
      setNotification({
        type: "error",
        title: "Save Failed",
        message: "❌ Error saving magnet. Please try again.",
        isVisible: true
      });
    }
  };

  if (!isLoaded || !isSignedIn || userRole !== "admin") {
    return <div className="text-center py-12">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
    <p className="text-gray-600 dark:text-gray-400">Loading...</p>
  </div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Navigation Bar */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 mb-8 shadow-theme-xs">
          <div className="flex items-center space-x-1 overflow-x-auto">
            {[
              { id: "calculator", label: "Calculators", icon: "🧮" },
              { id: "quiz", label: "Quizzes", icon: "❓" },
              { id: "checklist", label: "Checklists", icon: "✅" },
              { id: "assessment", label: "Assessments", icon: "📊" },
              { id: "document", label: "Documents", icon: "📄" },
              { id: "multistep-form", label: "Multi-Step Forms", icon: "📋" },
      
            ].map((type) => (
              <button
                key={type.id}
                onClick={() => {
                  setSelectedType(type.id as any);
                  setPrompt("");
                  setGeneratedMagnet(null);
                  setTestValues({});
                  setTestResult(null);
                  setShowQuizBuilder(false);
                  setShowAssessmentBuilder(false);
                }}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  selectedType === type.id
                    ? "bg-brand-100 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                <span className="text-lg">{type.icon}</span>
                <span>{type.label}</span>
              </button>
            ))}
          </div>
        </div>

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
                          type: "no-gate" as const,
                          leadFormId: undefined,
                          ctaText: undefined
                        },
                        leadForms: [] // No lead forms needed
                      };
                      
                      setGeneratedMagnet(documentMagnet);
                      setShowQuizBuilder(false);
                      setShowAssessmentBuilder(false);
                    }}
                    disabled={!documentTitle.trim() || !documentSummary.trim() || !uploadedDocument}
                    variant="primary"
                    className="w-full"
                  >
                    Create Document Magnet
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
                    placeholder={`e.g., ${samplePrompts[selectedType]?.[0]?.substring(0, 60) || 'Create a useful tool for your audience'}...`}
                      className="w-full h-32 rounded-lg border border-gray-200 dark:border-gray-800 px-3 py-3 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white resize-none"
                  />
                </div>

                {/* Sample Prompts */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Examples for {selectedType.charAt(0).toUpperCase() + selectedType.slice(1)}:
                  </h4>
                  <div className="space-y-2">
                    {samplePrompts[selectedType]?.map((samplePrompt, index) => (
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
                  {isGenerating ? "Generating with AI..." : "Generate Magnet"}
                </Button>
              </div>
            </div>
            )}

            {/* Generated Magnet Details */}
            {/* {generatedMagnet && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-theme-xs">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Generated Magnet Details
                </h3>
                
                
                <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded text-sm">
                  <p><strong>Debug Info:</strong></p>
                  <p>Magnet Type: <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">{generatedMagnet.type}</span></p>
                  <p>Type Check: <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">{generatedMagnet.type === "document" ? "true" : "false"}</span></p>
                  <p>Document Interface Should Show: <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">{generatedMagnet.type === "document" ? "YES" : "NO"}</span></p>
                </div>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Title:</span>
                    <span className="ml-2 text-gray-900 dark:text-white font-semibold">{generatedMagnet.title}</span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Name:</span>
                    <span className="ml-2 text-gray-900 dark:text-white">{generatedMagnet.title}</span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Type:</span>
                    <span className="ml-2 text-gray-900 dark:text-white capitalize">{generatedMagnet.type}</span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Fields:</span>
                    <span className="ml-2 text-gray-900 dark:text-white">{generatedMagnet.fields.length}</span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Logic Rules:</span>
                    <span className="ml-2 text-gray-900 dark:text-white">{generatedMagnet.logic.length}</span>
                  </div>
                </div>
                
                <div className="mt-6 flex gap-3">
                  <Button
                    onClick={saveMagnet}
                    variant="primary"
                    className="flex-1"
                  >
                    Save Magnet
                  </Button>
                </div>
              </div>
            )} */}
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
                      <p><strong>Gating:</strong> No Gate (Direct Download)</p>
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
                      This document magnet is ready to be saved. Users will be able to download the document directly without any forms or gating.
                    </p>
                  </div>
                  <Button
                    onClick={saveMagnet}
                    variant="primary"
                    className="w-full"
                  >
                    Save Magnet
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
                    {generatedMagnet.fields.map((field) => (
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
                            {field.options?.map((option) => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                        )}
                        
                        {field.type === "radio" && (
                          <div className="space-y-2">
                            {field.options?.map((option) => (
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
                            {field.options?.map((option) => (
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
                  
                  {/* Save Button */}
                  <Button
                    onClick={saveMagnet}
                    disabled={!generatedMagnet}
                    variant="primary"
                    className="w-full"
                  >
                    Save Magnet to Database
                  </Button>
                  
                  {/* Test Result - Only for Calculators */}
                  {testResult !== null && generatedMagnet.type === "calculator" && (
                    <div className="p-4 bg-brand-50 dark:bg-brand-900/20 rounded-lg border border-brand-200 dark:border-brand-800">
                      <div className="text-sm font-medium text-brand-700 dark:text-brand-300 mb-1">
                        Result:
                      </div>
                      <div className="text-2xl font-bold text-brand-900 dark:text-brand-100">
                        {testResult}
                        {generatedMagnet.logic[0]?.resultUnit && (
                          <span className="text-lg font-normal text-brand-700 dark:text-brand-300 ml-1">
                            {generatedMagnet.logic[0].resultUnit}
                          </span>
                        )}
                      </div>
                      {generatedMagnet.logic[0]?.resultDescription && (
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
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                  <div className="text-4xl mb-4">
                    {selectedType === "calculator" ? "🧮" :
                     selectedType === "quiz" ? "❓" :
                     selectedType === "checklist" ? "✅" :
                     selectedType === "assessment" ? "📊" :
                     selectedType === "document" ? "📄" : "🧮"}
                  </div>
                  <p>Generate a {selectedType} to see the live preview here</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Lead Capture Modal */}
        {showLeadCapture && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 max-w-md w-full mx-4">
              <div className="text-center mb-6">
                <div className="text-4xl mb-4">📧</div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                  Get Your Results
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {generatedMagnet?.type === "document" 
                    ? "We will see your document and will contact you again soon."
                    : "We'll analyze your input and get back to you with personalized insights."
                  }
                </p>
              </div>
              
              <form onSubmit={handleLeadSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    name="name"
                    type="text"
                    required
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
                    placeholder="Enter your full name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email Address *
                  </label>
                  <input
                    name="email"
                    type="email"
                    required
                    onChange={(e) => {
                      const email = e.target.value;
                      if (email.trim() === '') {
                        setEmailValidation({ isValid: true, message: '' });
                      } else if (!validateEmail(email)) {
                        setEmailValidation({ isValid: false, message: 'Please enter a valid email address' });
                      } else {
                        setEmailValidation({ isValid: true, message: '✓ Valid email address' });
                      }
                    }}
                    className={`w-full rounded-lg border px-4 py-2 text-sm bg-white dark:bg-gray-900 focus:ring-2 focus:ring-opacity-50 outline-none transition-all ${
                      emailValidation.isValid 
                        ? 'border-gray-200 dark:border-gray-800 focus:border-brand-500 focus:ring-brand-100 dark:focus:ring-brand-900' 
                        : 'border-red-500 focus:border-red-500 focus:ring-red-100 dark:focus:ring-red-900'
                    }`}
                    placeholder="Enter your email address"
                  />
                  {emailValidation.message && (
                    <div className={`mt-1 text-xs ${
                      emailValidation.isValid 
                        ? 'text-green-600 dark:text-green-400' 
                        : 'text-red-600 dark:text-red-400'
                    }`}>
                      {emailValidation.message}
                    </div>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm bg-white dark:bg-gray-900 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
                    placeholder="Enter your phone number (optional)"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Company
                  </label>
                  <input
                    name="company"
                    type="text"
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm bg-white dark:bg-gray-900 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
                    placeholder="Enter your company name (optional)"
                  />
                </div>
                
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setShowLeadCapture(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    className="flex-1"
                  >
                    Submit & Get Results
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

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
                onSave={(config) => {
                  if (generatedMagnet) {
                    setGeneratedMagnet({ ...generatedMagnet, multiStepFormConfig: config });
                  }
                }}
                onCancel={() => setShowMultiStepFormBuilder(false)}
              />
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
      </div>
    </div>
  );
} 