export interface MultiStepFormField {
  id: string;
  type: "text" | "email" | "phone" | "name" | "select" | "radio" | "checkbox" | "textarea" | "number" | "url" | "date";
  label: string;
  placeholder?: string;
  required: boolean;
  description?: string;
  options?: string[]; // For select, radio, checkbox
  validation?: {
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    min?: number;
    max?: number;
  };
  conditional?: {
    dependsOn: string; // Field ID this depends on
    value: any; // Value that triggers this field
    operator: "equals" | "not_equals" | "contains" | "greater_than" | "less_than";
  };
}

export interface MultiStepFormStep {
  id: string;
  order: number;
  title: string;
  description?: string;
  fields: MultiStepFormField[];
}

export interface MultiStepFormConfig {
  steps: MultiStepFormStep[];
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
}

export interface MultiStepFormResponse {
  stepId: string;
  fieldId: string;
  value: string | string[] | number;
  stepTitle: string;
  fieldLabel: string;
  fieldType: string;
  timestamp: string;
}

export interface MultiStepFormSubmission {
  id: string;
  magnetId: string;
  userId?: string; // form owner
  leadData: {
    contactInfo: {
      name?: string;
      email?: string;
      phone?: string;
      company?: string;
      [key: string]: any;
    };
    responses: MultiStepFormResponse[];
    completionTime: string;
    totalSteps: number;
    completedSteps: number;
    formType: "multistep-form";
    magnetType: string;
    magnetTitle: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface MultiStepFormMagnet {
  id: string;
  title: string;
  description?: string;
  type: 'multistep-form';
  config: MultiStepFormConfig;
  gatingStrategy?: {
    type: "no-gate"; // Multi-step forms don't need gating
  };
  leadForms?: any[];
} 