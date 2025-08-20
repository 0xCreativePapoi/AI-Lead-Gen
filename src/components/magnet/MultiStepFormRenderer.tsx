"use client";

import React, { useState, useEffect } from 'react';
import { MultiStepFormConfig, MultiStepFormField, MultiStepFormResponse } from '@/types/multistep-form';
import Button from '@/components/ui/button/Button';

interface MultiStepFormRendererProps {
  config: MultiStepFormConfig;
  onComplete: (responses: MultiStepFormResponse[]) => void;
  styling?: {
    primaryColor?: string;
    backgroundColor?: string;
    textColor?: string;
    buttonTextColor?: string;
  };
}

export default function MultiStepFormRenderer({ config, onComplete, styling }: MultiStepFormRendererProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const currentStep = config.steps[currentStepIndex];
  const totalSteps = config.steps.length;
  const progress = ((currentStepIndex + 1) / totalSteps) * 100;

  // Validate current step
  const validateStep = () => {
    const newErrors: Record<string, string> = {};
    
    currentStep.fields.forEach(field => {
      if (field.required && (!responses[field.id] || responses[field.id].toString().trim() === '')) {
        newErrors[field.id] = `${field.label} is required`;
      }
      
      if (field.validation) {
        const value = responses[field.id];
        if (value) {
          if (field.validation.minLength && value.toString().length < field.validation.minLength) {
            newErrors[field.id] = `${field.label} must be at least ${field.validation.minLength} characters`;
          }
          if (field.validation.maxLength && value.toString().length > field.validation.maxLength) {
            newErrors[field.id] = `${field.label} must be no more than ${field.validation.maxLength} characters`;
          }
          if (field.validation.pattern) {
            const regex = new RegExp(field.validation.pattern);
            if (!regex.test(value.toString())) {
              newErrors[field.id] = `${field.label} format is invalid`;
            }
          }
          if (field.validation.min && typeof value === 'number' && value < field.validation.min) {
            newErrors[field.id] = `${field.label} must be at least ${field.validation.min}`;
          }
          if (field.validation.max && typeof value === 'number' && value > field.validation.max) {
            newErrors[field.id] = `${field.label} must be no more than ${field.validation.max}`;
          }
        }
      }
    });
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) {
      if (currentStepIndex < totalSteps - 1) {
        setCurrentStepIndex(currentStepIndex + 1);
        setErrors({});
      } else {
        handleComplete();
      }
    }
  };

  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
      setErrors({});
    }
  };

  const handleComplete = async () => {
    if (!validateStep()) return;
    
    setIsSubmitting(true);
    
    try {
      // Convert responses to MultiStepFormResponse format
      const formResponses: MultiStepFormResponse[] = [];
      
      Object.keys(responses).forEach(fieldId => {
        const field = config.steps.flatMap(step => step.fields).find(f => f.id === fieldId);
        if (field) {
          const step = config.steps.find(step => step.fields.some(f => f.id === fieldId));
          formResponses.push({
            stepId: step?.id || '',
            fieldId,
            value: responses[fieldId],
            stepTitle: step?.title || '',
            fieldLabel: field.label,
            fieldType: field.type,
            timestamp: new Date().toISOString()
          });
        }
      });
      
      await onComplete(formResponses);
      setIsCompleted(true);
    } catch (error) {
      console.error('Error completing form:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateResponse = (fieldId: string, value: any) => {
    setResponses(prev => ({
      ...prev,
      [fieldId]: value
    }));
    
    // Clear error when user starts typing
    if (errors[fieldId]) {
      setErrors(prev => ({
        ...prev,
        [fieldId]: ''
      }));
    }
  };

  const renderField = (field: MultiStepFormField) => {
    const value = responses[field.id] || '';
    const error = errors[field.id];
    
    const baseInputClasses = `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-opacity-50 outline-none transition-all ${
      error 
        ? 'border-red-300 focus:ring-red-500 focus:border-red-500' 
        : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500'
    } ${
      styling?.backgroundColor || 'bg-white dark:bg-gray-800'
    } ${
      styling?.textColor || 'text-gray-900 dark:text-white'
    }`;

    switch (field.type) {
      case 'text':
      case 'email':
      case 'phone':
      case 'name':
      case 'url':
        return (
          <input
            type={field.type === 'email' ? 'email' : 'text'}
            value={value}
            onChange={(e) => updateResponse(field.id, e.target.value)}
            placeholder={field.placeholder}
            className={baseInputClasses}
          />
        );
      
      case 'number':
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => updateResponse(field.id, parseFloat(e.target.value) || 0)}
            placeholder={field.placeholder}
            min={field.validation?.min}
            max={field.validation?.max}
            className={baseInputClasses}
          />
        );
      
      case 'date':
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => updateResponse(field.id, e.target.value)}
            className={baseInputClasses}
          />
        );
      
      case 'textarea':
        return (
          <textarea
            value={value}
            onChange={(e) => updateResponse(field.id, e.target.value)}
            placeholder={field.placeholder}
            rows={4}
            className={baseInputClasses}
          />
        );
      
      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => updateResponse(field.id, e.target.value)}
            className={baseInputClasses}
          >
            <option value="">Select an option...</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option}>{option}</option>
            ))}
          </select>
        );
      
      case 'radio':
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label key={index} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name={field.id}
                  value={option}
                  checked={value === option}
                  onChange={(e) => updateResponse(field.id, e.target.value)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <span className="text-gray-700 dark:text-gray-300">{option}</span>
              </label>
            ))}
          </div>
        );
      
      case 'checkbox':
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label key={index} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  value={option}
                  checked={Array.isArray(value) ? value.includes(option) : false}
                  onChange={(e) => {
                    const currentValues = Array.isArray(value) ? value : [];
                    if (e.target.checked) {
                      updateResponse(field.id, [...currentValues, option]);
                    } else {
                      updateResponse(field.id, currentValues.filter(v => v !== option));
                    }
                  }}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="text-gray-700 dark:text-gray-300">{option}</span>
              </label>
            ))}
          </div>
        );
      
      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => updateResponse(field.id, e.target.value)}
            placeholder={field.placeholder}
            className={baseInputClasses}
          />
        );
    }
  };

  // Show completion message
  if (isCompleted) {
    if (config.completionAction.type === 'redirect' && config.completionAction.redirectUrl) {
      // Redirect to URL
      useEffect(() => {
        window.location.href = config.completionAction.redirectUrl!;
      }, []);
      return (
        <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
          <div className="text-6xl mb-4">🔄</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Redirecting...
          </h2>
          <p className="text-gray-600 dark:text-gray-300">
            You will be redirected shortly.
          </p>
        </div>
      );
    } else {
      // Show thank you message
      return (
        <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Thank You!
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            {config.completionAction.message || 'Your form has been submitted successfully.'}
          </p>
          {config.completionAction.buttonText && (
            <Button
              onClick={() => {
                setIsCompleted(false);
                setCurrentStepIndex(0);
                setResponses({});
                setErrors({});
              }}
              size="md"
            >
              {config.completionAction.buttonText}
            </Button>
          )}
        </div>
      );
    }
  }

  // Validate config
  if (!config || !config.steps || config.steps.length === 0) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
        <div className="text-6xl mb-4">⚠️</div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Form Not Configured
        </h2>
        <p className="text-gray-600 dark:text-gray-300">
          This multi-step form needs to be configured with steps and fields.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
      {/* Progress Bar */}
      {config.showProgressBar && (
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Step {currentStepIndex + 1} of {totalSteps}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {Math.round(progress)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              className="h-2 rounded-full transition-all duration-300"
              style={{ 
                width: `${progress}%`,
                backgroundColor: styling?.primaryColor || '#465fff'
              }}
            />
          </div>
        </div>
      )}

      {/* Step Content */}
      <div className="mb-8">
        {config.showStepNumbers && (
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            Step {currentStep.order}
          </div>
        )}
        
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          {currentStep.title}
        </h2>
        
        {currentStep.description && (
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {currentStep.description}
          </p>
        )}
        
        <div className="space-y-6">
          {currentStep.fields.map((field) => (
            <div key={field.id}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              
              {field.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  {field.description}
                </p>
              )}
              
              {renderField(field)}
              
              {errors[field.id] && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {errors[field.id]}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <div>
          {config.allowBackNavigation && currentStepIndex > 0 && (
            <Button onClick={handlePrevious} variant="outline" size="md">
              ← Previous
            </Button>
          )}
        </div>
        
        <div>
          <Button 
            onClick={handleNext}
            size="md"
            disabled={isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSubmitting ? 'Processing...' : 
             currentStepIndex < totalSteps - 1 ? 'Next' : 'Complete Form'}
          </Button>
        </div>
      </div>
    </div>
  );
} 