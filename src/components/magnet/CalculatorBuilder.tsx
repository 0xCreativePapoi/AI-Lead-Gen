"use client";

import React, { useState, useEffect } from 'react';
import Button from '@/components/ui/button/Button';
import InputField from '@/components/form/input/InputField';
import Label from '@/components/form/Label';

interface CalculatorLogic {
  condition: string;
  action: string;
  value: string;
  resultUnit?: string;
}

interface CalculatorField {
  id: string;
  label: string;
  type: 'number' | 'text' | 'select' | 'radio' | 'checkbox';
  placeholder?: string;
  required: boolean;
  options?: string[];
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
}

interface CalculatorConfig {
  fields: CalculatorField[];
  logic: CalculatorLogic[];
  resultLabel: string;
  resultUnit?: string;
  styling: {
    primaryColor: string;
    secondaryColor: string;
    backgroundColor: string;
    textColor: string;
    buttonTextColor: string;
    resultBackgroundColor: string;
    borderRadius: number;
    fontFamily: string;
    showLogo: boolean;
    theme: 'light' | 'dark';
  };
}

interface CalculatorBuilderProps {
  initialConfig?: CalculatorConfig;
  onSave: (config: CalculatorConfig) => void;
  onCancel: () => void;
}

const defaultCalculatorConfig: CalculatorConfig = {
  fields: [
    {
      id: 'input1',
      label: 'Input 1',
      type: 'number',
      placeholder: 'Enter a value',
      required: true,
      unit: '',
      min: 0,
      max: 1000,
      step: 1
    }
  ],
  logic: [
    {
      condition: 'true',
      action: 'calculate',
      value: 'input1 * 2',
      resultUnit: 'units'
    }
  ],
  resultLabel: 'Result',
  resultUnit: 'units',
  styling: {
    primaryColor: '#465fff',
    secondaryColor: '#6B7280',
    backgroundColor: '#ffffff',
    textColor: '#101828',
    buttonTextColor: '#ffffff',
    resultBackgroundColor: '#465fff',
    borderRadius: 12,
    fontFamily: 'Inter',
    showLogo: false,
    theme: 'light'
  }
};

export default function CalculatorBuilder({ initialConfig, onSave, onCancel }: CalculatorBuilderProps) {
  // Ensure resultBackgroundColor is set if not provided
  const initialConfigWithDefaults = initialConfig ? {
    ...initialConfig,
    styling: {
      ...defaultCalculatorConfig.styling,
      ...initialConfig.styling,
      resultBackgroundColor: initialConfig.styling?.resultBackgroundColor || initialConfig.styling?.primaryColor || defaultCalculatorConfig.styling.primaryColor
    }
  } : defaultCalculatorConfig;
  
  const [config, setConfig] = useState<CalculatorConfig>(initialConfigWithDefaults);
  const [activeTab, setActiveTab] = useState<'fields' | 'logic' | 'styling'>('fields');
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editingLogic, setEditingLogic] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [logicErrors, setLogicErrors] = useState<Record<number, string>>({});

  const addField = () => {
    const newFieldId = `field${Date.now()}`;
    const newField: CalculatorField = {
      id: newFieldId,
      label: `Field ${config.fields.length + 1}`,
      type: 'number',
      placeholder: 'Enter a value',
      required: true,
      unit: '',
      min: 0,
      max: 1000,
      step: 1
    };

    setConfig(prev => ({
      ...prev,
      fields: [...prev.fields, newField]
    }));
  };

  const updateField = (fieldId: string, updates: Partial<CalculatorField>) => {
    setConfig(prev => ({
      ...prev,
      fields: prev.fields.map(f => 
        f.id === fieldId ? { ...f, ...updates } : f
      )
    }));
  };

  const deleteField = (fieldId: string) => {
    if (config.fields.length <= 1) return; // Keep at least one field
    
    setConfig(prev => ({
      ...prev,
      fields: prev.fields.filter(f => f.id !== fieldId),
      logic: prev.logic.map(rule => ({
        ...rule,
        condition: rule.condition.replace(new RegExp(`\\b${fieldId}\\b`, 'g'), '0'),
        value: rule.value.replace(new RegExp(`\\b${fieldId}\\b`, 'g'), '0')
      }))
    }));
  };

  const reorderFields = (fromIndex: number, toIndex: number) => {
    const fields = [...config.fields];
    const [movedField] = fields.splice(fromIndex, 1);
    fields.splice(toIndex, 0, movedField);

    setConfig(prev => ({
      ...prev,
      fields
    }));
  };

  const addLogicRule = () => {
    const newRule: CalculatorLogic = {
      condition: 'true',
      action: 'calculate',
      value: 'input1',
      resultUnit: 'units'
    };

    setConfig(prev => ({
      ...prev,
      logic: [...prev.logic, newRule]
    }));
  };

  const updateLogicRule = (index: number, updates: Partial<CalculatorLogic>) => {
    setConfig(prev => ({
      ...prev,
      logic: prev.logic.map((rule, i) => 
        i === index ? { ...rule, ...updates } : rule
      )
    }));
  };

  const deleteLogicRule = (index: number) => {
    if (config.logic.length <= 1) return; // Keep at least one rule
    
    setConfig(prev => ({
      ...prev,
      logic: prev.logic.filter((_, i) => i !== index)
    }));
  };

  const reorderLogicRules = (fromIndex: number, toIndex: number) => {
    const logic = [...config.logic];
    const [movedRule] = logic.splice(fromIndex, 1);
    logic.splice(toIndex, 0, movedRule);

    setConfig(prev => ({
      ...prev,
      logic
    }));
  };

  const validateField = (field: CalculatorField): string | null => {
    if (!field.label.trim()) return 'Field label is required';
    if (!field.id.trim()) return 'Field ID is required';
    if (field.id.includes(' ')) return 'Field ID cannot contain spaces';
    if (field.type === 'number' && field.min !== undefined && field.max !== undefined && field.min > field.max) {
      return 'Min value cannot be greater than max value';
    }
    return null;
  };

  const validateLogicRule = (rule: CalculatorLogic, index: number): string | null => {
    if (!rule.condition.trim()) return 'Condition is required';
    if (!rule.value.trim()) return 'Calculation value is required';
    
    // Check if condition references valid fields
    const fieldIds = config.fields.map(f => f.id);
    const conditionFields = rule.condition.match(/\b\w+\b/g) || [];
    const invalidFields = conditionFields.filter(field => 
      !['true', 'false', 'and', 'or', 'not', '>', '<', '>=', '<=', '==', '!=', '(', ')', '0', '1'].includes(field) && 
      !fieldIds.includes(field)
    );
    
    if (invalidFields.length > 0) {
      return `Invalid field references: ${invalidFields.join(', ')}`;
    }
    
    return null;
  };

  const handleSave = () => {
    // Validate all fields
    const fieldErrors: Record<string, string> = {};
    config.fields.forEach(field => {
      const error = validateField(field);
      if (error) fieldErrors[field.id] = error;
    });

    // Validate all logic rules
    const logicErrors: Record<number, string> = {};
    config.logic.forEach((rule, index) => {
      const error = validateLogicRule(rule, index);
      if (error) logicErrors[index] = error;
    });

    if (Object.keys(fieldErrors).length > 0 || Object.keys(logicErrors).length > 0) {
      setFieldErrors(fieldErrors);
      setLogicErrors(logicErrors);
      return;
    }

    onSave(config);
  };

  const renderFieldEditor = (field: CalculatorField) => {
    if (editingField !== field.id) return null;

    return (
      <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-600 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor={`label-${field.id}`}>Field Label</Label>
            <InputField
              id={`label-${field.id}`}
              defaultValue={field.label}
              onChange={(e) => updateField(field.id, { label: e.target.value })}
              placeholder="Enter field label"
            />
            {fieldErrors[field.id] && (
              <p className="text-red-500 text-sm mt-1">{fieldErrors[field.id]}</p>
            )}
          </div>
          
          <div>
            <Label htmlFor={`id-${field.id}`}>Field ID</Label>
            <InputField
              id={`id-${field.id}`}
              defaultValue={field.id}
              onChange={(e) => updateField(field.id, { id: e.target.value })}
              placeholder="Enter field ID"
            />
          </div>
          
          <div>
            <Label htmlFor={`type-${field.id}`}>Field Type</Label>
            <select
              id={`type-${field.id}`}
              value={field.type}
              onChange={(e) => updateField(field.id, { type: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="number">Number</option>
              <option value="text">Text</option>
              <option value="select">Dropdown</option>
              <option value="radio">Radio Buttons</option>
              <option value="checkbox">Checkbox</option>
            </select>
          </div>
          
          <div>
            <Label htmlFor={`placeholder-${field.id}`}>Placeholder</Label>
            <InputField
              id={`placeholder-${field.id}`}
              defaultValue={field.placeholder || ''}
              onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
              placeholder="Enter placeholder text"
            />
          </div>
          
          {field.type === 'number' && (
            <>
              <div>
                <Label htmlFor={`min-${field.id}`}>Minimum Value</Label>
                <InputField
                  id={`min-${field.id}`}
                  type="number"
                  defaultValue={field.min || ''}
                  onChange={(e) => updateField(field.id, { min: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="Min value"
                />
              </div>
              
              <div>
                <Label htmlFor={`max-${field.id}`}>Maximum Value</Label>
                <InputField
                  id={`max-${field.id}`}
                  type="number"
                  defaultValue={field.max || ''}
                  onChange={(e) => updateField(field.id, { max: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="Max value"
                />
              </div>
              
              <div>
                <Label htmlFor={`step-${field.id}`}>Step Value</Label>
                <InputField
                  id={`step-${field.id}`}
                  type="number"
                  defaultValue={field.step || ''}
                  onChange={(e) => updateField(field.id, { step: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="Step value"
                />
              </div>
            </>
          )}
          
          <div>
            <Label htmlFor={`unit-${field.id}`}>Unit (optional)</Label>
            <InputField
              id={`unit-${field.id}`}
              defaultValue={field.unit || ''}
              onChange={(e) => updateField(field.id, { unit: e.target.value })}
              placeholder="e.g., kg, %, $"
            />
          </div>
          
          <div className="md:col-span-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={field.required}
                onChange={(e) => updateField(field.id, { required: e.target.checked })}
                className="mr-2"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Required field</span>
            </label>
          </div>
        </div>
        
        <div className="flex justify-end space-x-2 mt-4">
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

  const renderLogicEditor = (rule: CalculatorLogic, index: number) => {
    if (editingLogic !== index) return null;

    return (
      <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-600 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Label htmlFor={`condition-${index}`}>Condition (JavaScript expression)</Label>
            <InputField
              id={`condition-${index}`}
              defaultValue={rule.condition}
              onChange={(e) => updateLogicRule(index, { condition: e.target.value })}
              placeholder="e.g., input1 > 100, age >= 18, true"
            />
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Use field IDs and JavaScript operators. Examples: input1 &gt; 100, age &gt;= 18, true
            </p>
            {logicErrors[index] && (
              <p className="text-red-500 text-sm mt-1">{logicErrors[index]}</p>
            )}
          </div>
          
          <div>
            <Label htmlFor={`action-${index}`}>Action</Label>
            <select
              id={`action-${index}`}
              value={rule.action}
              onChange={(e) => updateLogicRule(index, { action: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="calculate">Calculate</option>
              <option value="set">Set Value</option>
              <option value="display">Display Message</option>
            </select>
          </div>
          
          <div>
            <Label htmlFor={`value-${index}`}>Value/Formula</Label>
            <InputField
              id={`value-${index}`}
              defaultValue={rule.value}
              onChange={(e) => updateLogicRule(index, { value: e.target.value })}
              placeholder="e.g., input1 * 2, 100, 'Hello'"
            />
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Use field IDs and mathematical expressions. Examples: input1 * 2, (weight / (height * height)) * 703
            </p>
          </div>
          
          <div>
            <Label htmlFor={`resultUnit-${index}`}>Result Unit (optional)</Label>
            <InputField
              id={`resultUnit-${index}`}
              defaultValue={rule.resultUnit || ''}
              onChange={(e) => updateLogicRule(index, { resultUnit: e.target.value })}
              placeholder="e.g., kg, %, $"
            />
          </div>
        </div>
        
        <div className="flex justify-end space-x-2 mt-4">
          <Button
            onClick={() => setEditingLogic(null)}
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
          Calculator Builder
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Configure calculator fields, formulas, and calculation logic
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('fields')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'fields'
                ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Fields ({config.fields.length})
          </button>
          <button
            onClick={() => setActiveTab('logic')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'logic'
                ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Calculation Logic ({config.logic.length})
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
        </nav>
      </div>

      {/* Fields Tab */}
      {activeTab === 'fields' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Calculator Fields
            </h3>
            <Button onClick={addField} size="sm">
              + Add Field
            </Button>
          </div>

          <div className="space-y-4">
            {config.fields.map((field, index) => (
              <div key={field.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">{field.label}</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      ID: {field.id} • Type: {field.type} {field.unit && `• Unit: ${field.unit}`}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => setEditingField(editingField === field.id ? null : field.id)}
                      variant="outline"
                      size="sm"
                    >
                      {editingField === field.id ? 'Cancel' : 'Edit'}
                    </Button>
                    <Button
                      onClick={() => deleteField(field.id)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
                
                {renderFieldEditor(field)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Logic Tab */}
      {activeTab === 'logic' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Calculation Logic
            </h3>
            <Button onClick={addLogicRule} size="sm">
              + Add Rule
            </Button>
          </div>

          <div className="space-y-4">
            {config.logic.map((rule, index) => (
              <div key={index} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">Rule {index + 1}</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      IF: {rule.condition} • THEN: {rule.action} = {rule.value}
                      {rule.resultUnit && ` • Unit: ${rule.resultUnit}`}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => setEditingLogic(editingLogic === index ? null : index)}
                      variant="outline"
                      size="sm"
                    >
                      {editingLogic === index ? 'Cancel' : 'Edit'}
                    </Button>
                    <Button
                      onClick={() => deleteLogicRule(index)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
                
                {renderLogicEditor(rule, index)}
              </div>
            ))}
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">💡 Formula Tips</h4>
            <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
              <li>• Use field IDs in your formulas (e.g., input1 * 2)</li>
              <li>• Support mathematical operations: +, -, *, /, %, **</li>
              <li>• Use parentheses for complex calculations: (a + b) * c</li>
              <li>• Conditions support: &gt;, &lt;, &gt;=, &lt;=, ==, !=, &amp;&amp;, ||</li>
              <li>• Examples: weight / (height * height) * 703, age &gt;= 18 &amp;&amp; income &gt; 50000</li>
            </ul>
          </div>
        </div>
      )}

      {/* Styling Tab */}
      {activeTab === 'styling' && (
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Calculator Styling
          </h3>
          
          <div className="grid grid-cols-1 gap-6">
            <div>
              <Label htmlFor="primaryColor">Primary Color</Label>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                This color will be used for buttons and the result panel background
              </p>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={config.styling.primaryColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { 
                      ...prev.styling, 
                      primaryColor: e.target.value,
                      resultBackgroundColor: e.target.value // Also update result background
                    }
                  }))}
                  className="w-12 h-10 border border-gray-300 dark:border-gray-600 rounded"
                />
                <InputField
                  defaultValue={config.styling.primaryColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { 
                      ...prev.styling, 
                      primaryColor: e.target.value,
                      resultBackgroundColor: e.target.value // Also update result background
                    }
                  }))}
                  placeholder="#465fff"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="backgroundColor">Background Color</Label>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Main background color for the calculator
              </p>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={config.styling.backgroundColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { ...prev.styling, backgroundColor: e.target.value }
                  }))}
                  className="w-12 h-10 border border-gray-300 dark:border-gray-600 rounded"
                />
                <InputField
                  defaultValue={config.styling.backgroundColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { ...prev.styling, backgroundColor: e.target.value }
                  }))}
                  placeholder="#ffffff"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="secondaryColor">Secondary Color</Label>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Secondary color for borders and subtle elements
              </p>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={config.styling.secondaryColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { ...prev.styling, secondaryColor: e.target.value }
                  }))}
                  className="w-12 h-10 border border-gray-300 dark:border-gray-600 rounded"
                />
                <InputField
                  defaultValue={config.styling.secondaryColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { ...prev.styling, secondaryColor: e.target.value }
                  }))}
                  placeholder="#6B7280"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="textColor">Text Color</Label>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Color for labels and input text
              </p>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={config.styling.textColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { ...prev.styling, textColor: e.target.value }
                  }))}
                  className="w-12 h-10 border border-gray-300 dark:border-gray-600 rounded"
                />
                <InputField
                  defaultValue={config.styling.textColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { ...prev.styling, textColor: e.target.value }
                  }))}
                  placeholder="#101828"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="buttonTextColor">Button Text Color</Label>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Color for button text (usually white for good contrast)
              </p>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={config.styling.buttonTextColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { ...prev.styling, buttonTextColor: e.target.value }
                  }))}
                  className="w-12 h-10 border border-gray-300 dark:border-gray-600 rounded"
                />
                <InputField
                  defaultValue={config.styling.buttonTextColor}
                  onChange={(e) => setConfig(prev => ({ 
                    ...prev, 
                    styling: { ...prev.styling, buttonTextColor: e.target.value }
                  }))}
                  placeholder="#ffffff"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="theme">Theme</Label>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Overall color scheme for the calculator
              </p>
              <select
                id="theme"
                value={config.styling.theme}
                onChange={(e) => setConfig(prev => ({ 
                  ...prev, 
                  styling: { ...prev.styling, theme: e.target.value as 'light' | 'dark' }
                }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="light">Light Theme</option>
                <option value="dark">Dark Theme</option>
              </select>
            </div>
            
            <div>
              <Label htmlFor="fontFamily">Font Family</Label>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Font style for all text in the calculator
              </p>
              <select
                id="fontFamily"
                value={config.styling.fontFamily}
                onChange={(e) => setConfig(prev => ({ 
                  ...prev, 
                  styling: { ...prev.styling, fontFamily: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="Inter">Inter (Modern)</option>
                <option value="Arial">Arial (Classic)</option>
                <option value="Helvetica">Helvetica (Clean)</option>
                <option value="Georgia">Georgia (Serif)</option>
                <option value="Times New Roman">Times New Roman (Traditional)</option>
                <option value="Roboto">Roboto (Google)</option>
                <option value="Open Sans">Open Sans (Friendly)</option>
              </select>
            </div>
            
            <div>
              <Label htmlFor="borderRadius">Border Radius</Label>
              <InputField
                id="borderRadius"
                type="number"
                defaultValue={config.styling.borderRadius}
                onChange={(e) => setConfig(prev => ({ 
                  ...prev, 
                  styling: { ...prev.styling, borderRadius: Number(e.target.value) }
                }))}
                min="0"
                max="50"
                step={1}
              />
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex justify-end space-x-3 mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button onClick={handleSave}>
          Save Calculator
        </Button>
      </div>
    </div>
  );
} 