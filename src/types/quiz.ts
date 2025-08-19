export interface QuizResult {
  id: string;
  name: string;
  description: string;
  nextSteps: string;
  color?: string;
  order: number;
}

export interface QuizOption {
  id: string;
  text: string;
  scores: { [resultId: string]: number };
  order: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  order: number;
  options: QuizOption[];
}

export interface QuizConfig {
  results: QuizResult[];
  questions: QuizQuestion[];
  showProgressBar: boolean;
  allowBackNavigation: boolean;
  resultDisplayStyle: 'simple' | 'detailed' | 'visual';
}

export interface QuizAnswer {
  questionId: string;
  optionId: string;
  score: number;
}

export interface QuizSubmission {
  answers: QuizAnswer[];
  calculatedResult: QuizResult;
  resultScores: { [resultId: string]: number };
  totalScore: number;
}

export interface QuizMagnet {
  id: string;
  title: string;
  description?: string;
  type: 'quiz';
  config: QuizConfig;
  gatingStrategy?: {
    type: 'no-gate' | 'gate-before' | 'gate-output';
  };
  leadForms?: any[];
} 