/**
 * Google Gemini AI Service
 * 
 * - Multi-modal AI processing (text + vision)
 * - Structured output generation
 * - Retry logic with exponential backoff
 * - Streaming support
 */

import { GoogleGenerativeAI, type GenerativeModel, type GenerationConfig, type SafetySetting } from '@google/generative-ai';
import { config } from '../config/index.js';
import { logger, createModuleLogger } from '../utils/logger.js';
import { AIServiceError } from '../utils/errors.js';
import type { AnalysisResult, LessonPlan, QualityCheckResult } from '../models/types.js';

const geminiLogger = createModuleLogger('gemini');

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

// Default generation config
const defaultConfig: GenerationConfig = {
  temperature: 0.7,
  topP: 0.95,
  topK: 40,
  maxOutputTokens: 8192,
  responseMimeType: 'application/json',
};

// Safety settings
const safetySettings: SafetySetting[] = [
  {
    category: 'HARM_CATEGORY_HARASSMENT',
    threshold: 'BLOCK_MEDIUM_AND_ABOVE',
  },
  {
    category: 'HARM_CATEGORY_HATE_SPEECH',
    threshold: 'BLOCK_MEDIUM_AND_ABOVE',
  },
  {
    category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
    threshold: 'BLOCK_MEDIUM_AND_ABOVE',
  },
  {
    category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
    threshold: 'BLOCK_MEDIUM_AND_ABOVE',
  },
];

// Get model instance
const getModel = (modelName: string = config.GEMINI_MODEL): GenerativeModel => {
  return genAI.getGenerativeModel({
    model: modelName,
    generationConfig: defaultConfig,
    safetySettings,
  });
};

// Retry wrapper with exponential backoff
async function withRetry<T>(
  operation: () => Promise<T>,
  operationName: string,
  maxRetries: number = config.AI_MAX_RETRIES
): Promise<T> {
  let lastError: Error | undefined;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      geminiLogger.debug(`${operationName} - Attempt ${attempt}/${maxRetries}`);
      return await operation();
    } catch (error) {
      lastError = error as Error;
      geminiLogger.warn(
        `${operationName} - Attempt ${attempt} failed: ${lastError.message}`
      );

      // Don't retry on certain errors
      if (lastError.message.includes('SAFETY') || 
          lastError.message.includes('BLOCKED')) {
        throw new AIServiceError(
          'Content blocked by safety filters',
          'SAFETY_BLOCKED',
          false
        );
      }

      if (attempt < maxRetries) {
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
        geminiLogger.debug(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw new AIServiceError(
    `${operationName} failed after ${maxRetries} attempts: ${lastError?.message}`,
    'AI_RETRY_EXHAUSTED',
    true
  );
}

// ============================================
// AGENT 2: Problem Analyzer
// ============================================

export const analyzeProblem = async (
  text?: string,
  imageBase64?: string,
  mimeType?: string
): Promise<AnalysisResult> => {
  const startTime = Date.now();
  
  return withRetry(async () => {
    const model = getModel(config.GEMINI_VISION_MODEL);
    
    const prompt = `Analyze this educational problem and extract key information.
    
Input: ${text || '[Image provided]'}

Provide a JSON response with this structure:
{
  "subject": "Main subject area (e.g., Mathematics, Physics, Chemistry)",
  "topics": ["Specific topics covered"],
  "concepts": ["Key concepts involved"],
  "difficulty": "beginner" | "intermediate" | "advanced",
  "prerequisites": ["What the student should know first"],
  "estimatedTimeMinutes": number
}

Be precise and educational in your analysis.`;

    let result;
    
    if (imageBase64 && mimeType) {
      // Multi-modal analysis with image
      const imagePart = {
        inlineData: {
          data: imageBase64,
          mimeType,
        },
      };
      result = await model.generateContent([prompt, imagePart]);
    } else {
      // Text-only analysis
      result = await model.generateContent(prompt);
    }

    const response = result.response;
    const textResponse = response.text();
    
    // Parse JSON response
    const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from AI');
    }

    const analysis: AnalysisResult = JSON.parse(jsonMatch[0]);
    
    const duration = Date.now() - startTime;
    geminiLogger.info(`Problem analyzed in ${duration}ms`, {
      subject: analysis.subject,
      difficulty: analysis.difficulty,
    });

    return analysis;
  }, 'analyzeProblem');
};

// ============================================
// AGENT 3: Lesson Planner
// ============================================

export const generateLessonPlan = async (
  analysis: AnalysisResult,
  language: string = 'en'
): Promise<LessonPlan> => {
  const startTime = Date.now();
  
  return withRetry(async () => {
    const model = getModel();
    
    const prompt = `Create a comprehensive lesson plan for teaching: ${analysis.topics.join(', ')}

Subject: ${analysis.subject}
Difficulty: ${analysis.difficulty}
Target Language: ${language}
Prerequisites: ${analysis.prerequisites.join(', ')}

Generate a JSON response with:
{
  "outline": [
    {
      "title": "Section title",
      "content": "Detailed explanation",
      "durationMinutes": number,
      "visualAids": ["Suggested visuals"]
    }
  ],
  "learningObjectives": ["What student will learn"],
  "keyPoints": ["Important takeaways"],
  "teachingScript": "Natural, conversational script for video narration"
}

Make explanations clear, engaging, and suitable for ${analysis.difficulty} level students.
Use supportive, encouraging tone. Avoid technical jargon unless explained.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const textResponse = response.text();
    
    const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from AI');
    }

    const lessonPlan: LessonPlan = JSON.parse(jsonMatch[0]);
    
    const duration = Date.now() - startTime;
    geminiLogger.info(`Lesson plan generated in ${duration}ms`);

    return lessonPlan;
  }, 'generateLessonPlan');
};

// ============================================
// AGENT 4: Visual Generator (Text-to-Image Prompts)
// ============================================

export const generateVisualPrompts = async (
  lessonPlan: LessonPlan,
  analysis: AnalysisResult
): Promise<Array<{ title: string; prompt: string; type: string }>> => {
  const startTime = Date.now();
  
  return withRetry(async () => {
    const model = getModel();
    
    const prompt = `Generate image generation prompts for educational visuals about: ${analysis.topics.join(', ')}

Lesson Outline:
${lessonPlan.outline.map(o => `- ${o.title}: ${o.content.substring(0, 100)}...`).join('\n')}

Create 3-5 visual prompts. Return JSON array:
[
  {
    "title": "Descriptive title",
    "prompt": "Detailed image generation prompt for educational diagram/illustration. Clean, minimalist, instructional style. No text in images.",
    "type": "diagram" | "illustration" | "graph" | "annotation"
  }
]

Prompts should be detailed, educational, and suitable for AI image generation.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const textResponse = response.text();
    
    const jsonMatch = textResponse.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from AI');
    }

    const prompts = JSON.parse(jsonMatch[0]);
    
    const duration = Date.now() - startTime;
    geminiLogger.info(`Visual prompts generated in ${duration}ms`, {
      count: prompts.length,
    });

    return prompts;
  }, 'generateVisualPrompts');
};

// ============================================
// AGENT 5: Video Script Generator
// ============================================

export const generateVideoScript = async (
  lessonPlan: LessonPlan,
  analysis: AnalysisResult,
  targetDurationMinutes: number = 4
): Promise<{ script: string; chapters: Array<{ title: string; startTime: number; endTime: number }> }> => {
  const startTime = Date.now();
  
  return withRetry(async () => {
    const model = getModel();
    
    const prompt = `Create a video teaching script for: ${analysis.topics.join(', ')}

Subject: ${analysis.subject}
Target Duration: ${targetDurationMinutes} minutes
Difficulty: ${analysis.difficulty}

Teaching Script Template:
${lessonPlan.teachingScript}

Generate a JSON response:
{
  "script": "Complete video narration script. Conversational, encouraging tone. Include pauses [pause], emphasis [emphasis], and visual cues [show: description]. Script should be ~${targetDurationMinutes * 130} words for ${targetDurationMinutes}-minute video.",
  "chapters": [
    {
      "title": "Chapter title",
      "startTime": 0,
      "endTime": seconds
    }
  ]
}

Script should sound like a patient, supportive tutor explaining concepts clearly.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const textResponse = response.text();
    
    const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from AI');
    }

    const videoData = JSON.parse(jsonMatch[0]);
    
    const duration = Date.now() - startTime;
    geminiLogger.info(`Video script generated in ${duration}ms`, {
      wordCount: videoData.script.split(' ').length,
    });

    return videoData;
  }, 'generateVideoScript');
};

// ============================================
// AGENT 6: Quality Control
// ============================================

export const performQualityCheck = async (
  content: {
    notes?: string;
    script?: string;
    mindMap?: string;
  },
  analysis: AnalysisResult
): Promise<QualityCheckResult> => {
  const startTime = Date.now();
  
  return withRetry(async () => {
    const model = getModel();
    
    const prompt = `Perform a quality check on educational content about: ${analysis.topics.join(', ')}

Target Difficulty: ${analysis.difficulty}

Content to evaluate:
${content.notes ? `Notes: ${content.notes.substring(0, 500)}...` : ''}
${content.script ? `Script: ${content.script.substring(0, 500)}...` : ''}

Return JSON:
{
  "score": 0.0-1.0,
  "passed": boolean,
  "issues": ["Any accuracy or clarity issues"],
  "suggestions": ["Improvements for better teaching"]
}

Score based on:
- Accuracy of information (40%)
- Clarity of explanations (30%)
- Appropriateness for difficulty level (20%)
- Engagement and flow (10%)

Pass threshold: 0.7`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const textResponse = response.text();
    
    const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from AI');
    }

    const qualityCheck: QualityCheckResult = JSON.parse(jsonMatch[0]);
    
    const duration = Date.now() - startTime;
    geminiLogger.info(`Quality check completed in ${duration}ms`, {
      score: qualityCheck.score,
      passed: qualityCheck.passed,
    });

    return qualityCheck;
  }, 'performQualityCheck');
};

// ============================================
// Utility: Generate Smart Notes
// ============================================

export const generateSmartNotes = async (
  lessonPlan: LessonPlan,
  analysis: AnalysisResult
): Promise<{
  title: string;
  concepts: Array<{ name: string; description: string; importance: string }>;
  formulas: Array<{ name: string; expression: string; explanation: string }>;
  examples: Array<{ problem: string; solution: string; explanation: string }>;
  summary: string;
  keyTakeaways: string[];
}> => {
  const startTime = Date.now();
  
  return withRetry(async () => {
    const model = getModel();
    
    const prompt = `Convert this lesson plan into structured study notes:

Subject: ${analysis.subject}
Topics: ${analysis.topics.join(', ')}

Lesson Outline:
${lessonPlan.outline.map(o => o.title + ': ' + o.content).join('\n\n')}

Generate JSON:
{
  "title": "Clear, descriptive title",
  "concepts": [
    {
      "name": "Concept name",
      "description": "Clear explanation",
      "importance": "core" | "supporting" | "advanced"
    }
  ],
  "formulas": [
    {
      "name": "Formula name",
      "expression": "Mathematical expression",
      "explanation": "What it means and when to use"
    }
  ],
  "examples": [
    {
      "problem": "Example problem statement",
      "solution": "Step-by-step solution",
      "explanation": "Why this approach works"
    }
  ],
  "summary": "Concise paragraph summarizing the lesson",
  "keyTakeaways": ["3-5 bullet points of main learnings"]
}

Make notes clear, well-organized, and easy to review.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const textResponse = response.text();
    
    const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from AI');
    }

    const notes = JSON.parse(jsonMatch[0]);
    
    const duration = Date.now() - startTime;
    geminiLogger.info(`Smart notes generated in ${duration}ms`);

    return notes;
  }, 'generateSmartNotes');
};

// ============================================
// Utility: Generate Mind Map Structure
// ============================================

export const generateMindMap = async (
  lessonPlan: LessonPlan,
  analysis: AnalysisResult
): Promise<{
  rootNode: { id: string; label: string; type: string };
  nodes: Array<{ id: string; label: string; type: string; description?: string }>;
  connections: Array<{ from: string; to: string; label?: string }>;
}> => {
  const startTime = Date.now();
  
  return withRetry(async () => {
    const model = getModel();
    
    const prompt = `Create a mind map structure for: ${analysis.topics.join(', ')}

Lesson Outline:
${lessonPlan.outline.map(o => o.title).join('\n')}

Key Concepts:
${lessonPlan.keyPoints.join('\n')}

Generate JSON:
{
  "rootNode": { "id": "root", "label": "Main Topic", "type": "root" },
  "nodes": [
    { "id": "unique-id", "label": "Node label", "type": "concept" | "subconcept" | "example", "description": "Brief description" }
  ],
  "connections": [
    { "from": "parent-id", "to": "child-id", "label": "relationship (optional)" }
  ]
}

Create 8-15 nodes showing concept relationships. Root connects to main concepts, which connect to sub-concepts and examples.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const textResponse = response.text();
    
    const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from AI');
    }

    const mindMap = JSON.parse(jsonMatch[0]);
    
    const duration = Date.now() - startTime;
    geminiLogger.info(`Mind map generated in ${duration}ms`, {
      nodeCount: mindMap.nodes.length,
    });

    return mindMap;
  }, 'generateMindMap');
};
