export interface AssessmentOption {
  id: string;
  text: string;
  isCorrect: boolean;
  order: number;
}

export interface AssessmentQuestion {
  id: string;
  question: string;
  order: number;
  options: AssessmentOption[];
}

export interface AssessmentConfig {
  questions: AssessmentQuestion[];
  showProgressBar: boolean;
  allowBackNavigation: boolean;
  resultDisplayStyle: 'simple' | 'detailed' | 'performance';
  scoring: {
    passingScore: number; // Percentage threshold (e.g., 70)
    showCorrectAnswers: boolean;
    showScore: boolean;
    showPercentage: boolean;
  };
}

export interface AssessmentAnswer {
  questionId: string;
  optionId: string;
  isCorrect: boolean;
  correctOptionId: string;
}

export interface AssessmentSubmission {
  answers: AssessmentAnswer[];
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  score: number; // Percentage
  passed: boolean;
  performance: 'excellent' | 'good' | 'average' | 'below_average' | 'poor';
}

export interface AssessmentMagnet {
  id: string;
  title: string;
  description?: string;
  type: 'assessment';
  config: AssessmentConfig;
  gatingStrategy?: {
    type: 'no-gate' | 'gate-before' | 'gate-output';
  };
  leadForms?: any[];
} 