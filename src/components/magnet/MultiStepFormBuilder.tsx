"use client";

import React, { useState, useEffect } from 'react';
import { MultiStepFormConfig, MultiStepFormStep, MultiStepFormField } from '@/types/multistep-form';
import Button from '@/components/ui/button/Button';

interface MultiStepFormBuilderProps {
  initialConfig?: MultiStepFormConfig;
  onSave: (config: MultiStepFormConfig) => void;
  onCancel: () => void;
}

export default function MultiStepFormBuilder({ initialConfig, onSave, onCancel }: MultiStepFormBuilderProps) {
  const [config, setConfig] = useState<MultiStepFormConfig>(
    initialConfig || {
      steps: [
        {
          id: 'step1',
          order: 1,
          title: 'Welcome',
          description: 'Let\'s get started with some basic information',
          fields: [
            {
              id: 'name',
              type: 'name',
              label: 'What\'s your name?',
              placeholder: 'Enter your full name',
              required: true
            }
          ]
        }
      ],
      showProgressBar: true,
      allowBackNavigation: true,
      showStepNumbers: true,
      navigationStyle: 'buttons',
      completionAction: {
        type: 'message',
        message: 'Thank you for completing our form! We\'ll be in touch soon.',
        buttonText: 'Submit Another Response'
      },
      styling: {
        primaryColor: '#465fff',
        backgroundColor: '#ffffff',
        textColor: '#101828',
        buttonTextColor: '#ffffff',
        borderRadius: 12,
        fontFamily: 'Inter',
        showLogo: false,
        theme: 'light'
      }
    }
  );

  const [editingStep, setEditingStep] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'steps' | 'styling' | 'completion'>('steps');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const addStep = () => {
    const newStepId = `step${Date.now()}`;
    const newStep: MultiStepFormStep = {
      id: newStepId,
      order: config.steps.length + 1,
      title: `Step ${config.steps.length + 1}`,
      description: 'Add a description for this step',
      fields: [
        {
          id: `field${Date.now()}`,
          type: 'text',
          label: 'Sample Question',
          placeholder: 'Enter your answer',
          required: false
        }
      ]
    };

    setConfig(prev => ({
      ...prev,
      steps: [...prev.steps, newStep]
    }));
  };

  const updateStep = (stepId: string, updates: Partial<MultiStepFormStep>) => {
    setConfig(prev => ({
      ...prev,
      steps: prev.steps.map(s => 
        s.id === stepId ? { ...s, ...updates } : s
      )
    }));
  };

  const deleteStep = (stepId: string) => {
    setConfig(prev => ({
      ...prev,
      steps: prev.steps.filter(s => s.id !== stepId)
    }));
  };

  const reorderSteps = (fromIndex: number, toIndex: number) => {
    const newSteps = [...config.steps];
    const [movedStep] = newSteps.splice(fromIndex, 1);
    newSteps.splice(toIndex, 0, movedStep);
    
    // Update order numbers
    const updatedSteps = newSteps.map((step, index) => ({
      ...step,
      order: index + 1
    }));

    setConfig(prev => ({
      ...prev,
      steps: updatedSteps
    }));
  };

  const addField = (stepId: string) => {
    const step = config.steps.find(s => s.id === stepId);
    if (!step) return;

    const newFieldId = `field${Date.now()}`;
    const newField: MultiStepFormField = {
      id: newFieldId,
      type: 'text',
      label: 'New Question',
      placeholder: 'Enter your answer',
      required: false
    };

    setConfig(prev => ({
      ...prev,
      steps: prev.steps.map(s => 
        s.id === stepId 
          ? { ...s, fields: [...s.fields, newField] }
          : s
      )
    }));
  };

  const updateField = (stepId: string, fieldId: string, updates: Partial<MultiStepFormField>) => {
    setConfig(prev => ({
      ...prev,
      steps: prev.steps.map(s => 
        s.id === stepId 
          ? {
              ...s,
              fields: s.fields.map(f => 
                f.id === fieldId ? { ...f, ...updates } : f
              )
            }
          : s
      )
    }));
  };

  const deleteField = (stepId: string, fieldId: string) => {
    setConfig(prev => ({
      ...prev,
      steps: prev.steps.map(s => 
        s.id === stepId 
          ? { ...s, fields: s.fields.filter(f => f.id !== fieldId) }
          : s
      )
    }));
  };

  const fieldTypes = [
    { value: 'text', label: 'Text Input' },
    { value: 'email', label: 'Email' },
    { value: 'phone', label: 'Phone Number' },
    { value: 'name', label: 'Full Name' },
    { value: 'select', label: 'Dropdown Select' },
    { value: 'radio', label: 'Radio Buttons' },
    { value: 'checkbox', label: 'Checkbox' },
    { value: 'textarea', label: 'Long Text' },
    { value: 'number', label: 'Number' },
    { value: 'url', label: 'Website URL' },
    { value: 'date', label: 'Date' }
  ];

  // Email validation function
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Validate field input
  const validateField = (field: MultiStepFormField, value: string): string | null => {
    if (field.type === 'email' && value) {
      if (!validateEmail(value)) {
        return 'Please enter a valid email address';
      }
    }
    if (field.required && !value.trim()) {
      return 'This field is required';
    }
    if (field.validation?.minLength && value.length < field.validation.minLength) {
      return `Minimum length is ${field.validation.minLength} characters`;
    }
    if (field.validation?.maxLength && value.length > field.validation.maxLength) {
      return `Maximum length is ${field.validation.maxLength} characters`;
    }
    return null;
  };

  const renderFieldEditor = (stepId: string, field: MultiStepFormField) => {
    if (editingField !== field.id) return null;

    return (
      <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 mb-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Field Type
            </label>
            <select
              value={field.type}
              onChange={(e) => updateField(stepId, field.id, { type: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
            >
              {fieldTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Required
            </label>
            <input
              type="checkbox"
              checked={field.required}
              onChange={(e) => updateField(stepId, field.id, { required: e.target.checked })}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Question Label
            </label>
            <input
              type="text"
              value={field.label}
              onChange={(e) => {
                updateField(stepId, field.id, { label: e.target.value });
                // Clear error when user starts typing
                const error = validateField({ ...field, label: e.target.value }, e.target.value);
                if (error) {
                  setFieldErrors(prev => ({ ...prev, [`${stepId}-${field.id}-label`]: error }));
                } else {
                  setFieldErrors(prev => ({ ...prev, [`${stepId}-${field.id}-label`]: '' }));
                }
              }}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white ${
                fieldErrors[`${stepId}-${field.id}-label`] 
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-200' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {fieldErrors[`${stepId}-${field.id}-label`] && (
              <p className="text-red-500 text-xs mt-1">{fieldErrors[`${stepId}-${field.id}-label`]}</p>
            )}
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Placeholder Text
            </label>
            <input
              type="text"
              value={field.placeholder || ''}
              onChange={(e) => updateField(stepId, field.id, { placeholder: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
            />
          </div>
          
          {(field.type === 'select' || field.type === 'radio' || field.type === 'checkbox') && (
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Options (one per line)
              </label>
              <textarea
                value={field.options?.join('\n') || ''}
                onChange={(e) => {
                  const options = e.target.value.split('\n').filter(opt => opt.trim());
                  updateField(stepId, field.id, { options });
                  
                  // Validate options
                  if (options.length === 0) {
                    setFieldErrors(prev => ({ ...prev, [`${stepId}-${field.id}-options`]: 'At least one option is required' }));
                  } else {
                    setFieldErrors(prev => ({ ...prev, [`${stepId}-${field.id}-options`]: '' }));
                  }
                }}
                rows={3}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white ${
                  fieldErrors[`${stepId}-${field.id}-options`] 
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-200' 
                    : 'border-gray-300 dark:border-gray-600'
                }`}
                placeholder="Option 1&#10;Option 2&#10;Option 3"
              />
              {fieldErrors[`${stepId}-${field.id}-options`] && (
                <p className="text-red-500 text-xs mt-1">{fieldErrors[`${stepId}-${field.id}-options`]}</p>
              )}
            </div>
          )}
        </div>
        
        <div className="flex justify-end gap-2 mt-4">
          <Button
            onClick={() => setEditingField(null)}
            variant="outline"
            size="sm"
          >
            Done
          </Button>
        </div>
      </div>
    );
  };

  const renderStepEditor = (step: MultiStepFormStep) => {
    if (editingStep !== step.id) return null;

    return (
      <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Step Title
            </label>
            <input
              type="text"
              value={step.title}
              onChange={(e) => updateStep(step.id, { title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Step Description
            </label>
            <input
              type="text"
              value={step.description || ''}
              onChange={(e) => updateStep(step.id, { description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>
        
        <div className="flex justify-end gap-2 mt-4">
          <Button
            onClick={() => setEditingStep(null)}
            variant="outline"
            size="sm"
          >
            Done
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Multi-Step Form Builder
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Create engaging step-by-step forms that guide users through your questions
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('steps')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'steps'
                ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Form Steps
          </button>
          <button
            onClick={() => setActiveTab('styling')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'styling'
                ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Styling
          </button>
          <button
            onClick={() => setActiveTab('completion')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'completion'
                ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Completion
          </button>
        </nav>
      </div>

      {activeTab === 'steps' && (
        <div>
          {/* Steps Management */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Form Steps ({config.steps.length})
              </h3>
              <Button onClick={addStep} size="sm">
                + Add Step
              </Button>
            </div>

            <div className="space-y-4">
              {config.steps.map((step, stepIndex) => (
                <div key={step.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  {/* Step Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-brand-500 text-white rounded-full flex items-center justify-center text-sm font-medium">
                        {step.order}
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">{step.title}</h4>
                        {step.description && (
                          <p className="text-sm text-gray-600 dark:text-gray-400">{step.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => setEditingStep(editingStep === step.id ? null : step.id)}
                        variant="outline"
                        size="sm"
                      >
                        {editingStep === step.id ? 'Cancel' : 'Edit'}
                      </Button>
                      <Button
                        onClick={() => deleteStep(step.id)}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>

                  {/* Step Editor */}
                  {renderStepEditor(step)}

                  {/* Fields */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Fields ({step.fields.length})
                      </h5>
                      <Button onClick={() => addField(step.id)} size="sm">
                        + Add Field
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {step.fields.map((field, fieldIndex) => (
                        <div key={field.id}>
                          {/* Field Display */}
                          <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-900 dark:text-white">
                                  {field.label}
                                </span>
                                {field.required && (
                                  <span className="text-red-500 text-xs">*</span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                <span className="capitalize">{field.type}</span>
                                {field.placeholder && (
                                  <>
                                    <span>•</span>
                                    <span>"{field.placeholder}"</span>
                                  </>
                                )}
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <Button
                                onClick={() => setEditingField(editingField === field.id ? null : field.id)}
                                variant="outline"
                                size="sm"
                              >
                                {editingField === field.id ? 'Cancel' : 'Edit'}
                              </Button>
                              <Button
                                onClick={() => deleteField(step.id, field.id)}
                                variant="outline"
                                size="sm"
                                className="text-red-600 hover:text-red-700"
                              >
                                Delete
                              </Button>
                            </div>
                          </div>
                          
                          {/* Field Editor */}
                          {renderFieldEditor(step.id, field)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'styling' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Form Styling</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Primary Color
                </label>
                <input
                  type="color"
                  value={config.styling.primaryColor}
                  onChange={(e) => setConfig(prev => ({
                    ...prev,
                    styling: { ...prev.styling, primaryColor: e.target.value }
                  }))}
                  className="w-full h-10 border border-gray-300 dark:border-gray-600 rounded-lg"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Background Color
                </label>
                <input
                  type="color"
                  value={config.styling.backgroundColor}
                  onChange={(e) => setConfig(prev => ({
                    ...prev,
                    styling: { ...prev.styling, backgroundColor: e.target.value }
                  }))}
                  className="w-full h-10 border border-gray-300 dark:border-gray-600 rounded-lg"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Border Radius
                </label>
                <input
                  type="range"
                  min="0"
                  max="24"
                  value={config.styling.borderRadius}
                  onChange={(e) => setConfig(prev => ({
                    ...prev,
                    styling: { ...prev.styling, borderRadius: parseInt(e.target.value) }
                  }))}
                  className="w-full"
                />
                <span className="text-sm text-gray-500">{config.styling.borderRadius}px</span>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Navigation Style
                </label>
                <select
                  value={config.navigationStyle}
                  onChange={(e) => setConfig(prev => ({
                    ...prev,
                    navigationStyle: e.target.value as any
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                >
                  <option value="buttons">Buttons</option>
                  <option value="dots">Dots</option>
                  <option value="progress">Progress Bar</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'completion' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Completion Action</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Action Type
                </label>
                <select
                  value={config.completionAction.type}
                  onChange={(e) => setConfig(prev => ({
                    ...prev,
                    completionAction: { 
                      ...prev.completionAction, 
                      type: e.target.value as 'message' | 'redirect' 
                    }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                >
                  <option value="message">Show Thank You Message</option>
                  <option value="redirect">Redirect to URL</option>
                </select>
              </div>
              
              {config.completionAction.type === 'message' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Thank You Message
                  </label>
                  <textarea
                    value={config.completionAction.message || ''}
                    onChange={(e) => setConfig(prev => ({
                      ...prev,
                      completionAction: { ...prev.completionAction, message: e.target.value }
                    }))}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                    placeholder="Thank you for completing our form! We'll be in touch soon."
                  />
                </div>
              )}
              
              {config.completionAction.type === 'redirect' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Redirect URL
                  </label>
                  <input
                    type="url"
                    value={config.completionAction.redirectUrl || ''}
                    onChange={(e) => setConfig(prev => ({
                      ...prev,
                      completionAction: { ...prev.completionAction, redirectUrl: e.target.value }
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                    placeholder="https://example.com/thank-you"
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Button Text
                </label>
                <input
                  type="text"
                  value={config.completionAction.buttonText || ''}
                  onChange={(e) => setConfig(prev => ({
                    ...prev,
                    completionAction: { ...prev.completionAction, buttonText: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                  placeholder="Submit Another Response"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button 
          onClick={() => {
            // Validate all fields before saving
            const errors: Record<string, string> = {};
            
            config.steps.forEach(step => {
              step.fields.forEach(field => {
                if (field.required && !field.label.trim()) {
                  errors[`${step.id}-${field.id}-label`] = 'Required field label cannot be empty';
                }
                if (field.type === 'email' && field.label.toLowerCase().includes('email')) {
                  // Add email validation hint
                  if (!field.label.trim()) {
                    errors[`${step.id}-${field.id}-label`] = 'Email field label is required';
                  }
                }
                if ((field.type === 'select' || field.type === 'radio' || field.type === 'checkbox') && 
                    (!field.options || field.options.length === 0)) {
                  errors[`${step.id}-${field.id}-options`] = 'Options are required for this field type';
                }
              });
            });
            
            if (Object.keys(errors).length > 0) {
              setFieldErrors(errors);
              return; // Don't save if there are errors
            }
            
            onSave(config);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          Save Multi-Step Form
        </Button>
      </div>
    </div>
  );
} 