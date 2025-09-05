"use client";

import React, { useState, useEffect } from "react";
import Button from "@/components/ui/button/Button";
import QuizRenderer from "./QuizRenderer";
import { QuizSubmission } from "@/types/quiz";
import AssessmentRenderer from "./AssessmentRenderer";
import { AssessmentSubmission } from "@/types/assessment";
import MultiStepFormRenderer from "./MultiStepFormRenderer";
import { MultiStepFormResponse } from "@/types/multistep-form";
import { evaluate } from "mathjs";

interface GatingStrategy {
  type: "no-gate" | "gate-before" | "gate-output";
  leadFormId?: string;
  ctaText?: string;
}

interface LeadForm {
  id: string;
  name: string;
  fields: Array<{
    id: string;
    type: "email" | "text" | "phone" | "name";
    label: string;
    placeholder: string;
    required: boolean;
  }>;
}

interface MagnetConfig {
  id: string;
  title: string;
  description: string;
  type: "calculator" | "quiz" | "checklist" | "assessment" | "document" | "multistep-form";
  fields: MagnetField[];
  logic: MagnetLogic[];
  styling: MagnetStyling;
  gatingStrategy?: GatingStrategy;
  leadForms?: LeadForm[];
  userId?: string; // Add userId property for standalone magnets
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
  borderColor?: string;
  buttonTextColor?: string;
}

interface MagnetRendererProps {
  magnet: MagnetConfig;
  onSubmit?: (data: Record<string, any>, result: any) => void;
  onFieldEdit?: (fieldIndex: number) => void;
  editingField?: number | null;
}

// Chart component for different calculator types
// const ChartComponent = ({ magnet, values, result }: { magnet: MagnetConfig; values: Record<string, any>; result: any }) => {
//   const generateChartData = () => {
//     const numericFields = Object.entries(values).filter(([key, value]) => 
//       typeof value === 'number' && value > 0
//     );
    
//     if (numericFields.length === 0) return null;

//     // Determine chart type based on calculator title/description
//     const title = magnet.title.toLowerCase();
//     const description = magnet.description.toLowerCase();
    
//     if (title.includes('roi') || title.includes('profit') || description.includes('roi') || description.includes('profit')) {
//       // Line chart for ROI/Profit calculators
//       return {
//         type: 'line' as const,
//         data: {
//           labels: ['Current', '5% Increase', '10% Increase', '15% Increase', '20% Increase'],
//           datasets: [{
//             label: 'Profit',
//             data: [
//               result,
//               result * 1.05,
//               result * 1.10,
//               result * 1.15,
//               result * 1.20
//             ],
//             borderColor: magnet.styling.primaryColor,
//             backgroundColor: magnet.styling.primaryColor + '20',
//             tension: 0.4
//           }]
//         }
//       };
//     } else if (title.includes('mortgage') || title.includes('loan') || description.includes('mortgage') || description.includes('loan')) {
//       // Bar chart for mortgage/loan calculators
//       return {
//         type: 'bar' as const,
//         data: {
//           labels: ['Principal', 'Interest', 'Total Payment'],
//           datasets: [{
//             label: 'Amount',
//             data: [
//               values.loan_amount || values.principal || 0,
//               (values.loan_amount || values.principal || 0) * 0.05, // Simplified interest
//               result
//             ],
//             backgroundColor: [
//               magnet.styling.primaryColor,
//               magnet.styling.secondaryColor,
//               '#10B981'
//             ]
//           }]
//         }
//       };
//     } else if (title.includes('budget') || title.includes('expense') || description.includes('budget') || description.includes('expense')) {
//       // Doughnut chart for budget calculators
//       const categories = Object.keys(values).slice(0, 5); // Limit to 5 categories
//       return {
//         type: 'doughnut' as const,
//         data: {
//           labels: categories.map(key => magnet.fields.find(f => f.id === key)?.label || key),
//           datasets: [{
//             data: categories.map(key => values[key] || 0),
//             backgroundColor: [
//               magnet.styling.primaryColor,
//               magnet.styling.secondaryColor,
//               '#10B981',
//               '#F59E0B',
//               '#EF4444'
//             ]
//           }]
//         }
//       };
//     } else if (title.includes('investment') || title.includes('savings') || description.includes('investment') || description.includes('savings')) {
//       // Area chart for investment/savings calculators
//       const years = [1, 2, 3, 4, 5, 10, 15, 20];
//       return {
//         type: 'line' as const,
//         data: {
//           labels: years.map(y => `${y} year${y > 1 ? 's' : ''}`),
//           datasets: [{
//             label: 'Investment Growth',
//             data: years.map(year => result * Math.pow(1.07, year)), // 7% annual return
//             borderColor: magnet.styling.primaryColor,
//             backgroundColor: magnet.styling.primaryColor + '20',
//             fill: true,
//             tension: 0.4
//           }]
//         }
//       };
//     } else {
//       // Default pie chart for other calculators
//       const categories = Object.keys(values).slice(0, 4);
//       return {
//         type: 'pie' as const,
//         data: {
//           labels: categories.map(key => magnet.fields.find(f => f.id === key)?.label || key),
//           datasets: [{
//             data: categories.map(key => values[key] || 0),
//             backgroundColor: [
//               magnet.styling.primaryColor,
//               magnet.styling.secondaryColor,
//               '#10B981',
//               '#F59E0B'
//             ]
//           }]
//         }
//       };
//     }
//   };

//   const chartData = generateChartData();
//   if (!chartData) return null;

//   // Simple SVG chart rendering
//   const renderChart = () => {
//     const { type, data } = chartData;
    
//     if (type === 'line') {
//       const maxValue = Math.max(...data.datasets[0].data);
//       const points = data.datasets[0].data.map((value: number, index: number) => ({
//         x: (index / (data.datasets[0].data.length - 1)) * 100,
//         y: 100 - (value / maxValue) * 100
//       }));
      
//       const pathData = points.map((point, index) => 
//         `${index === 0 ? 'M' : 'L'} ${point.x}% ${point.y}%`
//       ).join(' ');
      
//       return (
//         <div className="w-full h-48 bg-white/10 rounded-lg p-4">
//           <div className="text-center text-sm opacity-75 mb-2">Profit Projection</div>
//           <div className="relative h-32">
//             <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
//               {/* Grid lines */}
//               {[0, 25, 50, 75, 100].map(y => (
//                 <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" />
//               ))}
//               {/* Line chart */}
//               <path
//                 d={pathData}
//                 stroke={data.datasets[0].borderColor}
//                 strokeWidth="2"
//                 fill="none"
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//               />
//               {/* Data points */}
//               {points.map((point, index) => (
//                 <circle
//                   key={index}
//                   cx={`${point.x}%`}
//                   cy={`${point.y}%`}
//                   r="2"
//                   fill={data.datasets[0].borderColor}
//                 />
//               ))}
//             </svg>
//             {/* Labels */}
//             <div className="flex justify-between text-xs opacity-75 mt-2">
//               {data.labels.map((label: string, index: number) => (
//                 <span key={index} className="text-center flex-1">{label}</span>
//               ))}
//             </div>
//           </div>
//         </div>
//       );
//     } else if (type === 'bar') {
//       const maxValue = Math.max(...data.datasets[0].data);
      
//       return (
//         <div className="w-full h-48 bg-white/10 rounded-lg p-4">
//           <div className="text-center text-sm opacity-75 mb-2">Payment Breakdown</div>
//           <div className="flex items-end justify-between h-32 space-x-2">
//             {data.datasets[0].data.map((value: number, index: number) => (
//               <div key={index} className="flex flex-col items-center flex-1">
//                 <div 
//                   className="w-full rounded-t transition-all duration-300"
//                   style={{
//                     height: `${(value / maxValue) * 100}%`,
//                     backgroundColor: data.datasets[0].backgroundColor[index],
//                     minHeight: '8px'
//                   }}
//                 />
//                 <div className="text-xs mt-2 opacity-75 text-center">
//                   {data.labels[index]}
//                   <div className="font-semibold mt-1">
//                     ${value.toLocaleString()}
//                   </div>
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>
//       );
//     } else if (type === 'doughnut' || type === 'pie') {
//       const total = data.datasets[0].data.reduce((a: number, b: number) => a + b, 0);
//       let currentAngle = 0;
      
//       return (
//         <div className="w-full h-48 bg-white/10 rounded-lg p-4">
//           <div className="text-center text-sm opacity-75 mb-2">Expense Breakdown</div>
//           <div className="flex items-center justify-center h-32">
//             <div className="relative w-32 h-32">
//               <svg className="w-full h-full" viewBox="0 0 100 100">
//                 {data.datasets[0].data.map((value: number, index: number) => {
//                   const percentage = (value / total) * 100;
//                   const angle = (percentage / 100) * 360;
//                   const startAngle = currentAngle;
//                   currentAngle += angle;
                  
//                   const x1 = 50 + 40 * Math.cos((startAngle - 90) * Math.PI / 180);
//                   const y1 = 50 + 40 * Math.sin((startAngle - 90) * Math.PI / 180);
//                   const x2 = 50 + 40 * Math.cos((currentAngle - 90) * Math.PI / 180);
//                   const y2 = 50 + 40 * Math.sin((currentAngle - 90) * Math.PI / 180);
                  
//                   const largeArcFlag = angle > 180 ? 1 : 0;
                  
//                   return (
//                     <path
//                       key={index}
//                       d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
//                       fill={data.datasets[0].backgroundColor[index]}
//                       stroke="white"
//                       strokeWidth="1"
//                     />
//                   );
//                 })}
//                 {type === 'doughnut' && (
//                   <circle cx="50" cy="50" r="15" fill="rgba(255,255,255,0.1)" />
//                 )}
//               </svg>
//               {/* Center text for doughnut */}
//               {type === 'doughnut' && (
//                 <div className="absolute inset-0 flex items-center justify-center">
//                   <div className="text-center">
//                     <div className="text-lg font-bold">${total.toLocaleString()}</div>
//                     <div className="text-xs opacity-75">Total</div>
//                   </div>
//                 </div>
//               )}
//             </div>
//           </div>
//           {/* Legend */}
//           <div className="grid grid-cols-2 gap-2 mt-4">
//             {data.labels.map((label: string, index: number) => (
//               <div key={index} className="flex items-center text-xs">
//                 <div 
//                   className="w-3 h-3 rounded mr-2"
//                   style={{ backgroundColor: data.datasets[0].backgroundColor[index] }}
//                 />
//                 <span className="opacity-75">{label}</span>
//               </div>
//             ))}
//           </div>
//         </div>
//       );
//     }
    
//     return null;
//   };

export default function MagnetRenderer({ magnet, onSubmit, onFieldEdit, editingField }: MagnetRendererProps) {
  const [values, setValues] = useState<Record<string, any>>({});
  const [result, setResult] = useState<any>(null);
  const [isGated, setIsGated] = useState(false);
  const [showLeadCapture, setShowLeadCapture] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'warning'; message: string } | null>(null);
  
  // Update isGated state when magnet prop changes
  useEffect(() => {
    console.log("MagnetRenderer - Magnet prop changed:", magnet);
    console.log("MagnetRenderer - Magnet type:", magnet.type);
    console.log("MagnetRenderer - Gating strategy:", magnet.gatingStrategy);
    console.log("MagnetRenderer - Document data:", magnet.documentData);
    console.log("MagnetRenderer - Magnet fields:", magnet.fields);
    console.log("MagnetRenderer - Magnet ID:", magnet.id);
    
    if (magnet.gatingStrategy?.type === "gate-output" || magnet.gatingStrategy?.type === "gate-before") {
      console.log("MagnetRenderer - Setting isGated to true for", magnet.gatingStrategy?.type);
      setIsGated(true);
    } else {
      console.log("MagnetRenderer - Setting isGated to false");
      setIsGated(false);
    }
  }, [magnet.gatingStrategy]);

  // Auto-calculate result whenever values change
  useEffect(() => {
    // Check if all required fields have values
    const requiredFields = magnet.fields?.filter(field => field.required) || [];
    const hasAllRequiredValues = requiredFields.every(field => {
      const value = values[field.id];
      if (field.type === 'checkbox') {
        return Array.isArray(value) && value.length > 0;
      }
      return value !== undefined && value !== null && value !== '' && value !== 0;
    });
    
    if (hasAllRequiredValues && Object.keys(values).length > 0) {
      calculateResult();
    } else {
      // Show 0 when not all required values are filled
      setResult(0);
    }
  }, [values, magnet.fields]);

  const [leadFormData, setLeadFormData] = useState<Record<string, any>>({});
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [storedContactInfo, setStoredContactInfo] = useState<any>(null); // Store contact info from gating
  const [emailValidation, setEmailValidation] = useState<{ isValid: boolean; message: string }>({ isValid: true, message: '' });
  const [isSubmittingGating, setIsSubmittingGating] = useState(false);

  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [formErrors, setFormErrors] = useState<Record<string, any>>({});

  // Debug effect to track state changes
  useEffect(() => {
    console.log("MagnetRenderer - State changed - isGated:", isGated, "showLeadForm:", showLeadForm, "successMessage:", successMessage);
  }, [isGated, showLeadForm, successMessage]);

  // Auto-save lead for checklist magnets when they reach 100% completion
  useEffect(() => {
    if (magnet.type === "checklist" && !successMessage) {
      const totalQuestions = magnet.fields?.length || 0;
      const answeredQuestions = Object.keys(values).filter(key => {
        const value = values[key];
        if (Array.isArray(value)) return value.length > 0;
        return value !== undefined && value !== null && value !== '' && value !== 0;
      }).length;
      
      const progress = totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;
      
      // If checklist is 100% complete
              if (progress === 100) {
          if (magnet.gatingStrategy?.type === "gate-before" && storedContactInfo) {
            // For gate-before: auto-save lead since we already have contact info
            console.log("🔍 Checklist 100% complete - auto-saving lead for gate-before");
            handleAutoSaveChecklistLead();
          }
          // For gate-output: do nothing - let the existing gating form handle lead capture
          // For no-gate: do nothing (user can see results without lead capture)
        }
    }
  }, [values, magnet.fields, magnet.type, successMessage, storedContactInfo, magnet.gatingStrategy]);

  // Function to auto-save checklist lead and reset checklist
  const handleAutoSaveChecklistLead = async () => {
    try {
      console.log("🔍 Auto-saving checklist lead...");
      
      // Check if magnet is published
      const isPublished = magnet.id && 
                         magnet.id.length > 20 && 
                         !magnet.id.startsWith('template-') &&
                         magnet.id.includes('-');
      
      if (!isPublished) {
        console.log("❌ Magnet not published, cannot auto-save lead");
        return;
      }
      
      // Prepare question-answer pairs
      const questionAnswers: Array<{
        question: string;
        answer: any;
        questionType: string;
        options: string[];
      }> = [];
      
      const fields = magnet.fields || [];
      fields.forEach((field: any) => {
        const answer = values[field.id];
        if (answer !== undefined && answer !== null && answer !== '' && answer !== 0) {
          questionAnswers.push({
            question: field.label || 'Unknown Field',
            answer: answer,
            questionType: field.type || 'unknown',
            options: field.options || []
          });
        }
      });
      
      // Save lead to database
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          magnetId: magnet.id,
          userId: magnet.userId || null,
          data: {
            inputs: storedContactInfo,
            contactInfo: storedContactInfo,
            formId: magnet.gatingStrategy?.leadFormId || 'default',
            formName: 'Checklist Lead Capture',
            questionAnswers: questionAnswers,
            magnetType: magnet.type,
            magnetTitle: magnet.title,
            rawInputs: storedContactInfo,
            formType: "checklist_completion",
            timestamp: new Date().toISOString()
          }
        })
      });
      
      if (!response.ok) {
        let errorData: any = {};
        try {
          errorData = await response.json();
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
          errorData = { error: 'Failed to parse error response' };
        }
        throw new Error(`Failed to save lead: ${response.status} - ${errorData.error || errorData.details || 'Unknown error'}`);
      }
      
      console.log("✅ Checklist lead auto-saved successfully");
      
      // Show success message
      setSuccessMessage("🎉 Thank you! Your checklist responses have been saved. We'll review your progress and send you a detailed analysis within 24 hours.");
      
      // Reset checklist values after successful lead save
      setTimeout(() => {
        resetChecklistValues();
      }, 2000); // Wait 2 seconds before resetting
      
    } catch (error) {
      console.error("❌ Error auto-saving checklist lead:", error);
      showNotification('error', 'Failed to save your responses. Please try again.');
    }
  };

  // Function to reset checklist values
  const resetChecklistValues = () => {
    console.log("🔍 Resetting checklist values...");
    setValues({});
    setResult(null);
    setSuccessMessage(null);
    // Note: We don't reset storedContactInfo as user might want to complete multiple checklists
  };

  // Email validation function
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Form validation for document magnets
  const isFormValid = () => {
    console.log("🔍 isFormValid called - magnet.gatingStrategy:", magnet.gatingStrategy);
    console.log("🔍 isFormValid called - magnet.leadForms:", magnet.leadForms);
    console.log("🔍 isFormValid called - formValues:", formValues);
    
    if (!magnet.gatingStrategy?.leadFormId || !magnet.leadForms) {
      console.log("❌ isFormValid failed - no gating strategy or lead forms");
      return false;
    }
    
    const selectedForm = magnet.leadForms.find(form => form.id === magnet.gatingStrategy!.leadFormId);
    if (!selectedForm) {
      console.log("❌ isFormValid failed - no selected form found");
      return false;
    }
    
    console.log("🔍 Selected form:", selectedForm);
    
    const requiredFields = selectedForm.fields.filter(field => field.required);
    console.log("🔍 Required fields:", requiredFields);
    
    const isValid = requiredFields.every(field => {
      const value = formValues[field.id];
      console.log("🔍 Checking field:", field.id, "value:", value, "required:", field.required);
      
      if (field.type === 'email') {
        const emailValid = value && validateEmail(value);
        console.log("🔍 Email validation for", field.id, ":", emailValid);
        return emailValid;
      }
      const fieldValid = value && value.trim() !== '';
      console.log("🔍 Field validation for", field.id, ":", fieldValid);
      return fieldValid;
    });
    
    console.log("🔍 isFormValid result:", isValid);
    return isValid;
  };

  // Handle input changes for document magnet forms
  const handleInputChange = (fieldId: string, value: string) => {
    console.log("🔍 handleInputChange called - fieldId:", fieldId, "value:", value);
    
    setFormValues(prev => ({ ...prev, [fieldId]: value }));
    
    // Clear error for this field
    setFormErrors(prev => ({ ...prev, [fieldId]: '' }));
    
    // Validate email in real-time
    if (fieldId === 'email' && value) {
      if (!validateEmail(value)) {
        setFormErrors(prev => ({ ...prev, [fieldId]: 'Please enter a valid email address' }));
      }
    }
    
    console.log("🔍 Updated formValues:", { ...formValues, [fieldId]: value });
  };

  // Safety check for magnet object
  if (!magnet) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="text-6xl mb-4">❌</div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Magnet Not Found</h3>
          <p className="text-gray-600 dark:text-gray-400">The magnet configuration is missing or invalid.</p>
        </div>
      </div>
    );
  }

  // Default styling values to prevent undefined errors
  const defaultStyling = {
    primaryColor: "#3B82F6",
    secondaryColor: "#6B7280",
    backgroundColor: "#FFFFFF",
    resultBackgroundColor: "#F3F4F6",
    textColor: "#1F2937",
    borderRadius: 8,
    fontFamily: "Inter, sans-serif",
    showLogo: false,
    theme: "light"
  };

  const styling = magnet.styling || defaultStyling;



  // Check if magnet is gated
  const isMagnetGated = () => {
    return magnet.gatingStrategy && (magnet.gatingStrategy.type === "gate-before" || magnet.gatingStrategy.type === "gate-output");
  };

  // Get selected lead form
  const getSelectedLeadForm = () => {
    if (!magnet.gatingStrategy || !magnet.gatingStrategy.leadFormId || !magnet.leadForms) return null;
    return magnet.leadForms.find(form => form.id === magnet.gatingStrategy!.leadFormId);
  };

  // Handle lead form submission
  const handleLeadFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // SIMPLE BUT EFFECTIVE PUBLISH CHECK
    // If we're in the template customization page (/magnet/[id]), block all API calls
    const isInTemplatePage = window.location.pathname.includes('/magnet/');
    const isPublished = !isInTemplatePage && magnet.id && magnet.id.length > 20;
    
    console.log('🔍 handleLeadFormSubmit - Publish check - magnet.id:', magnet.id);
    console.log('🔍 handleLeadFormSubmit - Publish check - magnet.id length:', magnet.id?.length);
    console.log('🔍 handleLeadFormSubmit - Publish check - isInTemplatePage:', isInTemplatePage);
    console.log('🔍 handleLeadFormSubmit - Publish check - isPublished:', isPublished);
    
    // BLOCK ALL EXECUTION if magnet is not published
    if (!isPublished) {
      console.log('❌ handleLeadFormSubmit - Magnet not published - BLOCKING ALL EXECUTION');
      showNotification('warning', 'Please publish your magnet first before using it. Click the "Publish" button to save it to My Magnets.');
      
      // CRITICAL: Return immediately to prevent ANY further execution
      console.log('🛑 handleLeadFormSubmit - CRITICAL: Returning early, API call should NEVER happen');
      return;
    }
    
    console.log('✅ handleLeadFormSubmit - Magnet is published - proceeding with lead submission');
    
    const selectedForm = getSelectedLeadForm();
    if (!selectedForm) return;

    // Validate required fields
    const requiredFields = selectedForm.fields.filter(field => field.required);
    const missingFields = requiredFields.filter(field => !leadFormData[field.id]);
    
    if (missingFields.length > 0) {
      showNotification('warning', `Please complete all required fields: ${missingFields.map(f => f.label).join(', ')}`);
      return;
    }

    // For gate-output magnets, check if all questions are answered before allowing email submission
    if (magnet.gatingStrategy?.type === "gate-output") {
      const allQuestionsAnswered = checkAllQuestionsAnswered();
      if (!allQuestionsAnswered) {
        const incompleteQuestions = getIncompleteQuestions();
        const questionLabels = incompleteQuestions.map((q: any) => q.question || q.label || 'Unknown Question').join(', ');
        showNotification('warning', `Please ${magnet.type === "document" ? "upload all files" : "answer all questions"} before submitting your email.`);
        return;
      }
    }

    // Prepare variables that will be used in the function
    const baseUrl = window.location.origin;
    const magnetId = magnet.id || magnet.title?.toLowerCase().replace(/\s+/g, '_') || 'unknown_magnet';
    let finalMagnetId = magnetId;
    
    // For standalone magnets, we'll use a generated ID that the backend can handle
    if (magnetId === 'unknown_magnet') {
      // Generate a unique identifier for this standalone magnet
      const standaloneId = `standalone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      console.log('Generated standalone magnet ID:', standaloneId);
      finalMagnetId = standaloneId;
    }
    
    try {
      console.log('🔍 handleLeadFormSubmit - Magnet type:', magnet.type);
      console.log('🔍 handleLeadFormSubmit - Magnet gating strategy:', magnet.gatingStrategy?.type);
      console.log('🔍 handleLeadFormSubmit - Magnet document data:', magnet.documentData);
      
      // For gate-before access, handle differently based on magnet type
      if (magnet.gatingStrategy?.type === "gate-before") {
        setIsSubmittingGating(true);
        
        // Simulate a small delay to show loading state
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setStoredContactInfo(leadFormData);
        console.log('Stored contact info for gate-before access:', leadFormData);
        
        // For calculators and documents, save lead immediately since there's no continue button
        if (magnet.type === "calculator" || magnet.type === "document") {
          console.log('✅ Saving lead immediately for calculator/document with gate-before');
          console.log('🔍 Document debug - magnet.type:', magnet.type);
          console.log('🔍 Document debug - magnet.documentData:', magnet.documentData);
          console.log('🔍 Document debug - magnet.fields:', magnet.fields);
          
          // Prepare question-answer pairs for immediate lead save
          const questionAnswers: Array<{
            question: string;
            answer: any;
            questionType: string;
            options: string[];
          }> = [];
          
          if (magnet.type === "document") {
            // For documents, always save the lead regardless of documentData structure
            console.log('Document with gate-before - saving lead with contact info');
            console.log('🔍 Document questionAnswers before:', questionAnswers);
            if (magnet.documentData && magnet.documentData.file) {
              questionAnswers.push({
                question: 'Document Upload',
                answer: magnet.documentData.file.name,
                questionType: 'file',
                options: []
              });
            }
            console.log('🔍 Document questionAnswers after:', questionAnswers);
          } else if (magnet.type === "calculator") {
            // For calculators, we'll save the lead with just the contact info
            // The actual calculation results will be saved when user uses the calculator
            console.log('Calculator with gate-before - saving lead with contact info only');
          }
          
          // Save lead immediately for calculators and documents
          const requestData = {
            magnetId: finalMagnetId,
            userId: magnet.userId || null,
            data: {
              inputs: leadFormData,
              contactInfo: leadFormData,
              formId: selectedForm.id,
              formName: selectedForm.name,
              questionAnswers: questionAnswers,
              magnetType: magnet.type,
              magnetTitle: magnet.title,
              rawInputs: values,
              timestamp: new Date().toISOString()
            }
          };
          
          console.log('Saving lead immediately for calculator/document:', requestData);
          console.log('🔍 Document API call debug - magnetId:', finalMagnetId);
          console.log('🔍 Document API call debug - magnetType:', magnet.type);
          console.log('🔍 Document API call debug - questionAnswers length:', questionAnswers.length);
          
          const response = await fetch(`${baseUrl}/api/leads`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestData)
          });
          
          if (!response.ok) {
            let errorData: any = {};
            try {
              errorData = await response.json();
            } catch (parseError) {
              console.error('Failed to parse error response:', parseError);
              errorData = { error: 'Failed to parse error response' };
            }
            console.error('❌ Document lead save failed:', response.status, errorData);
            throw new Error(`Failed to save lead data: ${response.status} - ${errorData.error || errorData.details || 'Unknown error'}`);
          }
          
          console.log('✅ Lead saved successfully for calculator/document with gate-before');
          console.log('🔍 Document response debug - status:', response.status);
          console.log('🔍 Document response debug - ok:', response.ok);
          // No success notifications needed - leads are saved silently
        } else if (magnet.type === "quiz") {
          // For quizzes with gate-before, save lead immediately with quiz data
          console.log('🔍 Quiz lead capture - processing quiz type with gate-before');
          console.log('🔍 Quiz lead capture - values:', values);
          console.log('🔍 Quiz lead capture - leadFormData:', leadFormData);
          
          // Prepare question-answer pairs for quiz
          const questionAnswers: Array<{
            question: string;
            answer: any;
            questionType: string;
            options: string[];
          }> = [];
          
          if (magnet.quizConfig && magnet.quizConfig.questions) {
            magnet.quizConfig.questions.forEach((question: any) => {
              const answer = values[question.id];
              if (answer !== undefined && answer !== null && answer !== '') {
                questionAnswers.push({
                  question: question.question,
                  answer: answer,
                  questionType: 'quiz',
                  options: question.options?.map((opt: any) => opt.text) || []
                });
              }
            });
          }
          
          const requestData = {
            magnetId: finalMagnetId,
            userId: magnet.userId || null,
            data: {
              inputs: leadFormData,
              contactInfo: leadFormData,
              formId: selectedForm.id,
              formName: selectedForm.name,
              questionAnswers: questionAnswers,
              magnetType: magnet.type,
              magnetTitle: magnet.title,
              rawInputs: values,
              timestamp: new Date().toISOString()
            }
          };
          
          const response = await fetch(`${baseUrl}/api/leads`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestData)
          });
          
          if (!response.ok) {
            let errorData: any = {};
            try {
              errorData = await response.json();
            } catch (parseError) {
              console.error('Failed to parse error response:', parseError);
              errorData = { error: 'Failed to parse error response' };
            }
            throw new Error(`Failed to save lead data: ${response.status} - ${errorData.error || errorData.details || 'Unknown error'}`);
          }
          
          console.log('✅ Lead saved successfully for quiz with gate-before');
          // No success notifications needed - leads are saved silently
        } else if (magnet.type === "assessment") {
          // For assessments with gate-before, save contact info immediately
          console.log('🔍 Assessment lead capture - processing assessment type with gate-before');
          console.log('🔍 Assessment lead capture - leadFormData:', leadFormData);
          
          const requestData = {
            magnetId: finalMagnetId,
            userId: magnet.userId || null,
            data: {
              inputs: leadFormData,
              contactInfo: leadFormData,
              formId: selectedForm.id,
              formName: selectedForm.name,
              questionAnswers: [], // No assessment answers yet
              magnetType: magnet.type,
              magnetTitle: magnet.title,
              rawInputs: leadFormData,
              timestamp: new Date().toISOString(),
              isInitialContact: true,
              submissionType: "contact_info_only"
            }
          };
          
          const response = await fetch(`${baseUrl}/api/leads`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestData)
          });
          
          if (!response.ok) {
            let errorData: any = {};
            try {
              errorData = await response.json();
            } catch (parseError) {
              console.error('Failed to parse error response:', parseError);
              errorData = { error: 'Failed to parse error response' };
            }
            throw new Error(`Failed to save lead data: ${response.status} - ${errorData.error || errorData.details || 'Unknown error'}`);
          }
          
          console.log('✅ Contact info saved successfully for assessment with gate-before');
          // No success notifications needed - leads are saved silently
        } else {
          // For other magnet types (checklist), wait for user to complete and click continue
          console.log('⚠️ NO LEAD SAVED - waiting for user to complete magnet and click continue');
          showNotification('success', '🔓 Access granted! Complete the magnet and click continue to save your lead.');
        }
        
        // Unlock the magnet
        setIsGated(false);
        setShowLeadForm(false);
        
        setIsSubmittingGating(false);
        return; // Don't proceed with the regular lead save logic
      }
      
      // For other gating strategies, save lead immediately
      console.log('Saving lead immediately for gating strategy:', magnet.gatingStrategy?.type || 'no-gate');
      
      // FINAL SAFETY CHECK - Ensure magnet is published before API call
      if (!isPublished) {
        console.log('🚨 CRITICAL ERROR: Magnet publish check failed, but function continued!');
        showNotification('error', 'Critical error: Magnet not published. Please refresh the page and try again.');
        return;
      }
      
      // Use the magnet ID that was prepared at the top of the function
      console.log('Submitting lead for magnet ID:', finalMagnetId);
      
      // Prepare question-answer pairs for gate-output magnets
      const questionAnswers: Array<{
        question: string;
        answer: any;
        questionType: string;
        options: string[];
      }> = [];
      
      if (magnet.type === "quiz" || magnet.type === "assessment" || magnet.type === "checklist") {
        // For quizzes/assessments/checklists, use questions array if available, otherwise fields
        const questions = (magnet as any).questions || magnet.fields || [];
        questions.forEach((question: any) => {
          const answer = values[question.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: question.question || question.label || 'Unknown Question',
              answer: answer,
              questionType: question.type || 'unknown',
              options: question.options || []
            });
          }
        });
      } else if (magnet.type === "document") {
        // For document magnets, process documentData instead of fields
        console.log('🔍 Document lead capture - processing document type');
        console.log('🔍 Document lead capture - documentData:', magnet.documentData);
        console.log('🔍 Document lead capture - fields:', magnet.fields);
        if (magnet.documentData && magnet.documentData.file) {
            questionAnswers.push({
            question: 'Document Upload',
            answer: magnet.documentData.file.name,
            questionType: 'file',
            options: []
            });
          }
        console.log('🔍 Document lead capture - questionAnswers:', questionAnswers);
      } else {
        // For other types, use fields array
        const fields = magnet.fields || [];
        fields.forEach((field: any) => {
          const answer = values[field.id];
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

      const requestData = {
        magnetId: finalMagnetId,
        userId: magnet.userId || null,
        data: {
          inputs: leadFormData,
          contactInfo: leadFormData,
          formId: selectedForm.id,
          formName: selectedForm.name,
          questionAnswers: questionAnswers,
          magnetType: magnet.type,
          magnetTitle: magnet.title,
          rawInputs: values,
          timestamp: new Date().toISOString()
        }
      };
      
      console.log('Sending lead data:', requestData);
      
      // FINAL API CALL CHECK - Ensure magnet is published before making the request
      if (!isPublished) {
        console.log('🚨 CRITICAL ERROR: About to make API call for unpublished magnet!');
        showNotification('error', 'Critical error: Magnet not published. Please refresh the page and try again.');
        return;
      }
      
      // Use the base URL that was prepared at the top of the function
      console.log('Base URL for API call:', baseUrl);
      
      // Set loading state for other gating strategies
      if (magnet.gatingStrategy?.type === "gate-output" || magnet.gatingStrategy?.type === "no-gate" || !magnet.gatingStrategy?.type) {
        setIsSubmittingLead(true);
      }
      
      const response = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      });

      if (!response.ok) {
        let errorData: any = {};
        try {
          errorData = await response.json();
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
          errorData = { error: 'Failed to parse error response' };
        }
        
        console.error('API Error Response:', errorData);
        console.error('Response status:', response.status);
        console.error('Response status text:', response.statusText);
        
        throw new Error(`Failed to save lead data: ${response.status} - ${errorData.error || errorData.details || 'Unknown error'}`);
      }

      // For gate-before access, we already handled this above
      // For other gating strategies, continue with normal flow
      if (magnet.gatingStrategy?.type === "gate-output" || magnet.gatingStrategy?.type === "no-gate" || !magnet.gatingStrategy?.type) {
        // Submit lead data to parent component
        if (onSubmit) {
          console.log("🔍 Calling onSubmit with formValues:", formValues);
          console.log("🔍 onSubmit function exists:", !!onSubmit);
          console.log("🔍 onSubmit function type:", typeof onSubmit);
          onSubmit(formValues, null);
          console.log("🔍 onSubmit call completed");
        } else {
          console.log("❌ onSubmit prop is missing!");
        }
        
        // For Gate Output and Gate Before, handle lead submission
        if (magnet.gatingStrategy && (magnet.gatingStrategy.type as string === "gate-output" || magnet.gatingStrategy.type as string === "gate-before")) {
          console.log("Gate strategy:", magnet.gatingStrategy?.type, "- Lead submitted successfully");
          
          if (magnet.gatingStrategy?.type === "gate-output") {
            // For gate-output magnets, unlock the magnet after lead submission
            console.log("Gate Output: Lead submitted, now unlocking magnet");
            setShowLeadForm(false);
            setIsGated(false);
            
            if (magnet.type === "quiz") {
              console.log("Gate Output: Quiz magnet unlocked, quiz will now be displayed");
            } else if (magnet.type === "calculator") {
              calculateResult();
            }
            
            if (magnet.type !== "calculator") {
              setSuccessMessage("🎉 Brilliant! Your insights are being processed by our AI. We'll deliver personalized recommendations straight to your inbox within 24 hours.");
            }
          }
          
          // Hide lead form for all gate strategies
          setShowLeadForm(false);
        }
        
        console.log('Lead data saved successfully:', leadFormData);
      }
    } catch (error) {
      console.error('Error saving lead data:', error);
      console.error('🔍 Document error debug - error type:', typeof error);
      console.error('🔍 Document error debug - error message:', error instanceof Error ? error.message : error);
      showNotification('error', "We encountered an issue saving your information. Please try again or contact support if the problem persists.");
    }
  };

  const calculateResult = () => {
    try {
      // Debug: Log current values and magnet logic
      console.log("MagnetRenderer - Current values:", values);
      console.log("MagnetRenderer - Magnet logic:", magnet.logic);
      
      // Execute logic based on conditions
      let calculatedResult = 0;
      
      magnet.logic.forEach((logic) => {
        try {
          // Create a safe evaluation context with field ID mapping
          const context = { ...values };
          
          // Map field labels to field IDs for better logic evaluation
          magnet.fields?.forEach(field => {
            if (values[field.id] !== undefined) {
              // Add both the field ID and a sanitized version for logic evaluation
              const sanitizedId = field.id.replace(/[^a-zA-Z0-9_]/g, '_');
              context[sanitizedId] = values[field.id];
              
              // Also add common field name variations
              if (field.label) {
                const sanitizedLabel = field.label.toLowerCase().replace(/[^a-zA-Z0-9_]/g, '_');
                context[sanitizedLabel] = values[field.id];
              }
            }
          });
          
          console.log('Evaluation context:', context);
          console.log('Logic condition:', logic.condition);
          
          // Replace field references in condition
          let condition = logic.condition;
          Object.keys(context).forEach(fieldId => {
            const regex = new RegExp(`\\b${fieldId}\\b`, 'g');
            condition = condition.replace(regex, context[fieldId]);
          });
          
          console.log('Processed condition:', condition);
          
          // Evaluate condition safely using mathjs
          let conditionResult = false;
          try {
            conditionResult = evaluate(condition);
            console.log('Condition result:', conditionResult);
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
              
              console.log('Processed calculation:', calculation);
              
              try {
                calculatedResult = evaluate(calculation);
                console.log('Calculation result:', calculatedResult);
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
      if (calculatedResult === 0 && Object.keys(values).length > 0) {
        if (magnet.type === "calculator") {
          // Check if it's a car rental calculator
                      if (magnet.title?.toLowerCase().includes('rental')) {
            // For car rental calculator, calculate: (days × daily rate) + (add-ons × $10 × days)
            let days = 0, dailyRate = 0, addOns = [];
            
            // Find days field
            const daysField = magnet.fields?.find(f => 
              f.label.toLowerCase().includes('day') || 
              f.label.toLowerCase().includes('rental') ||
              f.id.toLowerCase().includes('day') ||
              f.id.toLowerCase().includes('rental')
            );
            if (daysField) {
              days = values[daysField.id] || 0;
            }
            
            // Find daily rate field
            const rateField = magnet.fields?.find(f => 
              f.label.toLowerCase().includes('rate') || 
              f.label.toLowerCase().includes('daily') ||
              f.id.toLowerCase().includes('rate') ||
              f.id.toLowerCase().includes('daily')
            );
            if (rateField) {
              dailyRate = values[rateField.id] || 0;
            }
            
            // Find add-ons field
            const addonsField = magnet.fields?.find(f => 
              f.label.toLowerCase().includes('add') || 
              f.label.toLowerCase().includes('option') ||
              f.id.toLowerCase().includes('add') ||
              f.id.toLowerCase().includes('option')
            );
            if (addonsField) {
              addOns = values[addonsField.id] || [];
            }
            
            // Fallback to generic field names
            if (days === 0) days = values.field_1 || values.rental_days || values["Number of Days"] || 0;
            if (dailyRate === 0) dailyRate = values.field_2 || values.daily_rate || values["Daily Rental Rate"] || 0;
            if (addOns.length === 0) addOns = values.field_3 || values.addons || values["Add-ons"] || [];
            
            const baseCost = days * dailyRate;
            const addOnCost = Array.isArray(addOns) ? addOns.length * 10 * days : 0; // $10 per add-on per day
            calculatedResult = baseCost + addOnCost;
            
            console.log("Using car rental fallback calculation:", { 
              days, dailyRate, addOns, baseCost, addOnCost, calculatedResult,
              fieldValues: values,
              fieldLabels: magnet.fields?.map(f => ({ id: f.id, label: f.label })) || []
            });
          }
                          // Check if it's an ROI calculator
                else if (magnet.title?.toLowerCase().includes('roi')) {
                  // For ROI calculator, calculate: ((returns - investment) / investment) * 100
                  let investment = 0, returns = 0;
                  
                  // Find investment field
                  const investmentField = magnet.fields?.find(f => 
                    f.label.toLowerCase().includes('investment') || 
                    f.label.toLowerCase().includes('cost') ||
                    f.id.toLowerCase().includes('investment') ||
                    f.id.toLowerCase().includes('cost')
                  );
                  if (investmentField) {
                    investment = values[investmentField.id] || 0;
                  }
                  
                  // Find returns field
                  const returnsField = magnet.fields?.find(f => 
                    f.label.toLowerCase().includes('return') || 
                    f.label.toLowerCase().includes('revenue') ||
                    f.id.toLowerCase().includes('return') ||
                    f.id.toLowerCase().includes('revenue')
                  );
                  if (returnsField) {
                    returns = values[returnsField.id] || 0;
                  }
                  
                  // Fallback to generic field names
                  if (investment === 0) investment = values.field_1 || values.investment || values["Investment Amount"] || 0;
                  if (returns === 0) returns = values.field_2 || values.returns || values["Returns"] || 0;
                  
                  if (investment > 0) {
                    calculatedResult = ((returns - investment) / investment) * 100; // ROI as percentage
                  }
                  
                  console.log("Using ROI fallback calculation:", { 
                    investment, returns, calculatedResult,
                    fieldValues: values,
                    fieldLabels: magnet.fields?.map(f => ({ id: f.id, label: f.label })) || []
                  });
                }
                // Check if it's a calorie calculator
                else if (magnet.title?.toLowerCase().includes('calorie')) {
                  // For calorie calculator, calculate BMR using Mifflin-St Jeor Equation
                  let age = 0, weight = 0, height = 0, gender = '';
                  
                  // Find age field
                  const ageField = magnet.fields?.find(f => 
                    f.label.toLowerCase().includes('age') ||
                    f.id.toLowerCase().includes('age')
                  );
                  if (ageField) {
                    age = values[ageField.id] || 0;
                  }
                  
                  // Find weight field
                  const weightField = magnet.fields?.find(f => 
                    f.label.toLowerCase().includes('weight') ||
                    f.id.toLowerCase().includes('weight')
                  );
                  if (weightField) {
                    weight = values[weightField.id] || 0;
                  }
                  
                  // Find height field
                  const heightField = magnet.fields?.find(f => 
                    f.label.toLowerCase().includes('height') ||
                    f.id.toLowerCase().includes('height')
                  );
                  if (heightField) {
                    height = values[heightField.id] || 0;
                  }
                  
                  // Find gender field
                  const genderField = magnet.fields?.find(f => 
                    f.label.toLowerCase().includes('gender') ||
                    f.id.toLowerCase().includes('gender')
                  );
                  if (genderField) {
                    gender = values[genderField.id] || '';
                  }
                  
                  // Fallback to generic field names
                  if (age === 0) age = values.field_1 || values.age || 0;
                  if (weight === 0) weight = values.field_2 || values.weight || 0;
                  if (height === 0) height = values.field_3 || values.height || 0;
                  if (gender === '') gender = values.field_4 || values.gender || '';
                  
                  if (age > 0 && weight > 0 && height > 0 && gender) {
                    // Mifflin-St Jeor Equation
                    if (gender.toLowerCase() === 'male') {
                      calculatedResult = (10 * weight) + (6.25 * height) - (5 * age) + 5;
                    } else {
                      calculatedResult = (10 * weight) + (6.25 * height) - (5 * age) - 161;
                    }
                  }
                  
                  console.log("Using calorie fallback calculation:", { 
                    age, weight, height, gender, calculatedResult,
                    fieldValues: values,
                    fieldLabels: magnet.fields?.map(f => ({ id: f.id, label: f.label })) || []
                  });
                }
          // Default calculator logic
          else {
            // For other calculators, use a simple sum
            const numericValues = Object.values(values).filter(v => typeof v === 'number');
            calculatedResult = numericValues.reduce((sum, val) => sum + val, 0);
            console.log("Using simple fallback calculation:", calculatedResult);
          }
        } else {
          // For non-calculator types, use a simple sum
          const numericValues = Object.values(values).filter(v => typeof v === 'number');
          calculatedResult = numericValues.reduce((sum, val) => sum + val, 0);
          console.log("Using simple fallback calculation:", calculatedResult);
        }
      }
      
      setResult(calculatedResult);
      
      if (onSubmit) {
        console.log("🔍 Calculator calling onSubmit with values:", values);
        console.log("🔍 Calculator onSubmit function exists:", !!onSubmit);
        console.log("🔍 Calculator onSubmit function type:", typeof onSubmit);
        onSubmit(values, calculatedResult);
        console.log("🔍 Calculator onSubmit call completed");
      } else {
        console.log("❌ Calculator onSubmit prop is missing!");
      }
    } catch (error) {
      console.error("Error calculating result:", error);
    }
  };



  // Show notification
  const showNotification = (type: 'success' | 'error' | 'warning', message: string) => {
    setNotification({ type, message });
    // Auto-hide after 5 seconds
    setTimeout(() => setNotification(null), 5000);
  };

  // Check if all questions are answered
  const checkAllQuestionsAnswered = () => {
    if (magnet.type === "quiz") {
      // For quizzes, check quizConfig questions
      if (magnet.quizConfig && magnet.quizConfig.questions) {
        return magnet.quizConfig.questions.every((question: any) => {
          const answer = values[question.id];
          if (question.type === 'checkbox') {
            return Array.isArray(answer) && answer.length > 0;
          }
          return answer !== undefined && answer !== null && answer !== '' && answer !== 0;
        });
      }
      // If no quizConfig, return true (no questions to validate)
      return true;
    } else if (magnet.type === "assessment") {
      // For assessments, check questions array if available, otherwise fields
      const questions = (magnet as any).questions || magnet.fields || [];
      return questions.every((question: any) => {
        const answer = values[question.id];
        if (question.type === 'checkbox') {
          return Array.isArray(answer) && answer.length > 0;
        }
        return answer !== undefined && answer !== null && answer !== '' && answer !== 0;
      });
    } else if (magnet.type === "document") {
      // For document magnets, check if documentData exists (no fields to validate)
      return magnet.documentData && magnet.documentData.file;
    } else {
      // For other types, check fields array
      const fields = magnet.fields || [];
      return fields.every((field: any) => {
        const answer = values[field.id];
        if (field.type === 'checkbox') {
          return Array.isArray(answer) && answer.length > 0;
        }
        return answer !== undefined && answer !== null && answer !== '' && answer !== 0;
      });
    }
  };

  // Get incomplete questions for better user feedback
  const getIncompleteQuestions = () => {
    if (magnet.type === "quiz") {
      // For quizzes, check quizConfig questions
      if (magnet.quizConfig && magnet.quizConfig.questions) {
        return magnet.quizConfig.questions.filter((question: any) => {
          const answer = values[question.id];
          if (question.type === 'checkbox') {
            return !Array.isArray(answer) || answer.length === 0;
          }
          return answer === undefined || answer === null || answer === '' || answer === 0;
        });
      }
      // If no quizConfig, return empty array (no questions to validate)
      return [];
    } else if (magnet.type === "assessment") {
      // For assessments, check questions array if available, otherwise fields
      const questions = (magnet as any).questions || magnet.fields || [];
      return questions.filter((question: any) => {
        const answer = values[question.id];
        if (question.type === 'checkbox') {
          return !Array.isArray(answer) || answer.length === 0;
        }
        return answer === undefined || answer === null || answer === '' || answer === 0;
      });
    } else if (magnet.type === "document") {
      // For document magnets, check if documentData is missing
      if (!magnet.documentData || !magnet.documentData.file) {
        return [{ id: 'document', label: 'Document Upload', type: 'file' }];
      }
      return [];
    } else {
      // For other types, check fields array
      const fields = magnet.fields || [];
      return fields.filter((field: any) => {
        const answer = values[field.id];
        if (field.type === 'checkbox') {
          return !Array.isArray(answer) || answer.length === 0;
        }
        return answer === undefined || answer === null || answer === '' || answer === 0;
      });
    }
  };

  // Handle lead capture from QuizRenderer
  const handleLeadCaptureFromQuiz = async (leadData: any) => {
    console.log('🔍 handleLeadCaptureFromQuiz called with:', leadData);
    
    // Check if magnet is published first
    const isInTemplatePage = window.location.pathname.includes('/magnet/');
    const isPublished = !isInTemplatePage && magnet.id && magnet.id.length > 20;
    
    if (!isPublished) {
      console.log('❌ Magnet not published - blocking lead capture');
      showNotification('warning', 'Please publish your magnet first before using it. Click the "Publish" button to save it to My Magnets.');
      return;
    }
    
    try {
      // Save lead with quiz results
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          magnetId: magnet.id || 'standalone-quiz',
          userId: magnet.userId || null,
          data: {
            inputs: leadData.contactInfo,
            contactInfo: leadData.contactInfo,
            formId: leadData.formId || 'quiz-lead-form',
            formName: leadData.formName || 'Quiz Lead Capture',
            questionAnswers: leadData.quizAnswers || [],
            magnetType: magnet.type,
            magnetTitle: magnet.title,
            rawInputs: leadData.quizAnswers || [],
            formType: "quiz_completion",
            timestamp: new Date().toISOString()
          }
        })
      });
      
      if (!response.ok) {
        let errorData: any = {};
        try {
          errorData = await response.json();
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
          errorData = { error: 'Failed to parse error response' };
        }
        throw new Error(`Failed to save lead: ${response.status} - ${errorData.error || errorData.details || 'Unknown error'}`);
      }
      
      console.log('✅ Lead saved successfully from quiz');
      
      // Notify QuizRenderer that lead was saved successfully
      if (onSubmit) {
        onSubmit(leadData.quizAnswers, leadData.calculatedResult);
      }
      
    } catch (error) {
      console.error('Error saving lead from quiz:', error);
      showNotification('error', 'Failed to save lead data. Please try again.');
    }
  };

  // Handle lead capture from AssessmentRenderer
  const handleLeadCaptureFromAssessment = async (leadData: any) => {
    console.log('🔍 handleLeadCaptureFromAssessment called with:', leadData);
    
    // Check if magnet is published first
    const isInTemplatePage = window.location.pathname.includes('/magnet/');
    const isPublished = !isInTemplatePage && magnet.id && magnet.id.length > 20;
    
    if (!isPublished) {
      console.log('❌ Magnet not published - blocking lead capture');
      showNotification('warning', 'Please publish your magnet first before using it. Click the "Publish" button to save it to My Magnets.');
      return;
    }
    
    try {
      // Save lead with assessment results
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          magnetId: magnet.id || 'standalone-assessment',
          userId: magnet.userId || null,
          data: {
            inputs: leadData.contactInfo,
            contactInfo: leadData.contactInfo,
            formId: leadData.formId || 'assessment-lead-form',
            formName: leadData.formName || 'Assessment Lead Capture',
            questionAnswers: leadData.assessmentAnswers || [],
            magnetType: magnet.type,
            magnetTitle: magnet.title,
            rawInputs: leadData.assessmentAnswers || [],
            formType: "assessment_completion",
            timestamp: new Date().toISOString()
          }
        })
      });
      
      if (!response.ok) {
        let errorData: any = {};
        try {
          errorData = await response.json();
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
          errorData = { error: 'Failed to parse error response' };
        }
        throw new Error(`Failed to save lead: ${response.status} - ${errorData.error || errorData.details || 'Unknown error'}`);
      }
      
      console.log('✅ Lead saved successfully from assessment');
      
      // Notify AssessmentRenderer that lead was saved successfully
      if (onSubmit) {
        onSubmit(leadData.assessmentAnswers, leadData.calculatedResult);
      }
      
    } catch (error) {
      console.error('Error saving lead from assessment:', error);
      showNotification('error', 'Failed to save lead data. Please try again.');
    }
  };

  // Handle continue for gate-before access (contact info already provided)
  const handleGateBeforeContinue = async (assessmentData?: { answers: { [questionId: string]: string }; calculatedResult: any }) => {
    
    try {
      // Prepare question-answer pairs
      const questionAnswers: Array<{
        question: string;
        answer: any;
        questionType: string;
        options: string[];
      }> = [];
      
      if (magnet.type === "assessment" && assessmentData) {
        // For assessments with gate-before, use the assessment data
        const questions = magnet.assessmentConfig?.questions || [];
        questions.forEach((question: any) => {
          const answer = assessmentData.answers[question.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: question.question || 'Unknown Question',
              answer: answer,
              questionType: 'assessment',
              options: question.options?.map((opt: any) => opt.text) || []
            });
          }
        });
        
        // Also include the calculated result
        if (assessmentData.calculatedResult) {
          questionAnswers.push({
            question: 'Assessment Result',
            answer: JSON.stringify(assessmentData.calculatedResult),
            questionType: 'assessment_result',
            options: []
          });
        }
      } else if (magnet.type === "quiz" || magnet.type === "checklist") {
        // For quizzes/checklists, use questions array if available, otherwise fields
        const questions = (magnet as any).questions || magnet.fields || [];
        questions.forEach((question: any) => {
          const answer = values[question.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: question.question || question.label || 'Unknown Question',
              answer: answer,
              questionType: question.type || 'unknown',
              options: question.options || []
            });
          }
        });
      } else if (magnet.type === "document") {
        // For document magnets, only process file fields
        const fileFields = magnet.fields?.filter(field => field.type === "file") || [];
        fileFields.forEach((field: any) => {
          const answer = values[field.id];
          if (answer !== undefined && answer !== null) {
            questionAnswers.push({
              question: field.label || 'Document Upload',
              answer: answer,
              questionType: field.type || 'file',
              options: field.options || []
            });
          }
        });
      } else {
        // For other types, use fields array
        const fields = magnet.fields || [];
        fields.forEach((field: any) => {
          const answer = values[field.id];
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

      // Debug logging before API call
      console.log('handleGateBeforeContinue - Sending request data:', {
        magnetId: magnet.id || 'standalone-magnet',
        userId: magnet.userId || null,
        data: {
          inputs: storedContactInfo,
          contactInfo: storedContactInfo,
          formId: 'lead-form',
          formName: 'Lead Capture Form',
          questionAnswers: questionAnswers,
          magnetType: magnet.type,
          magnetTitle: magnet.title,
          rawInputs: {
            ...values,
            name: storedContactInfo.name,
            email: storedContactInfo.email,
            phone: storedContactInfo.phone,
            company: storedContactInfo.company
          },
          timestamp: new Date().toISOString()
        }
      });
      console.log('handleGateBeforeContinue - Question answers count:', questionAnswers.length);
      console.log('handleGateBeforeContinue - Values count:', Object.keys(values).length);

      // Save lead with both contact info AND responses (first time saving)
      let response: Response;
      try {
        // Use absolute URL to ensure it works with all environments
        const baseUrl = window.location.origin;
        console.log('handleGateBeforeContinue - Base URL for API call:', baseUrl);
        console.log('handleGateBeforeContinue - Full API URL:', `${baseUrl}/api/leads`);
        
        // Test if the API endpoint is reachable
        try {
          const testResponse = await fetch(`${baseUrl}/api/leads`, { method: 'OPTIONS' });
          console.log('handleGateBeforeContinue - API endpoint test response:', testResponse.status);
        } catch (testError) {
          console.error('handleGateBeforeContinue - API endpoint test failed:', testError);
        }
        
        // Check if we're in development mode
        console.log('handleGateBeforeContinue - Environment check:', {
          isLocalhost: baseUrl.includes('localhost'),
          isDev: process.env.NODE_ENV === 'development',
          userAgent: navigator.userAgent
        });
        
        // Create AbortController for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
        
        response = await fetch(`${baseUrl}/api/leads`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            magnetId: magnet.id || 'standalone-magnet',
            userId: magnet.userId || null, // Send null instead of 'anonymous-user' string
            data: {
              // Contact information from initial form (already saved)
              inputs: storedContactInfo,
              contactInfo: storedContactInfo,
              formId: 'lead-form',
              formName: 'Lead Capture Form',
              // User responses from magnet
              questionAnswers: questionAnswers,
              magnetType: magnet.type,
              magnetTitle: magnet.title,
              // Include assessment data if available
              assessmentData: assessmentData || null,
              rawInputs: {
                ...(assessmentData ? {} : values), // Use assessment data if available, otherwise values
                // Include contact info in rawInputs so it shows up in leads table
                name: storedContactInfo.name,
                email: storedContactInfo.email,
                phone: storedContactInfo.phone,
                company: storedContactInfo.company
              },
              formType: "lead_capture",
              timestamp: new Date().toISOString(),
              // Flag to indicate this is updating the lead with assessment data
              isUpdate: true,
              updateType: "assessment_completion",
              // Include email for lead lookup
              contactEmail: storedContactInfo.email
            }
          }),
          signal: controller.signal
        });
        
        // Clear timeout since request completed
        clearTimeout(timeoutId);
      } catch (fetchError) {
        console.error('handleGateBeforeContinue - Fetch error:', fetchError);
        if (fetchError instanceof Error && fetchError.name === 'AbortError') {
          throw new Error('Request timeout: The API call took too long to respond');
        }
        throw new Error(`Network error: ${fetchError instanceof Error ? fetchError.message : 'Unknown network error'}`);
      }

      console.log('handleGateBeforeContinue - Response status:', response.status);
      console.log('handleGateBeforeContinue - Response ok:', response.ok);

      if (response.ok) {
        // For non-calculator magnets, show success message
        if (magnet.type !== "calculator") {
          if (magnet.type === "checklist") {
            setSuccessMessage("🎉 Thank you! Your checklist responses have been saved. We'll review your progress and send you a detailed analysis within 24 hours.");
            // Reset checklist values after successful lead save
            setTimeout(() => {
              resetChecklistValues();
            }, 2000);
          } else if (magnet.type === "assessment") {
            setSuccessMessage("🎉 Perfect! Your assessment results and contact information have been saved. We'll be in touch soon!");
          } else if (magnet.type === "document") {
            setSuccessMessage("🎉 Perfect! Your document has been uploaded. We will see your document and will contact you again soon.");
          } else {
            setSuccessMessage("🎉 Brilliant! Your insights are being processed by our AI. We'll deliver personalized recommendations straight to your inbox within 24 hours.");
          }
        }
        
        // Reset values and result
        setValues({});
        setResult(null);
        setStoredContactInfo(null); // Clear stored contact info
      } else {
        // Get detailed error information
        let errorData: any = {};
        try {
          errorData = await response.json();
          console.error('handleGateBeforeContinue - Error response data:', errorData);
        } catch (parseError) {
          console.error('handleGateBeforeContinue - Failed to parse error response:', parseError);
          errorData = { error: 'Failed to parse error response' };
        }
        
        console.error('handleGateBeforeContinue - API Error Response:', errorData);
        console.error('handleGateBeforeContinue - Response status:', response.status);
        console.error('handleGateBeforeContinue - Response status text:', response.statusText);
        
        throw new Error(`Failed to save question-answers: ${response.status} - ${errorData.error || errorData.details || 'Unknown error'}`);
      }
    } catch (error) {
      console.error("Error saving question-answers:", error);
      showNotification('error', "We couldn't save your responses. Please try again or refresh the page.");
    } finally {

    }
  };

    // Handle lead form submission
  const handleLeadSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmittingLead(true);
    
    // Check email validation before proceeding
    const emailInput = e.currentTarget.querySelector('input[name="email"]') as HTMLInputElement;
    const email = emailInput.value;
    if (!validateEmail(email)) {
      setEmailValidation({ isValid: false, message: 'Please enter a valid email address' });
      return;
    }
    
    // Check if all questions are answered before allowing lead submission
    const allQuestionsAnswered = checkAllQuestionsAnswered();
    if (!allQuestionsAnswered) {
      const incompleteQuestions = getIncompleteQuestions();
      const questionLabels = incompleteQuestions.map((q: any) => q.question || q.label || 'Unknown Question').join(', ');
      showNotification('warning', `Please ${magnet.type === "document" ? "upload all files" : "answer all questions"} before proceeding.`);
      return;
    }
    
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
      
      if (magnet.type === "quiz" || magnet.type === "assessment" || magnet.type === "checklist") {
        // For quizzes/assessments/checklists, use questions array if available, otherwise fields
        const questions = (magnet as any).questions || magnet.fields || [];
        questions.forEach((question: any) => {
          const answer = values[question.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: question.question || question.label || 'Unknown Question',
              answer: answer,
              questionType: question.type || 'unknown',
              options: question.options || []
            });
          }
        });
      } else if (magnet.type === "document") {
        // For document magnets, only process file fields
        const fileFields = magnet.fields?.filter(field => field.type === "file") || [];
        fileFields.forEach((field: any) => {
          const answer = values[field.id];
          if (answer !== undefined && answer !== null) {
            questionAnswers.push({
              question: field.label || 'Document Upload',
              answer: answer,
              questionType: field.type || 'file',
              options: field.options || []
            });
          }
        });
      } else {
        // For other types, use fields array
        const fields = magnet.fields || [];
        fields.forEach((field: any) => {
          const answer = values[field.id];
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

      // Save lead to database
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          magnetId: magnet.id || 'standalone-magnet',
          userId: magnet.userId || null, // Send null instead of 'anonymous-user' string
          data: {
            questionAnswers: questionAnswers,
            contactInfo: contactInfo,
            magnetType: magnet.type,
            magnetTitle: magnet.title,
            rawInputs: values, // Keep raw inputs for backward compatibility
            formType: "lead_capture",
            timestamp: new Date().toISOString(),
            // Add flag to indicate this is initial contact info for gate-before
            isInitialContact: magnet.gatingStrategy?.type === "gate-before"
          }
        })
      });

      if (response.ok) {
        // Store contact info locally for gate-before assessments
        if (magnet.gatingStrategy?.type === "gate-before") {
          setStoredContactInfo(contactInfo);
          setShowLeadCapture(false);
          setSuccessMessage("✅ Contact information saved! Now complete the assessment to continue.");
        } else {
          // Close modal and show success message for other gating strategies
          setShowLeadCapture(false);
          setValues({});
          setResult(null);
          
          // For non-calculator magnets, show success notification
          if (magnet.type !== "calculator") {
            if (magnet.type === "checklist") {
              setSuccessMessage("🎉 Thank you! Your checklist responses have been saved. We'll review your progress and send you a detailed analysis within 24 hours.");
              // Reset checklist values after successful lead save for gate-output
              setTimeout(() => {
                resetChecklistValues();
              }, 2000);
            } else if (magnet.type === "document") {
              setSuccessMessage("🎯 Perfect! Your document has been uploaded. We will see your document and will contact you again soon.");
            } else {
              setSuccessMessage("🎯 Perfect! Your information has been captured. Our team will analyze your inputs and reach out with personalized insights within 24 hours.");
            }
          }
        }
      } else {
        throw new Error('Failed to save lead');
      }
    } catch (error) {
      console.error("Error saving lead:", error);
      showNotification('error', "We couldn't save your information. Please check your connection and try again.");
    } finally {
      setIsSubmittingLead(false);
    }
  };

  // Remove handleSubmit function since we don't need it anymore

  // If "Gate Before Access" is active and not unlocked, show only the lead form
  if (isMagnetGated() && magnet.gatingStrategy?.type === "gate-before" && isGated) {
    return (
      <div className="max-w-4xl mx-auto">
        {/* Notification Component */}
        {notification && (
          <div className={`fixed top-4 right-4 z-50 max-w-md p-4 rounded-lg shadow-lg transition-all duration-300 ${
            notification.type === 'success' ? 'bg-green-500 text-white' :
            notification.type === 'error' ? 'bg-red-500 text-white' :
            'bg-yellow-500 text-white'
          }`}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center mb-2">
                  <span className="text-lg mr-2">
                    {notification.type === 'success' ? '✅' : 
                     notification.type === 'error' ? '❌' : '⚠️'}
                  </span>
                  <span className="font-semibold capitalize">
                    {notification.type === 'success' ? 'Success' : 
                     notification.type === 'error' ? 'Error' : 'Warning'}
                  </span>
                </div>
                <p className="text-sm whitespace-pre-line">{notification.message}</p>
              </div>
              <button
                onClick={() => setNotification(null)}
                className="ml-4 text-white hover:text-gray-200 transition-colors"
              >
                ✕
              </button>
            </div>
          </div>
        )}
        
        <div 
          className={`rounded-2xl shadow-theme-xs p-8 transition-colors duration-200 ${magnet.type === "document" ? "max-w-4xl mx-auto" : ""}`}
          style={{
            backgroundColor: styling.backgroundColor || '#ffffff',
            color: styling.textColor || '#111827',
            borderRadius: `${styling.borderRadius}px`,
            fontFamily: styling.fontFamily
          }}
        >
          <div className="text-center">
            <div className="text-4xl mb-4">🔒</div>
            <h2 className="text-xl font-semibold mb-2" style={{ color: styling.textColor }}>
              Get Access to This {magnet.type === "calculator" ? "Calculator" : magnet.type}
            </h2>
            <p className="text-sm mb-6" style={{ color: styling.textColor }}>
              Enter your information to access this valuable tool.
            </p>
            
            {getSelectedLeadForm() ? (
              <form onSubmit={handleLeadFormSubmit} className="space-y-4 max-w-md mx-auto">
                {getSelectedLeadForm()!.fields.map((field) => (
                  <div key={field.id}>
                    <label className="block text-sm font-medium mb-1" style={{ color: styling.textColor }}>
                      {field.label}
                      {field.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    <input
                      type={field.type}
                      value={leadFormData[field.id] || ""}
                      onChange={(e) => setLeadFormData({
                        ...leadFormData,
                        [field.id]: e.target.value
                      })}
                      placeholder={field.placeholder}
                      required={field.required}
                      className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-opacity-50 outline-none transition-all"
                      style={{
                        borderColor: styling.primaryColor,
                        backgroundColor: styling.backgroundColor,
                        color: styling.textColor
                      }}
                    />
                  </div>
                ))}
                <button
                  type="submit"
                  disabled={isSubmittingGating}
                  className={`w-full px-4 py-2 text-white rounded-lg font-medium transition-all ${
                    isSubmittingGating 
                      ? 'bg-gray-400 cursor-not-allowed' 
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                  style={{ 
                    backgroundColor: isSubmittingGating ? '#9CA3AF' : styling.primaryColor 
                  }}
                >
                  {isSubmittingGating ? (
                    <>
                      <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    `Access ${magnet.type === "calculator" ? "Calculator" : magnet.type}`
                  )}
                </button>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  We respect your privacy. Unsubscribe at any time.
                </p>
              </form>
            ) : (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  Lead capture form not configured. Please contact the administrator.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Normal magnet display (when not gated or after unlocking)
  return (
    <div className="max-w-6xl mx-auto">
      {/* Notification Component */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 max-w-md p-4 rounded-lg shadow-lg transition-all duration-300 ${
          notification.type === 'success' ? 'bg-green-500 text-white' :
          notification.type === 'error' ? 'bg-red-500 text-white' :
          'bg-yellow-500 text-white'
        }`}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center mb-2">
                <span className="text-lg mr-2">
                  {notification.type === 'success' ? '✅' : 
                   notification.type === 'error' ? '❌' : '⚠️'}
                </span>
                <span className="font-semibold capitalize">
                  {notification.type === 'success' ? 'Success' : 
                   notification.type === 'error' ? 'Error' : 'Warning'}
                </span>
              </div>
              <p className="text-sm whitespace-pre-line">{notification.message}</p>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="ml-4 text-white hover:text-gray-200 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      
      <div className={`grid gap-8 ${magnet.type === "document" || magnet.type === "quiz" || magnet.type === "assessment" || magnet.type === "multistep-form" ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2"}`}>
        {/* Left Column - Input Fields */}
        <div
          className={`bg-white dark:bg-gray-900 rounded-2xl shadow-theme-xs p-8 ${magnet.type === "document" || magnet.type === "quiz" || magnet.type === "assessment" || magnet.type === "multistep-form" ? "max-w-4xl mx-auto" : ""}`}
          style={{
            backgroundColor: styling.backgroundColor,
            borderRadius: `${styling.borderRadius}px`,
            fontFamily: styling.fontFamily
          }}
        >
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2" style={{ color: styling.textColor }}>
              {magnet.title}
            </h1>
           
          </div>

          <div className="space-y-6">
            {/* For document magnets, show document preview instead of fields */}
            {magnet.type === "document" && (() => {
              // Debug logging
              console.log("🔍 Document Magnet Debug:", {
                magnetType: magnet.type,
                hasDocumentData: !!magnet.documentData,
                hasContentDocumentData: !!(magnet as any).content?.documentData,
                documentData: magnet.documentData,
                contentDocumentData: (magnet as any).content?.documentData,
                fullMagnet: magnet
              });
              
              // Try to get document data from different possible locations
              const docData = magnet.documentData || (magnet as any).content?.documentData || (magnet as any).documentData;
              
              return docData ? (
                <div className="text-center space-y-6">
                  {/* Document Preview */}
                  <div 
                    className="p-6 rounded-lg border-2 border-dashed transition-colors duration-200"
                    style={{
                      backgroundColor: styling.backgroundColor || '#f9fafb',
                      borderColor: styling.borderColor || '#d1d5db',
                      color: styling.textColor || '#111827'
                    }}
                  >
                    <div className="text-4xl mb-4">📄</div>
                    <h3 className="text-xl font-semibold mb-2" style={{ color: styling.textColor }}>
                      {magnet.title || 'Document Title'}
                    </h3>
                    <p className="text-sm opacity-70 mb-4" style={{ color: styling.textColor }}>
                      {magnet.description || 'Document description will appear here'}
                    </p>
                    <div className="flex items-center justify-center gap-2 text-xs opacity-60 mb-4" style={{ color: styling.textColor }}>
                      <span>📎 {docData.file?.name || 'Document'}</span>
                      <span>•</span>
                      <span>{docData.file ? (docData.file.size / 1024 / 1024).toFixed(2) : '0'} MB</span>
                    </div>
                    
                    {/* Download Button */}
                    <button
                      onClick={() => {
                        // Check if magnet is published first
                        const isInTemplatePage = window.location.pathname.includes('/magnet/');
                        const isPublished = !isInTemplatePage && magnet.id && magnet.id.length > 20;
                        
                        if (!isPublished) {
                          showNotification('warning', 'Please publish your magnet first before downloading. Click the "Publish" button to save it to My Magnets.');
                          return;
                        }
                        
                        // For gate-output, show the lead form
                        if (magnet.gatingStrategy?.type === "gate-output") {
                          setShowLeadForm(true);
                        } else if (magnet.gatingStrategy?.type === "gate-before") {
                          // For gate-before, download immediately since user already provided info
                          if (docData?.file?.data) {
                            const link = document.createElement('a');
                            link.href = docData.file.data;
                            link.download = docData.file.name || 'document';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }
                        } else {
                          // For no-gate, download directly
                          if (docData?.file?.data) {
                            const link = document.createElement('a');
                            link.href = docData.file.data;
                            link.download = docData.file.name || 'document';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }
                        }
                      }}
                      className="px-6 py-3 font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
                      style={{ 
                        backgroundColor: styling.primaryColor || '#2563eb',
                        color: styling.buttonTextColor || '#ffffff'
                      }}
                    >
                      📥 Download Document
                    </button>
                  </div>
                  
                  {/* Lead Capture Form for Gate-Output Only */}
                  {showLeadForm && magnet.gatingStrategy?.type === "gate-output" && (() => {
                    const selectedForm = magnet.leadForms?.find(form => form.id === magnet.gatingStrategy!.leadFormId);
                    
                    if (!selectedForm) {
                      return (
                        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                          <p className="text-red-800 dark:text-red-200 text-sm">
                            Lead capture form not configured. Please contact the administrator.
                          </p>
                        </div>
                      );
                    }
                    
                    return (
                      <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                        <h3 className="text-lg font-semibold mb-4" style={{ color: styling.textColor }}>
                          Please provide your information to download
                        </h3>
                        
                        <form onSubmit={async (e) => {
                          e.preventDefault();
                          if (isFormValid()) {
                            try {
                              console.log("🔍 Document form submission - saving lead directly to database");
                              
                              // Save lead directly to database for documents
                              const response = await fetch("/api/leads", {
                                method: "POST",
                                headers: {
                                  "Content-Type": "application/json",
                                },
                                body: JSON.stringify({
                                  magnetId: magnet.id || 'standalone-document',
                                  userId: magnet.userId || null,
                                  data: {
                                    inputs: formValues,
                                    contactInfo: formValues,
                                    formId: selectedForm.id,
                                    formName: selectedForm.name,
                                    questionAnswers: [{
                                      question: 'Document Access',
                                      answer: 'User requested document download',
                                      questionType: 'text',
                                      options: []
                                    }],
                                    magnetType: magnet.type,
                                    magnetTitle: magnet.title,
                                    rawInputs: formValues,
                                    formType: "document_download",
                                    timestamp: new Date().toISOString()
                                  }
                                })
                              });
                              
                              if (!response.ok) {
                                let errorData: any = {};
                                try {
                                  errorData = await response.json();
                                } catch (parseError) {
                                  console.error('Failed to parse error response:', parseError);
                                  errorData = { error: 'Failed to parse error response' };
                                }
                                throw new Error(`Failed to save lead: ${response.status} - ${errorData.error || errorData.details || 'Unknown error'}`);
                              }
                              
                              console.log("✅ Document lead saved successfully to database");
                              
                              // Download document
                              if (docData?.file?.data) {
                                const link = document.createElement('a');
                                link.href = docData.file.data;
                                link.download = docData.file.name || 'document';
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              }
                              
                              // Reset form and hide
                              setShowLeadForm(false);
                              setFormValues({});
                              setFormErrors({});
                              
                              // No success notification needed - lead is saved silently
                              
                            } catch (error) {
                              console.error("❌ Error in document magnet form submission:", error);
                              showNotification('error', '❌ Error saving lead data. Please try again.');
                            }
                          }
                        }}>
                          <div className="space-y-4">
                            {selectedForm.fields.map((field) => (
                              <div key={field.id}>
                                <label className="block text-sm font-medium mb-2" style={{ color: styling.textColor }}>
                                  {field.label} {field.required && <span className="text-red-500">*</span>}
                                </label>
                                <input
                                  type={field.type === 'email' ? 'email' : 'text'}
                                  value={formValues[field.id] || ''}
                                  onChange={(e) => handleInputChange(field.id, e.target.value)}
                                  className={`w-full px-3 py-2 border rounded-lg transition-colors duration-200 ${
                                    formErrors[field.id] 
                                      ? 'border-red-300 focus:border-red-500 focus:ring-red-200' 
                                      : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
                                  }`}
                                  style={{
                                    backgroundColor: styling.backgroundColor || '#ffffff',
                                    color: styling.textColor || '#111827'
                                  }}
                                  required={field.required}
                                />
                                {formErrors[field.id] && (
                                  <p className="text-red-500 text-xs mt-1">{formErrors[field.id]}</p>
                                )}
                              </div>
                            ))}
                          </div>
                          
                          <div className="flex gap-3 mt-6">
                            <button
                              type="submit"
                              disabled={!isFormValid()}
                              className="px-6 py-2 font-semibold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                              style={{
                                backgroundColor: isFormValid() ? (styling.primaryColor || '#2563eb') : '#9ca3af',
                                color: styling.buttonTextColor || '#ffffff'
                              }}
                            >
                              OK
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowLeadForm(false);
                                setFormValues({});
                                setFormErrors({});
                              }}
                              className="px-6 py-2 font-semibold rounded-lg border transition-colors duration-200"
                              style={{
                                borderColor: styling.borderColor || '#d1d5db',
                                color: styling.textColor || '#111827'
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                // Fallback when no document data is found
                <div className="text-center space-y-6">
                  <div 
                    className="p-6 rounded-lg border-2 border-dashed transition-colors duration-200"
                    style={{
                      backgroundColor: styling.backgroundColor ? `${styling.backgroundColor}20` : '#fef2f2',
                      borderColor: styling.borderColor || '#fecaca',
                      color: styling.textColor || '#dc2626'
                    }}
                  >
                    <div className="text-4xl mb-4">⚠️</div>
                    <h3 className="text-xl font-semibold mb-2">
                      Document Data Not Found
                    </h3>
                    <p className="text-sm mb-4 opacity-80">
                      This document magnet was created but the document data is missing. Please contact the administrator.
                    </p>
                    <div className="text-xs opacity-60">
                      <p>Debug Info:</p>
                      <p>Magnet Type: {magnet.type}</p>
                      <p>Has documentData: {!!magnet.documentData}</p>
                      <p>Has content.documentData: {!!(magnet as any).content?.documentData}</p>
                    </div>
                  </div>
                </div>
              );
            })()}
            
            {/* Quiz Rendering */}
            {magnet.type === "quiz" && magnet.quizConfig && (
              <div className="max-w-4xl mx-auto">
                {/* Always show the quiz first - QuizRenderer will handle gating internally */}
                <QuizRenderer
                  config={magnet.quizConfig}
                  onComplete={(submission: QuizSubmission) => {
                    console.log('Quiz completed:', submission);
                    // Handle quiz completion - save lead with quiz results
                    if (onSubmit) {
                      onSubmit(submission, submission.calculatedResult);
                    }
                  }}
                  styling={{
                    primaryColor: styling.primaryColor,
                    backgroundColor: styling.backgroundColor,
                    textColor: styling.textColor,
                    buttonTextColor: styling.buttonTextColor
                  }}
                  gatingStrategy={magnet.gatingStrategy}
                  leadForms={magnet.leadForms}
                  onLeadCapture={handleLeadCaptureFromQuiz}
                />
              </div>
            )}
            
            {/* Assessment Rendering */}
            {magnet.type === "assessment" && magnet.assessmentConfig && (
              <div className="max-w-4xl mx-auto">
                {/* Always show the assessment first - AssessmentRenderer will handle gating internally */}
                <AssessmentRenderer
                  config={magnet.assessmentConfig}
                  onComplete={(submission: AssessmentSubmission) => {
                    console.log('Assessment completed:', submission);
                    // Handle assessment completion - save lead with assessment results
                    if (onSubmit) {
                      onSubmit(submission, submission);
                    }
                  }}
                  styling={{
                    primaryColor: styling.primaryColor,
                    backgroundColor: styling.backgroundColor,
                    textColor: styling.textColor,
                    buttonTextColor: styling.buttonTextColor
                  }}
                  gatingStrategy={magnet.gatingStrategy}
                  leadForms={magnet.leadForms}
                  onLeadCapture={handleLeadCaptureFromAssessment}
                  onGateBeforeContinue={handleGateBeforeContinue}
                />
              </div>
            )}
            
            {/* Multi-Step Form Rendering */}
            {magnet.type === "multistep-form" && magnet.multiStepFormConfig && (
              <div className="max-w-4xl mx-auto">
                <MultiStepFormRenderer
                  config={magnet.multiStepFormConfig}
                  onComplete={async (responses: MultiStepFormResponse[]) => {
                    console.log('Multi-step form completed:', responses);
                    
                    // Extract contact information from responses
                    const contactInfo: any = {};
                    const allResponses = responses.map(response => ({
                      ...response,
                      stepTitle: response.stepTitle,
                      fieldLabel: response.fieldLabel,
                      fieldType: response.fieldType
                    }));
                    
                    // Identify contact fields
                    responses.forEach(response => {
                      if (response.fieldType === 'email') contactInfo.email = response.value;
                      if (response.fieldType === 'name') contactInfo.name = response.value;
                      if (response.fieldType === 'phone') contactInfo.phone = response.value;
                      if (response.fieldLabel.toLowerCase().includes('company')) contactInfo.company = response.value;
                    });
                    
                    // Create lead submission data
                    const leadData = {
                      inputs: contactInfo,
                      formType: "multistep-form",
                      magnetType: magnet.type,
                      magnetTitle: magnet.title,
                      timestamp: new Date().toISOString(),
                      multiStepResponses: allResponses,
                      totalSteps: magnet.multiStepFormConfig?.steps?.length || 0,
                      completedSteps: allResponses.length
                    };
                    
                    console.log('🎯 Multi-step form lead data:', leadData);
                    console.log('🎯 All responses:', allResponses);
                    console.log('🎯 Magnet ID being used:', magnet.id);
                    console.log('🎯 Magnet type:', magnet.type);
                    
                    if (onSubmit) {
                      console.log('🔍 MagnetRenderer calling onSubmit with:', { leadData, allResponses });
                      onSubmit(leadData, allResponses);
                    } else {
                      console.log('⚠️ MagnetRenderer: onSubmit callback not provided');
                    }
                  }}
                  styling={{
                    primaryColor: styling.primaryColor,
                    backgroundColor: styling.backgroundColor,
                    textColor: styling.textColor,
                    buttonTextColor: styling.buttonTextColor
                  }}
                />
              </div>
            )}
            
            {magnet.type !== "document" && magnet.type !== "quiz" && magnet.type !== "assessment" && magnet.type !== "multistep-form" && (
              magnet.fields && magnet.fields.length > 0 ? (
                magnet.fields.map((field) => (
              <div key={field.id}>
                <label className="block text-sm font-medium mb-2" style={{ color: styling.textColor }}>
                  {field.label}
                  {field.unit && <span className="opacity-60 ml-1">({field.unit})</span>}
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                </label>
                {field.description && (
                  <p className="text-xs opacity-60 mb-3" style={{ color: styling.textColor }}>
                    {field.description}
                  </p>
                )}
                
                {field.type === "number" && (
                  <input
                    type="number"
                    value={values[field.id] || ""}
                    onChange={(e) => setValues({
                      ...values,
                      [field.id]: parseFloat(e.target.value) || 0
                    })}
                    placeholder={field.placeholder}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    required={field.required}
                    className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-opacity-50 outline-none transition-all"
                    style={{
                      borderColor: styling.primaryColor,
                      backgroundColor: styling.backgroundColor,
                      color: styling.textColor
                    }}
                  />
                )}
                
                {field.type === "text" && (
                  <input
                    type="text"
                    value={values[field.id] || ""}
                    onChange={(e) => setValues({
                      ...values,
                      [field.id]: e.target.value
                    })}
                    placeholder={field.placeholder}
                    required={field.required}
                    className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-opacity-50 outline-none transition-all"
                    style={{
                      borderColor: styling.primaryColor,
                      backgroundColor: styling.backgroundColor,
                      color: styling.textColor
                    }}
                  />
                )}
                
                {field.type === "select" && (
                  <select
                    value={values[field.id] || ""}
                    onChange={(e) => setValues({
                      ...values,
                      [field.id]: e.target.value
                    })}
                    required={field.required}
                    className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-opacity-50 outline-none transition-all"
                    style={{
                      borderColor: styling.primaryColor,
                      backgroundColor: styling.backgroundColor,
                      color: styling.textColor
                    }}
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
                          checked={values[field.id] === option}
                          onChange={(e) => setValues({
                            ...values,
                            [field.id]: e.target.value
                          })}
                          required={field.required}
                          className="rounded-full border-gray-300 focus:ring-2 focus:ring-opacity-50"
                          style={{ accentColor: styling.primaryColor }}
                        />
                        <label className="ml-2 text-sm" style={{ color: styling.textColor }}>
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
                          checked={values[field.id]?.includes?.(option) || false}
                          onChange={(e) => {
                            const currentValues = values[field.id] || [];
                            const newValues = e.target.checked 
                              ? [...currentValues, option]
                              : currentValues.filter((v: any) => v !== option);
                            setValues({
                              ...values,
                              [field.id]: newValues
                            });
                          }}
                          className="rounded border-2 focus:ring-2 focus:ring-opacity-50"
                          style={{
                            borderColor: magnet.styling.primaryColor,
                            accentColor: magnet.styling.primaryColor
                          }}
                        />
                        <label className="ml-3 text-sm" style={{ color: magnet.styling.textColor }}>
                          {option}
                        </label>
                      </div>
                    ))}
                  </div>
                )}
                
                {field.type === "file" && (
                  <div className="space-y-3">
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.gif"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          // Convert file to base64 for storage
                          const reader = new FileReader();
                          reader.onload = () => {
                            const base64Data = reader.result as string;
                            setValues({
                              ...values,
                              [field.id]: {
                                name: file.name,
                                size: file.size,
                                type: file.type,
                                lastModified: file.lastModified,
                                data: base64Data // Store actual file content
                              }
                            });
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      required={field.required}
                      className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-opacity-50 outline-none transition-all file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-500 file:text-white hover:file:bg-brand-600"
                      style={{
                        borderColor: styling.primaryColor,
                        backgroundColor: styling.backgroundColor,
                        color: styling.textColor
                      }}
                    />
                    {values[field.id] && (
                      <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                        <span className="text-green-600 dark:text-green-400">✅</span>
                        <div className="flex-1">
                          <div className="font-medium text-green-800 dark:text-green-200 text-sm">
                            {values[field.id].name}
                          </div>
                          <div className="text-green-600 dark:text-green-400 text-xs">
                            {(values[field.id].size / 1024 / 1024).toFixed(2)} MB
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setValues({
                            ...values,
                            [field.id]: undefined
                          })}
                          className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-200"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                )}
                
                {field.type === "slider" && (
                  <div>
                    <div className="flex justify-between text-sm mb-2 opacity-60" style={{ color: magnet.styling.textColor }}>
                      <span>{field.min || 0}</span>
                      <span className="font-medium">{values[field.id] || field.min || 0}</span>
                      <span>{field.max || 100}</span>
                    </div>
                    <input
                      type="range"
                      min={field.min || 0}
                      max={field.max || 100}
                      step={field.step || 1}
                      value={values[field.id] || field.min || 0}
                      onChange={(e) => setValues({
                        ...values,
                        [field.id]: parseFloat(e.target.value)
                      })}
                      className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                      style={{
                        background: `linear-gradient(to right, ${styling.primaryColor} 0%, ${styling.primaryColor} ${((values[field.id] || field.min || 0) - (field.min || 0)) / ((field.max || 100) - (field.min || 0)) * 100}%, ${styling.secondaryColor} ${((values[field.id] || field.min || 0) - (field.min || 0)) / ((field.max || 100) - (field.min || 0)) * 100}%, ${styling.secondaryColor} 100%)`,
                        accentColor: styling.primaryColor
                      }}
                    />
                  </div>
                )}
              </div>
            ))
            ) : (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <div className="text-4xl mb-2">📝</div>
                <p className="text-sm">No fields configured yet. Use the Customize panel to add content.</p>
              </div>
            )
            )}
          </div>
        </div>

        {/* Right Panel - Results - Hidden for Quiz, Assessment, Document, and Multi-Step Form Magnets */}
        {magnet.type !== "document" && magnet.type !== "quiz" && magnet.type !== "assessment" && magnet.type !== "multistep-form" && (
        <div className="space-y-6">
          {/* Gate Output - Show lead form even when result is null */}
          {isMagnetGated() && magnet.gatingStrategy?.type === "gate-output" && isGated ? (
            <div 
              className="rounded-2xl p-8 text-white shadow-theme-xs relative"
              style={{
                backgroundColor: styling.resultBackgroundColor,
                borderRadius: `${styling.borderRadius}px`
              }}
            >
              <div className="text-center">
                <div className="text-6xl mb-4">🔒</div>
                <h3 className="text-2xl font-bold mb-2">
                  Unlock Your Results
                </h3>
                <p className="text-sm opacity-90 mb-6">
                  Enter your information to see your personalized results.
                </p>
                
                {getSelectedLeadForm() ? (
                  <form onSubmit={handleLeadFormSubmit} className="space-y-4 max-w-md mx-auto">
                    {getSelectedLeadForm()!.fields.map((field) => (
                      <div key={field.id}>
                        <label className="block text-sm font-medium mb-1">
                          {field.label}
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        <input
                          type={field.type}
                          value={leadFormData[field.id] || ""}
                          onChange={(e) => setLeadFormData({
                            ...leadFormData,
                            [field.id]: e.target.value
                          })}
                          placeholder={field.placeholder}
                          required={field.required}
                          className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-opacity-50 outline-none transition-all"
                          style={{
                            borderColor: styling.primaryColor,
                            backgroundColor: styling.backgroundColor,
                            color: styling.textColor
                          }}
                        />
                      </div>
                    ))}
                    <button
                      type="submit"
                      className="w-full px-6 py-3 font-semibold rounded-lg transition-all duration-200 text-white shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95 mb-4 mt-2"
                      style={{ 
                        backgroundColor: "rgb(31, 41, 55)",
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      🔓 Unlock Results
                    </button>
                  </form>
                ) : (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      Lead capture form not configured. Please contact the administrator.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div 
              className="rounded-2xl p-8 text-white shadow-theme-xs relative"
              style={{
                backgroundColor: styling.resultBackgroundColor,
                borderRadius: `${styling.borderRadius}px`
              }}
            >
              {/* Result Section or Success Message */}
              {successMessage ? (
                /* Show success message when lead is saved */
                <div className="text-center mb-6 mt-6">
                  <div className="text-6xl mb-4">🎉</div>
                  <h3 className="text-2xl font-bold mb-2 text-white">
                    Success!
                  </h3>
                  <p className="text-sm opacity-90 text-white mb-4">
                    {successMessage}
                  </p>
                </div>
              ) : (result !== null && result !== 0) && (magnet.gatingStrategy?.type !== "gate-output" || magnet.type === "calculator") ? (
                /* Show full results when unlocked or no gating, or for calculator magnets even with gate-output */
                <div className="text-center mb-6 mt-6">
                  <h3 className="text-2xl font-bold mb-2">
                    {(() => {
                      const type = magnet.type as string;
                      switch (type) {
                        case "calculator": return "Total Result";
                        case "checklist": return "Progress Summary";
                        case "assessment": return "Assessment Result";
                        case "document": return "Document Generated";
                        case "multistep-form": return "Form Completed";
                        default: return "Your Result";
                      }
                    })()}
                  </h3>
                  <div className="text-4xl font-bold mb-2">
                    {typeof result === 'number' ? result.toFixed(2) : result}
                    {magnet.logic[0]?.resultUnit && magnet.type === "calculator" && (
                      <span className="text-2xl font-normal ml-2 opacity-90">
                        {magnet.logic[0].resultUnit}
                      </span>
                    )}
                  </div>
                  {magnet.logic[0]?.resultDescription && (
                    <p className="text-sm opacity-90">
                      {magnet.logic[0].resultDescription}
                    </p>
                  )}
                </div>
              ) : (
                // Show success message for gate-output magnets (except calculators), otherwise show placeholder
                successMessage && magnet.gatingStrategy?.type === "gate-output" && magnet.type !== "calculator" ? (
                  <div className="text-center mb-6">
                    <div className="text-6xl mb-4">🎯</div>
                    <h3 className="text-xl font-semibold mb-2 text-white">
                      Perfect! Your information has been captured.
                    </h3>
                    <p className="text-sm opacity-90 text-white">
                      Our team will analyze your inputs and reach out with personalized insights within 24 hours.
                    </p>
                  </div>
                ) : (
                  <div className="text-center mb-6">
                    <div className="text-6xl mb-4">
                      {(() => {
                        const type = magnet.type as string;
                        switch (type) {
                          case "calculator": return "🧮";
                          case "checklist": return "✅";
                          case "assessment": return "📊";
                          case "document": return "📄";
                          case "multistep-form": return "📋";
                          default: return "⚡";
                        }
                      })()}
                    </div>
                    <h3 className="text-xl font-semibold mb-2">
                      {(() => {
                        const type = magnet.type as string;
                        switch (type) {
                          case "calculator": return "Ready to Calculate";
                          case "checklist": return "Ready to Start Checklist";
                          case "document": return "Ready to Generate Document";
                          case "multistep-form": return "Ready to Complete Form";
                          default: return "Ready to Get Started";
                        }
                      })()}
                    </h3>
                    <p className="text-sm opacity-90">
                      Fill in the details on the left to see your results here automatically.
                    </p>
                  </div>
                )
              )}

              {/* Input Summary - Show whenever there are values */}
              {Object.keys(values).length > 0 && (
                <div className="mb-6">
                  <h4 className="text-lg font-semibold mb-4 text-white">Your Inputs</h4>
                  {Object.entries(values).map(([key, value]) => {
                    const field = magnet.fields?.find(f => f.id === key);
                    if (field && typeof value === 'number' && value > 0) {
                      return (
                        <div key={key} className="flex justify-between items-center py-2">
                          <span className="text-sm opacity-75 text-white">{field.label}</span>
                          <span className="text-sm opacity-90 text-white">
                            {value}{field.unit && ` ${field.unit}`}
                          </span>
                        </div>
                      );
                    }
                    if (field && Array.isArray(value) && value.length > 0) {
                      return (
                        <div key={key} className="flex justify-between items-center py-1">
                          <span className="text-sm opacity-75 text-white">{field.label}</span>
                          <span className="text-sm opacity-90 text-white">
                            {value.length} selected
                          </span>
                        </div>
                      );
                    }
                    if (field && typeof value === 'string' && value.trim() !== '') {
                      return (
                        <div key={key} className="flex justify-between items-center py-1">
                          <span className="text-sm opacity-75 text-white">{field.label}</span>
                          <span className="text-sm opacity-90 text-white">
                            {value}
                          </span>
                        </div>
                      );
                    }
                    if (field && field.type === 'file' && value && typeof value === 'object' && value.name) {
                      return (
                        <div key={key} className="flex justify-between items-center py-1">
                          <span className="text-sm opacity-75 text-white">{field.label}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-sm opacity-90 text-white">
                              📄 {value.name}
                            </span>
                            <span className="text-xs opacity-75 text-white">
                              ({(value.size / 1024 / 1024).toFixed(2)} MB)
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              )}

                            {/* Call to Action - Show when there's a result (including 0) and no success message, but not for calculators or assessments */}
              {result !== null && !successMessage && magnet.type === "checklist" && (
                <div className="text-center">
                  {/* Progress indicator */}
                  {(() => {
                    const fieldsToCount = magnet.fields;
                    
                    const totalQuestions = (fieldsToCount || []).length;
                    
                    const answeredQuestions = Object.keys(values).filter(key => {
                      const value = values[key];
                      if (Array.isArray(value)) return value.length > 0;
                      return value !== undefined && value !== null && value !== '' && value !== 0;
                    }).length;
                    
                    const progress = totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;
                    
                    return (
                      <div className="mb-4">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-white opacity-75">
                              Progress: {answeredQuestions}/{totalQuestions} questions
                          </span>
                          <span className="text-sm text-white opacity-75">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-2">
                          <div 
                            className="bg-green-500 h-2 rounded-full transition-all duration-300" 
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                        {progress < 100 && (
                          <p className="text-xs text-yellow-300 mt-2 opacity-90">
                              ⚠️ Complete all questions to proceed
                          </p>
                        )}
                        {progress === 100 && (
                          <>
                            {magnet.gatingStrategy?.type === "gate-before" && storedContactInfo && (
                              <p className="text-xs text-green-300 mt-2 opacity-90">
                                ✅ All questions completed! Your responses will be saved automatically.
                              </p>
                            )}
                            {magnet.gatingStrategy?.type === "gate-output" && (
                              <p className="text-xs text-blue-300 mt-2 opacity-90">
                                ✅ All questions completed! Use the form on the right to see your results.
                              </p>
                            )}
                            {(!magnet.gatingStrategy?.type || magnet.gatingStrategy.type === "no-gate") && (
                              <p className="text-xs text-green-300 mt-2 opacity-90">
                                ✅ All questions completed! You can view your results below.
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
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
                We'll analyze your input and get back to you with personalized insights.
              </p>
            </div>
            
            <form onSubmit={handleLeadSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  name="name"
                  type="text"
                  required
                  className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm bg-white dark:bg-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 outline-none text-gray-800 dark:text-white"
                  placeholder="Enter your full name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email Address <span className="text-red-500">*</span>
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
                      ? 'border-gray-200 dark:border-gray-800 focus:border-blue-500 focus:ring-blue-100 dark:focus:ring-blue-900' 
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
                  className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm bg-white dark:bg-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 outline-none text-gray-800 dark:text-white"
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
                  className="w-full rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm bg-white dark:bg-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 outline-none text-gray-800 dark:text-white"
                  placeholder="Enter your company name (optional)"
                />
              </div>
              
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowLeadCapture(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingLead}
                  className={`flex-1 px-4 py-2 text-white rounded-lg transition-colors ${
                    isSubmittingLead 
                      ? 'bg-gray-400 cursor-not-allowed' 
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {isSubmittingLead ? (
                    <>
                      <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    'Submit & Get Results'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


    </div>
  );
} 