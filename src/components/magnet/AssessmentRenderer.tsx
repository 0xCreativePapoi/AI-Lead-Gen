"use client";

import React, { useState, useEffect } from 'react';
import { AssessmentConfig, AssessmentQuestion, AssessmentOption, AssessmentSubmission } from '@/types/assessment';
import Button from '@/components/ui/button/Button';

interface AssessmentRendererProps {
  config: AssessmentConfig;
  onComplete?: (submission: AssessmentSubmission) => void;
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
    assessmentAnswers: any[];
    calculatedResult: AssessmentSubmission;
    formId: string;
    formName: string;
  }) => void;
  onGateBeforeContinue?: (assessmentData: { answers: { [questionId: string]: string }; calculatedResult: AssessmentSubmission }) => void;
}

export default function AssessmentRenderer({ 
  config, 
  onComplete, 
  styling, 
  gatingStrategy, 
  leadForms, 
  onLeadCapture, 
  onGateBeforeContinue 
}: AssessmentRendererProps) {
  // Validate config to prevent runtime errors
  if (!config || !config.questions || !Array.isArray(config.questions) || config.questions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
        <div className="text-6xl mb-4">⚠️</div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Assessment Not Configured
        </h2>
        <p className="text-gray-600 dark:text-gray-300">
          This assessment needs to be configured with questions and options.
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
          Please customize the assessment to add content.
        </p>
      </div>
    );
  }

  // Validate that all questions have options
  const hasValidQuestions = config.questions.every(q => 
    q && q.options && Array.isArray(q.options) && q.options.length > 0
  );

  if (!hasValidQuestions) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
        <div className="text-6xl mb-4">⚠️</div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Assessment Incomplete
        </h2>
        <p className="text-gray-600 dark:text-gray-300">
          Some questions are missing options or are not properly configured.
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
          Please customize the assessment to add question options.
        </p>
      </div>
    );
  }

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [questionId: string]: string }>({});
  const [showResults, setShowResults] = useState(false);
  const [calculatedResult, setCalculatedResult] = useState<AssessmentSubmission | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadFormData, setLeadFormData] = useState<Record<string, any>>({});
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);

  const currentQuestion = config.questions[currentQuestionIndex];
  const totalQuestions = config.questions.length;
  const progress = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  const handleAnswerSelect = (optionId: string) => {
    const questionId = currentQuestion.id || `question-${currentQuestionIndex}`;
    setAnswers(prev => ({
      ...prev,
      [questionId]: optionId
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
    const totalQuestions = config.questions.length;
    let correctAnswers = 0;
    let incorrectAnswers = 0;
    
    const assessmentAnswers = config.questions.map((question, questionIndex) => {
      const questionId = question.id || `question-${questionIndex}`;
      const selectedOptionId = answers[questionId];
      const selectedOption = question.options.find(opt => opt.id === selectedOptionId);
      const correctOption = question.options.find(opt => opt.isCorrect);
      
      const isCorrect = selectedOption?.isCorrect || false;
      
      if (isCorrect) {
        correctAnswers++;
      } else {
        incorrectAnswers++;
      }
      
      return {
        questionId: questionId,
        optionId: selectedOptionId || '',
        isCorrect,
        correctOptionId: correctOption?.id || ''
      };
    });
    
    const score = Math.round((correctAnswers / totalQuestions) * 100);
    const passed = score >= config.scoring.passingScore;
    
    // Determine performance level
    let performance: 'excellent' | 'good' | 'average' | 'below_average' | 'poor';
    if (score >= 90) performance = 'excellent';
    else if (score >= 80) performance = 'good';
    else if (score >= 70) performance = 'average';
    else if (score >= 60) performance = 'below_average';
    else performance = 'poor';
    
    const result: AssessmentSubmission = {
      answers: assessmentAnswers,
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      score,
      passed,
      performance
    };
    
    setCalculatedResult(result);
    
    // Check if we need to show lead form for gate-output
    if (gatingStrategy?.type === "gate-output" && onLeadCapture) {
      setShowLeadForm(true);
    } else {
      setShowResults(true);
    }

    // Call onComplete callback if provided (for non-gated assessments)
    if (onComplete && gatingStrategy?.type !== "gate-output") {
      onComplete(result);
    }
  };

  const restartAssessment = () => {
    setCurrentQuestionIndex(0);
    setAnswers({});
    setShowResults(false);
    setCalculatedResult(null);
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
        
        // Prepare assessment answers for lead capture
        const assessmentAnswers = config.questions.map(question => {
          const selectedOptionId = answers[question.id];
          const selectedOption = question.options.find(opt => opt.id === selectedOptionId);
          const correctOption = question.options.find(opt => opt.isCorrect);
          
          return {
            question: question.question,
            answer: selectedOption?.text || 'Not answered',
            correctAnswer: correctOption?.text || 'Unknown',
            isCorrect: selectedOption?.isCorrect || false,
            questionType: 'assessment',
            options: question.options.map(opt => opt.text)
          };
        });
        
        // Call the lead capture callback
        onLeadCapture({
          contactInfo: leadFormData,
          assessmentAnswers: assessmentAnswers,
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

  // Show lead form for gate-output assessments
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
            Unlock Your Assessment Results
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Enter your information to see your performance results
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
              Back to Assessment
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

  // Show results
  if (showResults && calculatedResult) {
    const { score, correctAnswers, incorrectAnswers, passed, performance } = calculatedResult;
    
    const getPerformanceColor = () => {
      switch (performance) {
        case 'excellent': return 'text-green-600 dark:text-green-400';
        case 'good': return 'text-blue-600 dark:text-blue-400';
        case 'average': return 'text-yellow-600 dark:text-yellow-400';
        case 'below_average': return 'text-orange-600 dark:text-orange-400';
        case 'poor': return 'text-red-600 dark:text-red-400';
        default: return 'text-gray-600 dark:text-gray-400';
      }
    };

    const getPerformanceIcon = () => {
      switch (performance) {
        case 'excellent': return '🏆';
        case 'good': return '🎯';
        case 'average': return '📊';
        case 'below_average': return '⚠️';
        case 'poor': return '📉';
        default: return '📊';
      }
    };

    return (
      <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">{getPerformanceIcon()}</div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Assessment Complete!
          </h2>
          
          <div className="text-4xl font-bold mb-2" style={{ color: styling?.primaryColor }}>
            {score}%
          </div>
          
          <div className={`text-xl font-semibold mb-2 ${getPerformanceColor()}`}>
            {performance.charAt(0).toUpperCase() + performance.slice(1).replace('_', ' ')} Performance
          </div>
          
          <div className={`text-lg font-medium ${passed ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {passed ? '✅ PASSED' : '❌ DID NOT PASS'}
          </div>
          
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Passing Score: {config.scoring.passingScore}%
          </p>
        </div>

        {/* Score Breakdown */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
            Your Results Breakdown
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {correctAnswers}
              </div>
              <div className="text-sm text-green-600 dark:text-green-400">
                Correct Answers
              </div>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {incorrectAnswers}
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">
                Incorrect Answers
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Results */}
        {config.scoring.showCorrectAnswers && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
              Question-by-Question Results
            </h3>
            <div className="space-y-3">
              {config.questions.map((question, index) => {
                const userAnswer = answers[question.id];
                const userOption = question.options.find(opt => opt.id === userAnswer);
                const correctOption = question.options.find(opt => opt.isCorrect);
                const isCorrect = userOption?.isCorrect || false;
                
                return (
                  <div key={question.id} className={`p-4 rounded-lg border ${
                    isCorrect 
                      ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
                      : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                  }`}>
                    <div className="flex items-start gap-3">
                      <div className={`text-lg ${isCorrect ? 'text-green-600' : 'text-red-600'}`}>
                        {isCorrect ? '✅' : '❌'}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white mb-2">
                          Question {index + 1}: {question.question}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          <div className="mb-1">
                            <strong>Your Answer:</strong> {userOption?.text || 'Not answered'}
                          </div>
                          {!isCorrect && (
                            <div className="text-green-600 dark:text-green-400">
                              <strong>Correct Answer:</strong> {correctOption?.text}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-center gap-3">
          <Button onClick={restartAssessment} variant="outline" size="md">
            Take Assessment Again
          </Button>
          
          {/* Show Continue & Save Lead button for gate-before assessments */}
          {gatingStrategy?.type === "gate-before" && onGateBeforeContinue && calculatedResult && (
            <Button 
              onClick={() => onGateBeforeContinue({ answers, calculatedResult })}
              size="md"
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Continue & Save Lead
            </Button>
          )}
        </div>
      </div>
    );
  }

  // Show assessment questions
  // Additional safety check for currentQuestion
  if (!currentQuestion || !currentQuestion.question) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
        <div className="text-6xl mb-4">⚠️</div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Question Not Found
        </h2>
        <p className="text-gray-600 dark:text-gray-300">
          The current question could not be loaded.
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
          {currentQuestion.options && currentQuestion.options.length > 0 ? (
            currentQuestion.options.map((option, index) => (
              <button
                key={option.id || `option-${index}`}
                onClick={() => handleAnswerSelect(option.id || `option-${index}`)}
                className={`w-full p-4 text-left border rounded-lg transition-all duration-200 hover:shadow-md ${
                  answers[currentQuestion.id] === (option.id || `option-${index}`)
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <span className="text-lg text-gray-900 dark:text-white">
                  {option.text || `Option ${index + 1}`}
                </span>
              </button>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <div className="text-4xl mb-2">⚠️</div>
              <p className="text-sm">No options configured for this question.</p>
              <p className="text-xs mt-2">Please customize the assessment to add question options.</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between items-center">
        <Button
          onClick={goToPreviousQuestion}
          disabled={currentQuestionIndex === 0}
          variant="outline"
          size="md"
        >
          ← Previous
        </Button>
        
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {currentQuestionIndex + 1} of {totalQuestions}
        </div>
        
        <Button
          onClick={goToNextQuestion}
          disabled={!answers[currentQuestion.id || `question-${currentQuestionIndex}`]}
          variant="primary"
          size="md"
        >
          {currentQuestionIndex === totalQuestions - 1 ? 'See Results' : 'Next →'}
        </Button>
      </div>
    </div>
  );
} 