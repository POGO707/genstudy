/**
 * Job Queue Service
 * 
 * - Asynchronous job processing
 * - Progress tracking
 * - Retry logic
 * - Result caching
 */

import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/index.js';
import { logger, createModuleLogger } from '../utils/logger.js';
import {
  createJob,
  getJob,
  updateJobStatus,
  updateJobStage,
  saveJobOutput,
} from './firebase.js';
import {
  analyzeProblem,
  generateLessonPlan,
  generateSmartNotes,
  generateMindMap,
  generateVisualPrompts,
  generateVideoScript,
  performQualityCheck,
} from './gemini.js';
import { uploadFile } from './firebase.js';
import type { Job, JobStatus, LessonInput, LessonOutput, PipelineStage } from '../models/types.js';

const queueLogger = createModuleLogger('jobQueue');

// In-memory job processing tracking (use Redis in production)
const activeJobs = new Map<string, AbortController>();

// ============================================
// Job Creation
// ============================================

export const createLessonJob = async (
  userId: string,
  input: LessonInput
): Promise<{ jobId: string; estimatedTimeSeconds: number }> => {
  const jobId = uuidv4();
  
  // Define pipeline stages
  const stages: PipelineStage[] = [
    { agent: 'input_validator', status: 'pending' },
    { agent: 'problem_analyzer', status: 'pending' },
    { agent: 'lesson_planner', status: 'pending' },
    { agent: 'visual_generator', status: 'pending' },
    { agent: 'video_teacher', status: 'pending' },
    { agent: 'quality_control', status: 'pending' },
  ];

  const job: Job = {
    id: jobId,
    userId,
    status: 'pending',
    input,
    stages,
    createdAt: new Date(),
    updatedAt: new Date(),
    retryCount: 0,
  };

  await createJob(job);
  
  // Start processing asynchronously
  processJob(jobId).catch(error => {
    queueLogger.error(`Job ${jobId} processing failed:`, error);
  });

  // Estimate time based on input complexity
  const estimatedTimeSeconds = input.type === 'image' ? 180 : 120;

  queueLogger.info(`Lesson job created: ${jobId}`, {
    userId,
    inputType: input.type,
  });

  return { jobId, estimatedTimeSeconds };
};

// ============================================
// Job Processing Pipeline
// ============================================

const processJob = async (jobId: string): Promise<void> => {
  const abortController = new AbortController();
  activeJobs.set(jobId, abortController);

  const startTime = Date.now();

  try {
    // Fetch job data
    const job = await getJob(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    // Check for cancellation
    if (abortController.signal.aborted) {
      await updateJobStatus(jobId, 'cancelled');
      return;
    }

    queueLogger.info(`Starting job processing: ${jobId}`);

    // Stage 0: Input Validation
    await runStage(jobId, 0, 'validating', async () => {
      validateInput(job.input);
      return { validated: true };
    });

    // Stage 1: Problem Analysis
    const analysis = await runStage(jobId, 1, 'analyzing', async () => {
      const result = await analyzeProblem(
        job.input.text,
        job.input.imageBase64,
        job.input.mimeType
      );
      return result;
    });

    // Stage 2: Lesson Planning
    const lessonPlan = await runStage(jobId, 2, 'planning', async () => {
      const result = await generateLessonPlan(
        analysis,
        job.input.language || 'en'
      );
      return result;
    });

    // Stage 3: Generate Smart Notes & Mind Map (parallel)
    const [smartNotesData, mindMapData] = await Promise.all([
      generateSmartNotes(lessonPlan, analysis),
      generateMindMap(lessonPlan, analysis),
    ]);

    // Stage 3: Visual Generation
    const visualPrompts = await runStage(jobId, 3, 'generating_visuals', async () => {
      const prompts = await generateVisualPrompts(lessonPlan, analysis);
      
      // Generate placeholder visuals (in production, call image generation API)
      const visuals = prompts.map((p, i) => ({
        id: `visual-${i}`,
        prompt: p.prompt,
        url: `https://placeholder.com/visual-${i}.png`, // Replace with actual generation
        altText: p.title,
      }));

      return { prompts, visuals };
    });

    // Stage 4: Video Generation
    const videoData = await runStage(jobId, 4, 'generating_video', async () => {
      const result = await generateVideoScript(
        lessonPlan,
        analysis,
        analysis.estimatedTimeMinutes
      );

      // In production: Call video generation API
      // For now, return placeholder
      return {
        script: result.script,
        chapters: result.chapters,
        videoUrl: 'https://placeholder.com/video.mp4', // Replace with actual generation
        thumbnailUrl: 'https://placeholder.com/thumbnail.jpg',
        durationSeconds: result.chapters.reduce((acc, c) => acc + (c.endTime - c.startTime), 0),
      };
    });

    // Stage 5: Quality Control
    const qualityCheck = await runStage(jobId, 5, 'quality_check', async () => {
      const result = await performQualityCheck(
        {
          notes: JSON.stringify(smartNotesData),
          script: videoData.script,
        },
        analysis
      );
      return result;
    });

    // Check quality threshold
    if (!qualityCheck.passed && qualityCheck.score < config.QUALITY_THRESHOLD) {
      queueLogger.warn(`Job ${jobId} failed quality check`, {
        score: qualityCheck.score,
        issues: qualityCheck.issues,
      });
      
      // Optionally retry or mark as completed with warnings
      if (job.retryCount < config.AI_MAX_RETRIES) {
        await updateJobStatus(jobId, 'failed', {
          error: `Quality check failed: ${qualityCheck.issues.join(', ')}`,
          retryCount: job.retryCount + 1,
        });
        return;
      }
    }

    // Compile final output
    const output: LessonOutput = {
      notes: {
        title: smartNotesData.title,
        subject: analysis.subject,
        concepts: smartNotesData.concepts.map((c: { name: string; description: string; importance: string }) => ({
          id: `concept-${Math.random().toString(36).substr(2, 9)}`,
          ...c,
        })),
        formulas: smartNotesData.formulas.map((f: { name: string; expression: string; explanation: string }) => ({
          id: `formula-${Math.random().toString(36).substr(2, 9)}`,
          ...f,
          variables: [],
        })),
        examples: smartNotesData.examples.map((e: { problem: string; solution: string; explanation: string }) => ({
          id: `example-${Math.random().toString(36).substr(2, 9)}`,
          ...e,
          difficulty: 'medium',
        })),
        summary: smartNotesData.summary,
        keyTakeaways: smartNotesData.keyTakeaways,
        readingTimeMinutes: Math.ceil(
          smartNotesData.summary.split(' ').length / 200
        ),
      },
      mindMap: {
        rootNode: mindMapData.rootNode,
        connections: mindMapData.connections,
      },
      visuals: {
        diagrams: visualPrompts.visuals.map((v: { id: string; prompt: string; url: string; altText: string }) => ({
          id: v.id,
          type: 'illustration',
          title: v.altText,
          description: v.prompt,
          imageUrl: v.url,
        })),
        images: visualPrompts.visuals,
      },
      video: {
        id: `video-${jobId}`,
        url: videoData.videoUrl,
        thumbnailUrl: videoData.thumbnailUrl,
        durationSeconds: videoData.durationSeconds,
        transcript: videoData.script,
        chapters: videoData.chapters,
      },
      metadata: {
        subject: analysis.subject,
        topics: analysis.topics,
        difficulty: analysis.difficulty,
        estimatedTimeMinutes: analysis.estimatedTimeMinutes,
        qualityScore: qualityCheck.score,
        generatedAt: new Date(),
        modelVersion: config.GEMINI_MODEL,
      },
    };

    // Save final output
    await saveJobOutput(jobId, output, qualityCheck.score);

    const duration = Date.now() - startTime;
    queueLogger.info(`Job ${jobId} completed successfully in ${duration}ms`, {
      qualityScore: qualityCheck.score,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    queueLogger.error(`Job ${jobId} failed:`, error);
    
    await updateJobStatus(jobId, 'failed', {
      error: errorMessage,
    });
  } finally {
    activeJobs.delete(jobId);
  }
};

// ============================================
// Stage Runner Helper
// ============================================

const runStage = async <T>(
  jobId: string,
  stageIndex: number,
  status: JobStatus,
  operation: () => Promise<T>
): Promise<T> => {
  const stageStartTime = Date.now();
  
  try {
    // Update job status
    await updateJobStatus(jobId, status);
    
    // Mark stage as running
    await updateJobStage(jobId, stageIndex, {
      status: 'running',
      startedAt: new Date(),
    });

    queueLogger.debug(`Job ${jobId} - Stage ${stageIndex} (${status}) started`);

    // Execute operation
    const result = await operation();

    // Mark stage as completed
    const duration = Date.now() - stageStartTime;
    await updateJobStage(jobId, stageIndex, {
      status: 'completed',
      completedAt: new Date(),
      metadata: { durationMs: duration },
    });

    queueLogger.debug(`Job ${jobId} - Stage ${stageIndex} completed in ${duration}ms`);

    return result;
  } catch (error) {
    // Mark stage as failed
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    await updateJobStage(jobId, stageIndex, {
      status: 'failed',
      completedAt: new Date(),
      error: errorMessage,
    });

    throw error;
  }
};

// ============================================
// Input Validation
// ============================================

const validateInput = (input: LessonInput): void => {
  // Validate text input
  if (input.type === 'text' || input.type === 'both') {
    if (!input.text || input.text.trim().length === 0) {
      throw new Error('Text input is required');
    }
    if (input.text.length > 10000) {
      throw new Error('Text input exceeds maximum length of 10000 characters');
    }
  }

  // Validate image input
  if (input.type === 'image' || input.type === 'both') {
    if (!input.imageBase64) {
      throw new Error('Image data is required');
    }
    // Check base64 size (rough estimate)
    const sizeBytes = (input.imageBase64.length * 3) / 4;
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (sizeBytes > maxSize) {
      throw new Error('Image exceeds maximum size of 10MB');
    }
  }

  // Validate difficulty preference
  const validDifficulties = ['beginner', 'intermediate', 'advanced'];
  if (input.difficultyPreference && !validDifficulties.includes(input.difficultyPreference)) {
    throw new Error(`Invalid difficulty: ${input.difficultyPreference}`);
  }
};

// ============================================
// Job Control Operations
// ============================================

export const cancelJob = async (jobId: string): Promise<boolean> => {
  const controller = activeJobs.get(jobId);
  if (controller) {
    controller.abort();
    activeJobs.delete(jobId);
    await updateJobStatus(jobId, 'cancelled');
    queueLogger.info(`Job ${jobId} cancelled`);
    return true;
  }
  return false;
};

export const getJobStatus = async (jobId: string): Promise<{
  status: JobStatus;
  progress: number;
  currentStage?: string;
  stages: PipelineStage[];
}> => {
  const job = await getJob(jobId);
  if (!job) {
    throw new Error(`Job ${jobId} not found`);
  }

  // Calculate progress
  const completedStages = job.stages.filter(s => s.status === 'completed').length;
  const progress = Math.round((completedStages / job.stages.length) * 100);

  // Find current running stage
  const currentStage = job.stages.find(s => s.status === 'running');

  return {
    status: job.status,
    progress,
    currentStage: currentStage?.agent,
    stages: job.stages,
  };
};

export const getJobResult = async (jobId: string): Promise<{
  status: JobStatus;
  output?: LessonOutput;
  error?: string;
}> => {
  const job = await getJob(jobId);
  if (!job) {
    throw new Error(`Job ${jobId} not found`);
  }

  return {
    status: job.status,
    output: job.output,
    error: job.error,
  };
};
