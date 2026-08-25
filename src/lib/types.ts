export type PipelineStage =
  | 'queued'
  | 'searching'
  | 'qualifying'
  | 'drafting'
  | 'review_ready'
  | 'complete'
  | 'failed';

export type QuestionResult = {
  id: number;
  title: string;
  url: string;
  views: number;
  answer: string;
  wordCount: number;
  status: 'drafted' | 'approved' | 'published';
};

export type ActivityEvent = {
  id: number;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  createdAt: string;
};

export type Campaign = {
  id: string;
  keyword: string;
  targetUrl: string;
  stage: PipelineStage;
  progress: number;
  createdAt: string;
  updatedAt: string;
  error: string | null;
  questions: QuestionResult[];
  events: ActivityEvent[];
};
