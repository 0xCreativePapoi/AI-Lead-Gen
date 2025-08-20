"use client";

import React, { useState, useEffect } from 'react';
import { QuizConfig, QuizResult, QuizQuestion, QuizOption, QuizSubmission } from '@/types/quiz';
import Button from '@/components/ui/button/Button';

interface QuizRendererProps {
  config: QuizConfig;
  onComplete?: (submission: QuizSubmission) => void;
  styling?: {
    primaryColor?: string;
    backgroundColor?: string;
    textColor?: string;
    buttonTextColor?: string;
  };
  gatingStrategy?: {
    type: "no-gate" | "gate-before" | "gate-output";
    leadFormId?: string;
    ctaText?: string;
  };
  leadForms?: Array<{
    id: string;
    name: string;
    fields: Array<{
      id: string;
      type: "email" | "text" | "phone" | "name";
      label: string;
      placeholder: string;
      required: boolean;
    }>;
  }>;
  onLeadCapture?: (leadData: {
    contactInfo: Record<string, any>;
    quizAnswers: any[];
    calculatedResult: QuizResult;
    formId: string;
    formName: string;
  }) => void;
}

export default function QuizRenderer({ config, onComplete, styling, gatingStrategy, leadForms, onLeadCapture }: QuizRendererProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [questionId: string]: string }>({});
  const [showResults, setShowResults] = useState(false);
  const [calculatedResult, setCalculatedResult] = useState<QuizResult | null>(null);
  const [resultScores, setResultScores] = useState<{ [resultId: string]: number }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadFormData, setLeadFormData] = useState<Record<string, any>>({});
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);

  const currentQuestion = config.questions[currentQuestionIndex];
  const totalQuestions = config.questions.length;
  const progress = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  const handleAnswerSelect = (optionId: string) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: optionId
    }));
  };

  const goToNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      calculateResults();
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const calculateResults = () => {
    const scores: { [resultId: string]: number } = {};
    
    // Initialize scores for all results
    config.results.forEach(result => {
      scores[result.id] = 0;
    });

    // Calculate scores based on answers
    Object.entries(answers).forEach(([questionId, optionId]) => {
      const question = config.questions.find(q => q.id === questionId);
      if (question) {
        const option = question.options.find(opt => opt.id === optionId);
        if (option) {
          Object.entries(option.scores).forEach(([resultId, score]) => {
            scores[resultId] = (scores[resultId] || 0) + score;
          });
        }
      }
    });

    // Find the highest scoring result
    const highestScore = Math.max(...Object.values(scores));
    const winningResult = config.results.find(result => scores[result.id] === highestScore);

    setResultScores(scores);
    setCalculatedResult(winningResult || config.results[0]);
    
    // Check if we need to show lead form for gate-output
    if (gatingStrategy?.type === "gate-output" && onLeadCapture) {
      setShowLeadForm(true);
    } else {
      setShowResults(true);
    }

    // Call onComplete callback if provided (for non-gated quizzes)
    if (onComplete && winningResult && gatingStrategy?.type !== "gate-output") {
      const submission: QuizSubmission = {
        answers: Object.entries(answers).map(([questionId, optionId]) => {
          const question = config.questions.find(q => q.id === questionId);
          const option = question?.options.find(opt => opt.id === optionId);
          return {
            questionId,
            optionId,
            score: option?.scores[winningResult.id] || 0
          };
        }),
        calculatedResult: winningResult,
        resultScores: scores,
        totalScore: highestScore
      };
      onComplete(submission);
    }
  };

  const restartQuiz = () => {
    setCurrentQuestionIndex(0);
    setAnswers({});
    setShowResults(false);
    setCalculatedResult(null);
    setResultScores({});
    setShowLeadForm(false);
  };

  const handleLeadFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingLead(true);
    
    try {
      if (onLeadCapture && calculatedResult) {
        // Get selected lead form
        const selectedForm = leadForms?.find(form => form.id === gatingStrategy?.leadFormId);
        
        if (!selectedForm) {
          console.error('No lead form found');
          return;
        }
        
        // Prepare quiz answers for lead capture
        const quizAnswers = Object.entries(answers).map(([questionId, optionId]) => {
          const question = config.questions.find(q => q.id === questionId);
          const option = question?.options.find(opt => opt.id === optionId);
          return {
            question: question?.question || 'Unknown Question',
            answer: option?.text || 'Unknown Answer',
            questionType: 'quiz',
            options: question?.options.map(opt => opt.text) || []
          };
        });
        
        // Call the lead capture callback
        onLeadCapture({
          contactInfo: leadFormData,
          quizAnswers: quizAnswers,
          calculatedResult: calculatedResult,
          formId: selectedForm.id,
          formName: selectedForm.name
        });
        
        // Hide lead form and show results
        setShowLeadForm(false);
        setShowResults(true);
      }
    } catch (error) {
      console.error('Error submitting lead form:', error);
    } finally {
      setIsSubmittingLead(false);
    }
  };

  // Show lead form for gate-output quizzes
  if (showLeadForm && calculatedResult && gatingStrategy?.type === "gate-output") {
    const selectedForm = leadForms?.find(form => form.id === gatingStrategy.leadFormId);
    
    if (!selectedForm) {
      return (
        <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
          <div className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Lead Capture Form Not Configured
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              Please contact the administrator to set up the lead capture form.
            </p>
          </div>
        </div>
      );
    }
    
    return (
      <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Unlock Your Quiz Results
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Enter your information to see your personalized results for: <strong>{calculatedResult.name}</strong>
          </p>
        </div>
        
        <form onSubmit={handleLeadFormSubmit} className="space-y-4">
          {selectedForm.fields.map((field) => (
            <div key={field.id}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              <input
                type={field.type === 'email' ? 'email' : 'text'}
                value={leadFormData[field.id] || ''}
                onChange={(e) => setLeadFormData(prev => ({ ...prev, [field.id]: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                placeholder={field.placeholder}
                required={field.required}
              />
            </div>
          ))}
          
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setShowLeadForm(false)}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Back to Quiz
            </button>
            <button
              type="submit"
              disabled={isSubmittingLead}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmittingLead ? 'Submitting...' : '🔓 See Results'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (showResults && calculatedResult) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
        <div className="text-center mb-8">
          <div 
            className="w-24 h-24 mx-auto mb-4 rounded-full flex items-center justify-center text-3xl font-bold text-white"
            style={{ backgroundColor: calculatedResult.color || '#3B82F6' }}
          >
            {calculatedResult.name.charAt(0)}
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            You are a {calculatedResult.name}!
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            {calculatedResult.description}
          </p>
        </div>

        {config.resultDisplayStyle === 'detailed' && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
              Your Results Breakdown
            </h3>
            <div className="space-y-3">
              {config.results.map((result) => (
                <div key={result.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: result.color || '#6B7280' }}
                    />
                    <span className="font-medium text-gray-900 dark:text-white">
                      {result.name}
                    </span>
                  </div>
                  <span className="text-lg font-bold text-gray-900 dark:text-white">
                    {resultScores[result.id] || 0} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-3">
            Next Steps
          </h3>
          <p className="text-blue-800 dark:text-blue-200">
            {calculatedResult.nextSteps}
          </p>
        </div>

        <div className="flex justify-center">
          <Button onClick={restartQuiz} variant="outline" size="md">
            Take Quiz Again
          </Button>
        </div>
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
              Question {currentQuestionIndex + 1} of {totalQuestions}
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
                backgroundColor: styling?.primaryColor || '#3B82F6'
              }}
            />
          </div>
        </div>
      )}

      {/* Question */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
          {currentQuestion.question}
        </h2>
        
        <div className="space-y-3">
          {currentQuestion.options.map((option) => (
            <button
              key={option.id}
              onClick={() => handleAnswerSelect(option.id)}
              className={`w-full p-4 text-left border rounded-lg transition-all duration-200 hover:shadow-md ${
                answers[currentQuestion.id] === option.id
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <span className="text-lg text-gray-900 dark:text-white">
                {option.text}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        {config.allowBackNavigation && currentQuestionIndex > 0 ? (
          <Button onClick={goToPreviousQuestion} variant="outline">
            Previous
          </Button>
        ) : (
          <div />
        )}
        
        <Button 
          onClick={goToNextQuestion}
          variant="primary"
          disabled={!answers[currentQuestion.id]}
          className="ml-auto"
        >
          {currentQuestionIndex === totalQuestions - 1 ? 'See Results' : 'Next'}
        </Button>
      </div>
    </div>
  );
} 