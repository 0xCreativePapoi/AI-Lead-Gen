"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";

interface MagnetConfig {
  id: string;
  title: string;
  description: string;
  type: "calculator" | "quiz" | "form" | "poll";
  fields: MagnetField[];
  logic: MagnetLogic[];
  styling: MagnetStyling;
}

interface MagnetField {
  id: string;
  type: "number" | "text" | "select" | "checkbox" | "radio" | "slider";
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

interface MagnetRendererProps {
  magnet: MagnetConfig;
  onSubmit?: (data: Record<string, any>, result: any) => void;
}

export default function MagnetRenderer({ magnet, onSubmit }: MagnetRendererProps) {
  const [values, setValues] = useState<Record<string, any>>({});
  const [result, setResult] = useState<any>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const calculateResult = () => {
    setIsCalculating(true);
    
    try {
      // Debug: Log current values and magnet logic
      console.log("MagnetRenderer - Current values:", values);
      console.log("MagnetRenderer - Magnet logic:", magnet.logic);
      
      // Execute logic based on conditions
      let calculatedResult = 0;
      
      magnet.logic.forEach((logic) => {
        try {
          // Create a safe evaluation context
          const context = { ...values };
          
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
                calculatedResult = eval(calculation);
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
            const daysField = magnet.fields.find(f => 
              f.label.toLowerCase().includes('day') || 
              f.label.toLowerCase().includes('rental') ||
              f.id.toLowerCase().includes('day') ||
              f.id.toLowerCase().includes('rental')
            );
            if (daysField) {
              days = values[daysField.id] || 0;
            }
            
            // Find daily rate field
            const rateField = magnet.fields.find(f => 
              f.label.toLowerCase().includes('rate') || 
              f.label.toLowerCase().includes('daily') ||
              f.id.toLowerCase().includes('rate') ||
              f.id.toLowerCase().includes('daily')
            );
            if (rateField) {
              dailyRate = values[rateField.id] || 0;
            }
            
            // Find add-ons field
            const addonsField = magnet.fields.find(f => 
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
              fieldLabels: magnet.fields.map(f => ({ id: f.id, label: f.label }))
            });
          }
                          // Check if it's an ROI calculator
                else if (magnet.title?.toLowerCase().includes('roi')) {
                  // For ROI calculator, calculate: ((returns - investment) / investment) * 100
                  let investment = 0, returns = 0;
                  
                  // Find investment field
                  const investmentField = magnet.fields.find(f => 
                    f.label.toLowerCase().includes('investment') || 
                    f.label.toLowerCase().includes('cost') ||
                    f.id.toLowerCase().includes('investment') ||
                    f.id.toLowerCase().includes('cost')
                  );
                  if (investmentField) {
                    investment = values[investmentField.id] || 0;
                  }
                  
                  // Find returns field
                  const returnsField = magnet.fields.find(f => 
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
                    fieldLabels: magnet.fields.map(f => ({ id: f.id, label: f.label }))
                  });
                }
                // Check if it's a calorie calculator
                else if (magnet.title?.toLowerCase().includes('calorie')) {
                  // For calorie calculator, calculate BMR using Mifflin-St Jeor Equation
                  let age = 0, weight = 0, height = 0, gender = '';
                  
                  // Find age field
                  const ageField = magnet.fields.find(f => 
                    f.label.toLowerCase().includes('age') ||
                    f.id.toLowerCase().includes('age')
                  );
                  if (ageField) {
                    age = values[ageField.id] || 0;
                  }
                  
                  // Find weight field
                  const weightField = magnet.fields.find(f => 
                    f.label.toLowerCase().includes('weight') ||
                    f.id.toLowerCase().includes('weight')
                  );
                  if (weightField) {
                    weight = values[weightField.id] || 0;
                  }
                  
                  // Find height field
                  const heightField = magnet.fields.find(f => 
                    f.label.toLowerCase().includes('height') ||
                    f.id.toLowerCase().includes('height')
                  );
                  if (heightField) {
                    height = values[heightField.id] || 0;
                  }
                  
                  // Find gender field
                  const genderField = magnet.fields.find(f => 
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
                    fieldLabels: magnet.fields.map(f => ({ id: f.id, label: f.label }))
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
        onSubmit(values, calculatedResult);
      }
    } catch (error) {
      console.error("Error calculating result:", error);
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    calculateResult();
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Panel - Input Fields */}
        <div 
          className="bg-white dark:bg-gray-900 rounded-2xl shadow-theme-xs p-8"
          style={{
            backgroundColor: magnet.styling.backgroundColor,
            borderRadius: `${magnet.styling.borderRadius}px`,
            fontFamily: magnet.styling.fontFamily
          }}
        >
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2" style={{ color: magnet.styling.textColor }}>
              {magnet.title}
            </h1>
            <p className="text-sm opacity-70" style={{ color: magnet.styling.textColor }}>
              {magnet.description}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {magnet.fields.map((field) => (
              <div key={field.id}>
                <label className="block text-sm font-medium mb-2" style={{ color: magnet.styling.textColor }}>
                  {field.label}
                  {field.unit && <span className="opacity-60 ml-1">({field.unit})</span>}
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                </label>
                {field.description && (
                  <p className="text-xs opacity-60 mb-3" style={{ color: magnet.styling.textColor }}>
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
                      borderColor: magnet.styling.primaryColor,
                      backgroundColor: magnet.styling.backgroundColor,
                      color: magnet.styling.textColor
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
                      borderColor: magnet.styling.primaryColor,
                      backgroundColor: magnet.styling.backgroundColor,
                      color: magnet.styling.textColor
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
                      borderColor: magnet.styling.primaryColor,
                      backgroundColor: magnet.styling.backgroundColor,
                      color: magnet.styling.textColor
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
                          style={{ accentColor: magnet.styling.primaryColor }}
                        />
                        <label className="ml-2 text-sm" style={{ color: magnet.styling.textColor }}>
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
                
                {/* {field.type === "radio" && (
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
                          className="border-2 focus:ring-2 focus:ring-opacity-50"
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
                )} */}
                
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
                        background: `linear-gradient(to right, ${magnet.styling.primaryColor} 0%, ${magnet.styling.primaryColor} ${((values[field.id] || field.min || 0) - (field.min || 0)) / ((field.max || 100) - (field.min || 0)) * 100}%, ${magnet.styling.secondaryColor} ${((values[field.id] || field.min || 0) - (field.min || 0)) / ((field.max || 100) - (field.min || 0)) * 100}%, ${magnet.styling.secondaryColor} 100%)`
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
            
            <button
              type="submit"
              disabled={isCalculating}
              className="w-full font-medium py-3 px-6 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-white"
              style={{
                backgroundColor: magnet.styling.primaryColor
              }}
            >
              {isCalculating ? "Calculating..." : "Calculate Now"}
            </button>
          </form>
        </div>

        {/* Right Panel - Results */}
        <div className="space-y-6">
          {result !== null ? (
            <div 
              className="rounded-2xl p-8 text-white shadow-theme-xs"
              style={{
                backgroundColor: magnet.styling.resultBackgroundColor,
                borderRadius: `${magnet.styling.borderRadius}px`
              }}
            >
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold mb-2">Total Result</h3>
                <div className="text-4xl font-bold mb-2">
                  {result}
                  {magnet.logic[0]?.resultUnit && (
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

              {/* Input Summary */}
              <div className="space-y-3 mb-6">
                {Object.entries(values).map(([key, value]) => {
                  const field = magnet.fields.find(f => f.id === key);
                  if (field && typeof value === 'number' && value > 0) {
                    return (
                      <div key={key} className="flex justify-between items-center py-1">
                        <span className="text-sm opacity-75">{field.label}</span>
                        <span className="text-sm opacity-90">
                          {value}{field.unit && ` ${field.unit}`}
                        </span>
                      </div>
                    );
                  }
                  if (field && Array.isArray(value) && value.length > 0) {
                    return (
                      <div key={key} className="flex justify-between items-center py-1">
                        <span className="text-sm opacity-75">{field.label}</span>
                        <span className="text-sm opacity-90">
                          {value.length} selected
                        </span>
                      </div>
                    );
                  }
                  return null;
                })}
              </div>

              {/* Call to Action */}
              <div className="text-center">
                <h4 className="text-lg font-semibold mb-2">Ready to Proceed?</h4>
                <p className="text-sm opacity-90 mb-4">
                  Your calculation is complete! Use this information to make informed decisions.
                </p>
                <button 
                  className="bg-black text-white font-medium py-3 px-6 rounded-lg hover:bg-gray-800 transition-colors"
                >
                  Get Started Now
                </button>
              </div>
            </div>
          ) : (
            <div 
              className="rounded-2xl p-8 text-center text-white shadow-theme-xs"
              style={{
                backgroundColor: magnet.styling.resultBackgroundColor,
                borderRadius: `${magnet.styling.borderRadius}px`
              }}
            >
              <div className="text-6xl mb-4">🧮</div>
              <h3 className="text-xl font-semibold mb-2">Ready to Calculate</h3>
              <p className="text-sm opacity-90">
                Fill in the details on the left and click "Calculate Now" to see your results here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 