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
}

export default function QuizRenderer({ config, onComplete, styling }: QuizRendererProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [questionId: string]: string }>({});
  const [showResults, setShowResults] = useState(false);
  const [calculatedResult, setCalculatedResult] = useState<QuizResult | null>(null);
  const [resultScores, setResultScores] = useState<{ [resultId: string]: number }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    setShowResults(true);

    // Call onComplete callback if provided
    if (onComplete && winningResult) {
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
  };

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
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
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