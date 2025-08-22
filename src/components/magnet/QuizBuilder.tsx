"use client";

import React, { useState, useEffect } from 'react';
import { QuizConfig, QuizResult, QuizQuestion, QuizOption } from '@/types/quiz';
import Button from '@/components/ui/button/Button';

interface QuizBuilderProps {
  initialConfig?: QuizConfig;
  onSave: (config: QuizConfig) => void;
  onCancel: () => void;
}

const defaultQuizConfig: QuizConfig = {
  results: [
    {
      id: 'result-1',
      name: 'Result 1',
      description: 'Description for result 1',
      nextSteps: 'Next steps for result 1',
      color: '#3B82F6',
      order: 1
    },
    {
      id: 'result-2',
      name: 'Result 2',
      description: 'Description for result 2',
      nextSteps: 'Next steps for result 2',
      color: '#10B981',
      order: 2
    },
    {
      id: 'result-3',
      name: 'Result 3',
      description: 'Description for result 3',
      nextSteps: 'Next steps for result 3',
      color: '#F59E0B',
      order: 3
    }
  ],
  questions: [
    {
      id: 'question-1',
      question: 'Sample question 1?',
      order: 1,
      options: [
        {
          id: 'option-1-1',
          text: 'Option 1',
          scores: { 'result-1': 2, 'result-2': 1, 'result-3': 0 },
          order: 1
        },
        {
          id: 'option-1-2',
          text: 'Option 2',
          scores: { 'result-1': 0, 'result-2': 2, 'result-3': 1 },
          order: 2
        },
        {
          id: 'option-1-3',
          text: 'Option 3',
          scores: { 'result-1': 1, 'result-2': 0, 'result-3': 2 },
          order: 3
        }
      ]
    }
  ],
  showProgressBar: true,
  allowBackNavigation: true,
  resultDisplayStyle: 'detailed'
};

export default function QuizBuilder({ initialConfig, onSave, onCancel }: QuizBuilderProps) {
  const [config, setConfig] = useState<QuizConfig>(initialConfig || defaultQuizConfig);
  const [activeTab, setActiveTab] = useState<'results' | 'questions' | 'settings'>('results');

  const updateResult = (resultId: string, updates: Partial<QuizResult>) => {
    setConfig(prev => ({
      ...prev,
      results: prev.results.map(result =>
        result.id === resultId ? { ...result, ...updates } : result
      )
    }));
  };

  const addResult = () => {
    const newResult: QuizResult = {
      id: `result-${Date.now()}`,
      name: `Result ${config.results.length + 1}`,
      description: 'Description for this result',
      nextSteps: 'Next steps for this result',
      color: `#${Math.floor(Math.random()*16777215).toString(16)}`,
      order: config.results.length + 1
    };
    setConfig(prev => ({
      ...prev,
      results: [...prev.results, newResult]
    }));
  };

  const removeResult = (resultId: string) => {
    if (config.results.length <= 1) return; // Keep at least one result
    
    setConfig(prev => ({
      ...prev,
      results: prev.results.filter(r => r.id !== resultId),
      questions: prev.questions.map(q => ({
        ...q,
        options: q.options.map(opt => {
          const { [resultId]: removed, ...remainingScores } = opt.scores;
          return { ...opt, scores: remainingScores };
        })
      }))
    }));
  };

  const updateQuestion = (questionId: string, updates: Partial<QuizQuestion>) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === questionId ? { ...q, ...updates } : q
      )
    }));
  };

  const addQuestion = () => {
    const newQuestion: QuizQuestion = {
      id: `question-${Date.now()}`,
      question: 'New question?',
      order: config.questions.length + 1,
      options: config.results.map((result, index) => ({
        id: `option-${Date.now()}-${index}`,
        text: `Option ${index + 1}`,
        scores: config.results.reduce((acc, r) => ({ ...acc, [r.id]: index === 0 ? 2 : 0 }), {}),
        order: index + 1
      }))
    };
    setConfig(prev => ({
      ...prev,
      questions: [...prev.questions, newQuestion]
    }));
  };

  const removeQuestion = (questionId: string) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.filter(q => q.id !== questionId)
    }));
  };

  const updateOption = (questionId: string, optionId: string, updates: Partial<QuizOption>) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === questionId ? {
          ...q,
          options: q.options.map(opt =>
            opt.id === optionId ? { ...opt, ...updates } : opt
          )
        } : q
      )
    }));
  };

  const addOption = (questionId: string) => {
    const question = config.questions.find(q => q.id === questionId);
    if (!question) return;

    // Limit options to 8
    if (question.options.length >= 8) {
      return;
    }

    const newOption: QuizOption = {
      id: `option-${Date.now()}`,
      text: 'New option',
      scores: config.results.reduce((acc, r) => ({ ...acc, [r.id]: 0 }), {}),
      order: question.options.length + 1
    };

    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === questionId ? {
          ...q,
          options: [...q.options, newOption]
        } : q
      )
    }));
  };

  const removeOption = (questionId: string, optionId: string) => {
    const question = config.questions.find(q => q.id === questionId);
    if (!question || question.options.length <= 2) return; // Keep at least 2 options

    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === questionId ? {
          ...q,
          options: q.options.filter(opt => opt.id !== optionId)
        } : q
      )
    }));
  };

  const updateScore = (questionId: string, optionId: string, resultId: string, score: number) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === questionId ? {
          ...q,
          options: q.options.map(opt =>
            opt.id === optionId ? {
              ...opt,
              scores: { ...opt.scores, [resultId]: score }
            } : opt
          )
        } : q
      )
    }));
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Quiz Builder</h2>
        <p className="text-gray-600 dark:text-gray-400">Configure your quiz questions, results, and scoring</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 mb-6 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
        <button
          onClick={() => setActiveTab('results')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'results'
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          Results ({config.results.length})
        </button>
        <button
          onClick={() => setActiveTab('questions')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'questions'
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          Questions ({config.questions.length})
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'settings'
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          Settings
        </button>
      </div>

      {/* Results Tab */}
      {activeTab === 'results' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Quiz Results</h3>
            <Button onClick={addResult} variant="primary" size="sm">
              Add Result
            </Button>
          </div>
          
          <div className="grid gap-4">
            {config.results.map((result, index) => (
              <div key={result.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="flex items-center gap-4 mb-4">
                  <input
                    type="color"
                    value={result.color}
                    onChange={(e) => updateResult(result.id, { color: e.target.value })}
                    className="w-12 h-8 rounded border border-gray-300 dark:border-gray-600"
                  />
                  <input
                    type="text"
                    value={result.name}
                    onChange={(e) => updateResult(result.id, { name: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    placeholder="Result name"
                  />
                  <button
                    onClick={() => removeResult(result.id)}
                    className="px-3 py-2 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                    disabled={config.results.length <= 1}
                  >
                    Remove
                  </button>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Description
                    </label>
                    <textarea
                      value={result.description}
                      onChange={(e) => updateResult(result.id, { description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      rows={2}
                      placeholder="Describe what this result means"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Next Steps
                    </label>
                    <textarea
                      value={result.nextSteps}
                      onChange={(e) => updateResult(result.id, { nextSteps: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      rows={2}
                      placeholder="What should users do next with this result?"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Questions Tab */}
      {activeTab === 'questions' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Quiz Questions</h3>
            <Button onClick={addQuestion} variant="primary" size="sm">
              Add Question
            </Button>
          </div>
          
          <div className="space-y-6">
            {config.questions.map((question, qIndex) => (
              <div key={question.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-md font-medium text-gray-900 dark:text-white">
                    Question {qIndex + 1}
                  </h4>
                  <button
                    onClick={() => removeQuestion(question.id)}
                    className="px-3 py-2 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                  >
                    Remove
                  </button>
                </div>
                
                <div className="mb-4">
                  <textarea
                    value={question.question}
                    onChange={(e) => updateQuestion(question.id, { question: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    rows={2}
                    placeholder="Enter your question"
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Options ({question.options.length}/8)
                      </h5>
                      {question.options.length >= 6 && (
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          question.options.length >= 8 
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300' 
                            : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300'
                        }`}>
                          {question.options.length >= 8 ? 'Limit Reached' : 'Approaching Limit'}
                        </span>
                      )}
                    </div>
                    <Button 
                      onClick={() => addOption(question.id)} 
                      variant="outline" 
                      size="sm"
                      disabled={question.options.length >= 8}
                      className={question.options.length >= 8 ? "opacity-50 cursor-not-allowed" : ""}
                    >
                      {question.options.length >= 8 ? "Max Options (8)" : "Add Option"}
                    </Button>
                  </div>
                  
                  {question.options.map((option, oIndex) => (
                    <div key={option.id} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                      {/* Option Text - Full Width */}
                      <div className="mb-3">
                        <input
                          type="text"
                          value={option.text}
                          onChange={(e) => updateOption(question.id, option.id, { text: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                          placeholder="Option text"
                        />
                      </div>
                      
                      {/* Scoring Section - Responsive Grid */}
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                            {config.results.map((result) => (
                              <div key={result.id} className="flex flex-col items-center gap-1">
                                <span className="text-xs text-gray-500 dark:text-gray-400 text-center truncate w-full">
                                  {result.name}
                                </span>
                                <input
                                  type="number"
                                  value={option.scores[result.id] || 0}
                                  onChange={(e) => updateScore(question.id, option.id, result.id, parseInt(e.target.value) || 0)}
                                  className="w-12 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-center text-sm"
                                  min="0"
                                  max="10"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                        
                        <button
                          onClick={() => removeOption(question.id, option.id)}
                          className="ml-3 px-3 py-2 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/20 rounded-md hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                          disabled={question.options.length <= 2}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Quiz Settings</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Show Progress Bar
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Display a progress bar during the quiz
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.showProgressBar}
                onChange={(e) => setConfig(prev => ({ ...prev, showProgressBar: e.target.checked }))}
                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Allow Back Navigation
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Let users go back to previous questions
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.allowBackNavigation}
                onChange={(e) => setConfig(prev => ({ ...prev, allowBackNavigation: e.target.checked }))}
                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Result Display Style
              </label>
              <select
                value={config.resultDisplayStyle}
                onChange={(e) => setConfig(prev => ({ ...prev, resultDisplayStyle: e.target.value as any }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                <option value="simple">Simple</option>
                <option value="detailed">Detailed</option>
                <option value="visual">Visual</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button onClick={() => onSave(config)} variant="primary">
          Save Quiz Configuration
        </Button>
      </div>
    </div>
  );
} 