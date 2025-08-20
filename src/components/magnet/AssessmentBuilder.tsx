"use client";

import React, { useState, useEffect } from 'react';
import { AssessmentConfig, AssessmentQuestion, AssessmentOption } from '@/types/assessment';
import Button from '@/components/ui/button/Button';

interface AssessmentBuilderProps {
  initialConfig?: AssessmentConfig;
  onSave: (config: AssessmentConfig) => void;
  onCancel: () => void;
}

export default function AssessmentBuilder({ initialConfig, onSave, onCancel }: AssessmentBuilderProps) {
  const [config, setConfig] = useState<AssessmentConfig>(
    initialConfig || {
      questions: [
        {
          id: 'q1',
          question: 'Sample Question 1',
          order: 1,
          options: [
            { id: 'q1_a1', text: 'Option A', isCorrect: true, order: 1 },
            { id: 'q1_a2', text: 'Option B', isCorrect: false, order: 2 },
            { id: 'q1_a3', text: 'Option C', isCorrect: false, order: 3 }
          ]
        }
      ],
      showProgressBar: true,
      allowBackNavigation: true,
      resultDisplayStyle: 'performance',
      scoring: {
        passingScore: 70,
        showCorrectAnswers: true,
        showScore: true,
        showPercentage: true
      }
    }
  );

  const [editingQuestion, setEditingQuestion] = useState<string | null>(null);
  const [editingOption, setEditingOption] = useState<string | null>(null);

  const addQuestion = () => {
    const newQuestionId = `q${Date.now()}`;
    const newQuestion: AssessmentQuestion = {
      id: newQuestionId,
      question: `Question ${config.questions.length + 1}`,
      order: config.questions.length + 1,
      options: [
        { id: `${newQuestionId}_a1`, text: 'Option A', isCorrect: true, order: 1 },
        { id: `${newQuestionId}_a2`, text: 'Option B', isCorrect: false, order: 2 },
        { id: `${newQuestionId}_a3`, text: 'Option C', isCorrect: false, order: 3 }
      ]
    };

    setConfig(prev => ({
      ...prev,
      questions: [...prev.questions, newQuestion]
    }));
  };

  const updateQuestion = (questionId: string, updates: Partial<AssessmentQuestion>) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q => 
        q.id === questionId ? { ...q, ...updates } : q
      )
    }));
  };

  const deleteQuestion = (questionId: string) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.filter(q => q.id !== questionId)
    }));
  };

  const addOption = (questionId: string) => {
    const question = config.questions.find(q => q.id === questionId);
    if (!question) return;

    const newOptionId = `${questionId}_a${Date.now()}`;
    const newOption: AssessmentOption = {
      id: newOptionId,
      text: `Option ${question.options.length + 1}`,
      isCorrect: false,
      order: question.options.length + 1
    };

    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q => 
        q.id === questionId 
          ? { ...q, options: [...q.options, newOption] }
          : q
      )
    }));
  };

  const updateOption = (questionId: string, optionId: string, updates: Partial<AssessmentOption>) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q => 
        q.id === questionId 
          ? {
              ...q,
              options: q.options.map(opt => 
                opt.id === optionId ? { ...opt, ...updates } : opt
              )
            }
          : q
      )
    }));
  };

  const deleteOption = (questionId: string, optionId: string) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q => 
        q.id === questionId 
          ? { ...q, options: q.options.filter(opt => opt.id !== optionId) }
          : q
      )
    }));
  };

  const setCorrectAnswer = (questionId: string, optionId: string) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q => 
        q.id === questionId 
          ? {
              ...q,
              options: q.options.map(opt => ({
                ...opt,
                isCorrect: opt.id === optionId
              }))
            }
          : q
      )
    }));
  };

  const reorderQuestions = (fromIndex: number, toIndex: number) => {
    const questions = [...config.questions];
    const [movedQuestion] = questions.splice(fromIndex, 1);
    questions.splice(toIndex, 0, movedQuestion);
    
    // Update order numbers
    const updatedQuestions = questions.map((q, index) => ({
      ...q,
      order: index + 1
    }));

    setConfig(prev => ({
      ...prev,
      questions: updatedQuestions
    }));
  };

  const reorderOptions = (questionId: string, fromIndex: number, toIndex: number) => {
    const question = config.questions.find(q => q.id === questionId);
    if (!question) return;

    const options = [...question.options];
    const [movedOption] = options.splice(fromIndex, 1);
    options.splice(toIndex, 0, movedOption);
    
    // Update order numbers
    const updatedOptions = options.map((opt, index) => ({
      ...opt,
      order: index + 1
    }));

    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q => 
        q.id === questionId 
          ? { ...q, options: updatedOptions }
          : q
      )
    }));
  };

  const handleSave = () => {
    // Validate that each question has at least one correct answer
    const hasValidQuestions = config.questions.every(q => 
      q.options.length >= 2 && q.options.some(opt => opt.isCorrect)
    );

    if (!hasValidQuestions) {
      alert('Each question must have at least 2 options and one correct answer.');
      return;
    }

    onSave(config);
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          🎯 Assessment Builder
        </h2>
        <div className="flex gap-3">
          <Button onClick={onCancel} variant="outline" size="md">
            Cancel
          </Button>
          <Button onClick={handleSave} variant="primary" size="md">
            Save Assessment
          </Button>
        </div>
      </div>

      {/* Assessment Settings */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Assessment Settings
        </h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Show Progress Bar
            </label>
            <input
              type="checkbox"
              checked={config.showProgressBar}
              onChange={(e) => setConfig(prev => ({ ...prev, showProgressBar: e.target.checked }))}
              className="rounded border-gray-300"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Allow Back Navigation
            </label>
            <input
              type="checkbox"
              checked={config.allowBackNavigation}
              onChange={(e) => setConfig(prev => ({ ...prev, allowBackNavigation: e.target.checked }))}
              className="rounded border-gray-300"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Result Display Style
            </label>
            <select
              value={config.resultDisplayStyle}
              onChange={(e) => setConfig(prev => ({ 
                ...prev, 
                resultDisplayStyle: e.target.value as 'simple' | 'detailed' | 'performance' 
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="simple">Simple</option>
              <option value="detailed">Detailed</option>
              <option value="performance">Performance</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Passing Score (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={config.scoring.passingScore}
              onChange={(e) => setConfig(prev => ({ 
                ...prev, 
                scoring: { ...prev.scoring, passingScore: parseInt(e.target.value) || 70 }
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Show Correct Answers
            </label>
            <input
              type="checkbox"
              checked={config.scoring.showCorrectAnswers}
              onChange={(e) => setConfig(prev => ({ 
                ...prev, 
                scoring: { ...prev.scoring, showCorrectAnswers: e.target.checked }
              }))}
              className="rounded border-gray-300"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Show Score
            </label>
            <input
              type="checkbox"
              checked={config.scoring.showScore}
              onChange={(e) => setConfig(prev => ({ 
                ...prev, 
                scoring: { ...prev.scoring, showScore: e.target.checked }
              }))}
              className="rounded border-gray-300"
            />
          </div>
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Questions ({config.questions.length})
          </h3>
          <Button onClick={addQuestion} variant="outline" size="md">
            + Add Question
          </Button>
        </div>

        {config.questions.map((question, questionIndex) => (
          <div key={question.id || `question-${questionIndex}`} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Question {question.order}
                  </span>
                  <input
                    type="text"
                    value={question.question}
                    onChange={(e) => updateQuestion(question.id || `question-${questionIndex}`, { question: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    placeholder="Enter question text"
                  />
                </div>
                
                {/* Options */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Options ({question.options.length})
                    </span>
                    <Button 
                      onClick={() => addOption(question.id || `question-${questionIndex}`)} 
                      variant="outline" 
                      size="sm"
                    >
                      + Add Option
                    </Button>
                  </div>
                  
                  {question.options.map((option, optionIndex) => (
                    <div key={option.id || `option-${optionIndex}`} className="flex items-center gap-3">
                      <input
                        type="radio"
                        name={`correct_${question.id || `question-${questionIndex}`}`}
                        checked={option.isCorrect}
                        onChange={() => setCorrectAnswer(question.id || `question-${questionIndex}`, option.id || `option-${optionIndex}`)}
                        className="text-blue-600"
                      />
                      <input
                        type="text"
                        value={option.text}
                        onChange={(e) => updateOption(question.id || `question-${questionIndex}`, option.id || `option-${optionIndex}`, { text: e.target.value })}
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                        placeholder="Enter option text"
                      />
                      <Button
                        onClick={() => deleteOption(question.id || `question-${questionIndex}`, option.id || `option-${optionIndex}`)}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                      >
                        Delete
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex flex-col gap-2 ml-4">
                <Button
                  onClick={() => deleteQuestion(question.id || `question-${questionIndex}`)}
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700"
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Save Button */}
      <div className="flex justify-end mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="flex gap-3">
          <Button onClick={onCancel} variant="outline" size="md">
            Cancel
          </Button>
          <Button onClick={handleSave} variant="primary" size="md">
            Save Assessment
          </Button>
        </div>
      </div>
    </div>
  );
} 