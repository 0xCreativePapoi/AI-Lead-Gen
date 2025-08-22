"use client";

import React from "react";
import Button from "@/components/ui/button/Button";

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

interface GatingStrategyProps {
  gatingStrategy: GatingStrategy;
  onGatingStrategyChange: (strategy: GatingStrategy) => void;
  leadForms: LeadForm[];
  onLeadFormChange: (formId: string) => void;
  magnetType?: "calculator" | "quiz" | "checklist" | "assessment" | "document";
}

const gatingOptions = [
  {
    id: "no-gate",
    title: "No Gate",
    description: "Free access, no email required",
    icon: "🔓"
  },
  {
    id: "gate-before",
    title: "Gate Before Access",
    description: "Require email before using the tool",
    icon: "🔒"
  },
  {
    id: "gate-output",
    title: "Gate Output",
    description: "Blur results until email is provided",
    icon: "👁️"
  }
];

export default function GatingStrategy({
  gatingStrategy,
  onGatingStrategyChange,
  leadForms,
  onLeadFormChange,
  magnetType
}: GatingStrategyProps) {
  // Filter gating options based on magnet type
  const filteredGatingOptions = magnetType === "document" 
    ? gatingOptions.filter(option => option.id === "no-gate" || option.id === "gate-before") // For documents, show "no-gate" and "gate-before" only
    : gatingOptions;

  const handleStrategyChange = (strategyType: GatingStrategy["type"]) => {
    onGatingStrategyChange({
      type: strategyType,
      leadFormId: strategyType === "no-gate" ? undefined : gatingStrategy.leadFormId,
      ctaText: gatingStrategy.ctaText
    });
  };

  const handleLeadFormChange = (formId: string) => {
    onLeadFormChange(formId);
    onGatingStrategyChange({
      ...gatingStrategy,
      leadFormId: formId
    });
  };

  const selectedLeadForm = leadForms.find(form => form.id === gatingStrategy.leadFormId);

  return (
    <div className="space-y-6">
      {/* Lead Gating Section */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
          Lead Gating
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          {magnetType === "document" 
            ? "Configure how you want to capture leads before document download"
            : "Configure how you want to capture leads"
          }
        </p>
        
        <div className="space-y-3">
          {filteredGatingOptions.map((option) => (
            <div key={option.id} className="flex items-start gap-3">
              <input
                type="radio"
                id={option.id}
                name="gating-strategy"
                checked={gatingStrategy.type === option.id}
                onChange={() => handleStrategyChange(option.id as GatingStrategy["type"])}
                className="mt-1"
              />
              <label htmlFor={option.id} className="flex-1 cursor-pointer">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">{option.icon}</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {option.title}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {option.description}
                </p>
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Lead Capture Form Section */}
      {(gatingStrategy.type === "gate-before" || gatingStrategy.type === "gate-output") && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Lead Capture Form
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Select Lead Form
              </label>
              <select
                value={gatingStrategy.leadFormId || ""}
                onChange={(e) => handleLeadFormChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Select a form...</option>
                {leadForms.map((form) => (
                  <option key={form.id} value={form.id}>
                    {form.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                You can customize forms in the Lead Forms section.
              </p>
            </div>

            {selectedLeadForm && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-blue-600 dark:text-blue-400">ℹ️</span>
                  <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    Lead Capture Enabled
                  </span>
                </div>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {gatingStrategy.type === "gate-before" && "Users will be prompted for their email to access the calculator."}
                  {gatingStrategy.type === "gate-output" && "Users will see blurred results until they provide their email."}
                </p>
              </div>
            )}
          </div>
        </div>
      )}


    </div>
  );
} 