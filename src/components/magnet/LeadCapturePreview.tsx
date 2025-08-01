"use client";

import React from "react";
import Button from "@/components/ui/button/Button";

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

interface GatingStrategy {
  type: "no-gate" | "no-gate-cta" | "gate-before" | "gate-output";
  leadFormId?: string;
  ctaText?: string;
}

interface LeadCapturePreviewProps {
  gatingStrategy: GatingStrategy;
  leadForms: LeadForm[];
  magnetTitle: string;
  magnetDescription: string;
}

export default function LeadCapturePreview({
  gatingStrategy,
  leadForms,
  magnetTitle,
  magnetDescription
}: LeadCapturePreviewProps) {
  const selectedLeadForm = leadForms.find(form => form.id === gatingStrategy.leadFormId);

  if (gatingStrategy.type === "no-gate") {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Preview: No Gate
        </h3>
        <div className="text-center py-8">
          <div className="text-6xl mb-4">🔓</div>
          <h4 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Free Access
          </h4>
          <p className="text-gray-600 dark:text-gray-400">
            Users can access your magnet without providing any information.
          </p>
        </div>
      </div>
    );
  }

  if (gatingStrategy.type === "no-gate-cta") {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Preview: CTA Alongside Magnet
        </h3>
        <div className="space-y-4">
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
              {magnetTitle}
            </h4>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              {magnetDescription}
            </p>
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
              <p className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
                {gatingStrategy.ctaText || "Get your free report"}
              </p>
              <Button variant="primary" size="sm">
                Download Now
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (gatingStrategy.type === "gate-before") {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Preview: Gate Before Access
        </h3>
        <div className="text-center">
          <div className="text-4xl mb-4">🧮</div>
          <h4 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Get Access to This Calculator
          </h4>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Enter your email to access this valuable tool.
          </p>
          
          {selectedLeadForm ? (
            <div className="space-y-4">
              {selectedLeadForm.fields.map((field) => (
                <div key={field.id}>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  <input
                    type={field.type}
                    placeholder={field.placeholder}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
              ))}
              <Button variant="primary" className="w-full">
                Access Calculator
              </Button>
            </div>
          ) : (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                Please select a lead capture form to see the preview.
              </p>
            </div>
          )}
          
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
            We respect your privacy. Unsubscribe at any time.
          </p>
        </div>
      </div>
    );
  }

  if (gatingStrategy.type === "gate-output") {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Preview: Gate Output
        </h3>
        <div className="space-y-4">
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
              {magnetTitle}
            </h4>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              {magnetDescription}
            </p>
            
            {/* Blurred Results */}
            <div className="relative">
              <div className="bg-gray-200 dark:bg-gray-600 rounded-lg p-4 blur-sm">
                <div className="h-20 bg-gray-300 dark:bg-gray-500 rounded"></div>
                <div className="h-4 bg-gray-300 dark:bg-gray-500 rounded mt-2"></div>
                <div className="h-4 bg-gray-300 dark:bg-gray-500 rounded mt-2 w-3/4"></div>
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-lg border">
                  <p className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                    Unlock Your Results
                  </p>
                  {selectedLeadForm ? (
                    <div className="space-y-3">
                      {selectedLeadForm.fields.map((field) => (
                        <input
                          key={field.id}
                          type={field.type}
                          placeholder={field.placeholder}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm"
                        />
                      ))}
                      <Button variant="primary" size="sm" className="w-full">
                        Unlock Results
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Select a lead form to see preview
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
} 