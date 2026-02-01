/**
 * TypeScript Type Definitions
 * 
 * All data models for the AI education platform.
 */

// ============================================
// Job/Pipeline Types
// ============================================

export type JobStatus = 
  | 'pending'
  | 'validating'
  | 'analyzing'
  | 'planning'
  | 'generating_visuals'
  | 'generating_video'
  | 'quality_check'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type AgentType =
  | 'input_validator'
  | 'problem_analyzer'
  | 'lesson_planner'
  | 'visual_generator'
  | 'video_teacher'
  | 'quality_control';

export interface PipelineStage {
  agent: AgentType;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface Job {
  id: string;
  userId: string;
  status: JobStatus;
  input: LessonInput;
  output?: LessonOutput;
  stages: PipelineStage[];
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  error?: string;
  retryCount: number;
  qualityScore?: number;
}

// ============================================
// Input Types
// ============================================

export interface LessonInput {
  type: 'text' | 'image' | 'both';
  text?: string;
  imageUrl?: string;
  imageBase64?: string;
  mimeType?: string;
  subjectHint?: string;
  difficultyPreference?: 'beginner' | 'intermediate' | 'advanced';
  language?: string;
}

// ============================================
// Output Types
// ============================================

export interface LessonOutput {
  notes: SmartNotes;
  mindMap: MindMap;
  visuals: Visuals;
  video: VideoLesson;
  metadata: OutputMetadata;
}

export interface SmartNotes {
  title: string;
  subject: string;
  concepts: Concept[];
  formulas: Formula[];
  examples: Example[];
  summary: string;
  keyTakeaways: string[];
  readingTimeMinutes: number;
}

export interface Concept {
  id: string;
  name: string;
  description: string;
  importance: 'core' | 'supporting' | 'advanced';
}

export interface Formula {
  id: string;
  name: string;
  expression: string;
  explanation: string;
  variables: Variable[];
}

export interface Variable {
  symbol: string;
  meaning: string;
}

export interface Example {
  id: string;
  problem: string;
  solution: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface MindMap {
  rootNode: MindMapNode;
  connections: MindMapConnection[];
}

export interface MindMapNode {
  id: string;
  label: string;
  type: 'root' | 'concept' | 'subconcept' | 'example';
  description?: string;
  x?: number;
  y?: number;
}

export interface MindMapConnection {
  from: string;
  to: string;
  label?: string;
}

export interface Visuals {
  diagrams: Diagram[];
  images: GeneratedImage[];
}

export interface Diagram {
  id: string;
  type: 'flowchart' | 'graph' | 'geometry' | 'annotation';
  title: string;
  description: string;
  svgUrl?: string;
  imageUrl?: string;
}

export interface GeneratedImage {
  id: string;
  prompt: string;
  url: string;
  altText: string;
}

export interface VideoLesson {
  id: string;
  url: string;
  thumbnailUrl: string;
  durationSeconds: number;
  transcript: string;
  chapters: VideoChapter[];
}

export interface VideoChapter {
  title: string;
  startTime: number;
  endTime: number;
}

export interface OutputMetadata {
  subject: string;
  topics: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedTimeMinutes: number;
  qualityScore: number;
  generatedAt: Date;
  modelVersion: string;
}

// ============================================
// User Types
// ============================================

export interface User {
  id: string;
  email?: string;
  displayName?: string;
  isAnonymous: boolean;
  createdAt: Date;
  lastActiveAt: Date;
  preferences: UserPreferences;
  stats: UserStats;
}

export interface UserPreferences {
  defaultLanguage: string;
  preferredDifficulty: 'beginner' | 'intermediate' | 'advanced';
  emailNotifications: boolean;
}

export interface UserStats {
  totalLessons: number;
  totalStudyTimeMinutes: number;
  favoriteSubjects: string[];
  streakDays: number;
}

// ============================================
// API Request/Response Types
// ============================================

export interface CreateLessonRequest {
  text?: string;
  subjectHint?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  language?: string;
}

export interface CreateLessonResponse {
  success: true;
  data: {
    jobId: string;
    status: JobStatus;
    message: string;
    estimatedTimeSeconds: number;
  };
}

export interface GetStatusResponse {
  success: true;
  data: {
    jobId: string;
    status: JobStatus;
    progress: number;
    currentStage?: string;
    stages: PipelineStage[];
    startedAt: Date;
    estimatedCompletionAt?: Date;
  };
}

export interface GetResultResponse {
  success: true;
  data: {
    jobId: string;
    status: JobStatus;
    output?: LessonOutput;
    error?: string;
  };
}

// ============================================
// AI Agent Types
// ============================================

export interface AnalysisResult {
  subject: string;
  topics: string[];
  concepts: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  prerequisites: string[];
  estimatedTimeMinutes: number;
}

export interface LessonPlan {
  outline: LessonSection[];
  learningObjectives: string[];
  keyPoints: string[];
  teachingScript: string;
}

export interface LessonSection {
  title: string;
  content: string;
  durationMinutes: number;
  visualAids: string[];
}

export interface QualityCheckResult {
  score: number;
  passed: boolean;
  issues: string[];
  suggestions: string[];
}
