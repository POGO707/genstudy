/**
 * Firebase Integration Service
 * 
 * - Admin SDK initialization
 * - Firestore database operations
 * - Cloud Storage file operations
 * - Authentication verification
 */

import admin from 'firebase-admin';
import { config } from '../config/index.js';
import { logger, createModuleLogger } from '../utils/logger.js';
import type { Job, User, LessonOutput } from '../models/types.js';

const firebaseLogger = createModuleLogger('firebase');

// Initialize Firebase Admin
const initializeFirebase = () => {
  try {
    // Check if already initialized
    if (admin.apps.length > 0) {
      firebaseLogger.info('Firebase already initialized');
      return admin.app();
    }

    const serviceAccount = {
      projectId: config.FIREBASE_PROJECT_ID,
      privateKey: config.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      clientEmail: config.FIREBASE_CLIENT_EMAIL,
    };

    const app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
      storageBucket: config.FIREBASE_STORAGE_BUCKET,
    });

    firebaseLogger.info('✅ Firebase Admin initialized successfully');
    return app;
  } catch (error) {
    firebaseLogger.error('❌ Firebase initialization failed:', error);
    throw error;
  }
};

// Initialize Firebase
const app = initializeFirebase();

// Export Firebase services
export const db = admin.firestore(app);
export const storage = admin.storage(app);
export const auth = admin.auth(app);

// Configure Firestore settings
db.settings({
  ignoreUndefinedProperties: true,
});

// ============================================
// Job Operations
// ============================================

const JOBS_COLLECTION = 'jobs';

export const createJob = async (job: Job): Promise<void> => {
  try {
    await db.collection(JOBS_COLLECTION).doc(job.id).set({
      ...job,
      createdAt: admin.firestore.Timestamp.fromDate(job.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(job.updatedAt),
      completedAt: job.completedAt 
        ? admin.firestore.Timestamp.fromDate(job.completedAt)
        : null,
    });
    firebaseLogger.info(`Job created: ${job.id}`);
  } catch (error) {
    firebaseLogger.error(`Failed to create job ${job.id}:`, error);
    throw error;
  }
};

export const getJob = async (jobId: string): Promise<Job | null> => {
  try {
    const doc = await db.collection(JOBS_COLLECTION).doc(jobId).get();
    
    if (!doc.exists) {
      return null;
    }

    const data = doc.data()!;
    return {
      ...data,
      id: doc.id,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
      completedAt: data.completedAt?.toDate(),
    } as Job;
  } catch (error) {
    firebaseLogger.error(`Failed to get job ${jobId}:`, error);
    throw error;
  }
};

export const updateJobStatus = async (
  jobId: string,
  status: Job['status'],
  updates?: Partial<Job>
): Promise<void> => {
  try {
    const updateData: Record<string, unknown> = {
      status,
      updatedAt: admin.firestore.Timestamp.now(),
      ...updates,
    };

    if (status === 'completed' || status === 'failed') {
      updateData.completedAt = admin.firestore.Timestamp.now();
    }

    await db.collection(JOBS_COLLECTION).doc(jobId).update(updateData);
    firebaseLogger.info(`Job ${jobId} status updated to: ${status}`);
  } catch (error) {
    firebaseLogger.error(`Failed to update job ${jobId}:`, error);
    throw error;
  }
};

export const updateJobStage = async (
  jobId: string,
  stageIndex: number,
  stageUpdate: Partial<Job['stages'][0]>
): Promise<void> => {
  try {
    const jobRef = db.collection(JOBS_COLLECTION).doc(jobId);
    
    await db.runTransaction(async (transaction) => {
      const doc = await transaction.get(jobRef);
      
      if (!doc.exists) {
        throw new Error(`Job ${jobId} not found`);
      }

      const data = doc.data()!;
      const stages = [...data.stages];
      stages[stageIndex] = { ...stages[stageIndex], ...stageUpdate };

      transaction.update(jobRef, {
        stages,
        updatedAt: admin.firestore.Timestamp.now(),
      });
    });

    firebaseLogger.info(`Job ${jobId} stage ${stageIndex} updated`);
  } catch (error) {
    firebaseLogger.error(`Failed to update job stage ${jobId}:`, error);
    throw error;
  }
};

export const saveJobOutput = async (
  jobId: string,
  output: LessonOutput,
  qualityScore: number
): Promise<void> => {
  try {
    await db.collection(JOBS_COLLECTION).doc(jobId).update({
      output,
      qualityScore,
      status: 'completed',
      completedAt: admin.firestore.Timestamp.now(),
      updatedAt: admin.firestore.Timestamp.now(),
    });
    firebaseLogger.info(`Job ${jobId} output saved`);
  } catch (error) {
    firebaseLogger.error(`Failed to save job output ${jobId}:`, error);
    throw error;
  }
};

// ============================================
// User Operations
// ============================================

const USERS_COLLECTION = 'users';

export const getOrCreateUser = async (userId: string): Promise<User> => {
  try {
    const userRef = db.collection(USERS_COLLECTION).doc(userId);
    const doc = await userRef.get();

    if (doc.exists) {
      const data = doc.data()!;
      return {
        ...data,
        id: doc.id,
        createdAt: data.createdAt.toDate(),
        lastActiveAt: data.lastActiveAt.toDate(),
      } as User;
    }

    // Create new user
    const newUser: User = {
      id: userId,
      isAnonymous: true,
      createdAt: new Date(),
      lastActiveAt: new Date(),
      preferences: {
        defaultLanguage: 'en',
        preferredDifficulty: 'intermediate',
        emailNotifications: false,
      },
      stats: {
        totalLessons: 0,
        totalStudyTimeMinutes: 0,
        favoriteSubjects: [],
        streakDays: 0,
      },
    };

    await userRef.set({
      ...newUser,
      createdAt: admin.firestore.Timestamp.fromDate(newUser.createdAt),
      lastActiveAt: admin.firestore.Timestamp.fromDate(newUser.lastActiveAt),
    });

    firebaseLogger.info(`New user created: ${userId}`);
    return newUser;
  } catch (error) {
    firebaseLogger.error(`Failed to get/create user ${userId}:`, error);
    throw error;
  }
};

export const updateUserStats = async (
  userId: string,
  lessonTimeMinutes: number,
  subject: string
): Promise<void> => {
  try {
    const userRef = db.collection(USERS_COLLECTION).doc(userId);
    
    await db.runTransaction(async (transaction) => {
      const doc = await transaction.get(userRef);
      
      if (!doc.exists) {
        throw new Error(`User ${userId} not found`);
      }

      const data = doc.data()!;
      const stats = data.stats;
      
      const updatedFavoriteSubjects = stats.favoriteSubjects.includes(subject)
        ? stats.favoriteSubjects
        : [...stats.favoriteSubjects, subject];

      transaction.update(userRef, {
        'stats.totalLessons': admin.firestore.FieldValue.increment(1),
        'stats.totalStudyTimeMinutes': admin.firestore.FieldValue.increment(lessonTimeMinutes),
        'stats.favoriteSubjects': updatedFavoriteSubjects,
        lastActiveAt: admin.firestore.Timestamp.now(),
      });
    });

    firebaseLogger.info(`User ${userId} stats updated`);
  } catch (error) {
    firebaseLogger.error(`Failed to update user stats ${userId}:`, error);
    throw error;
  }
};

// ============================================
// Storage Operations
// ============================================

export const uploadFile = async (
  buffer: Buffer,
  destination: string,
  contentType: string
): Promise<string> => {
  try {
    const bucket = storage.bucket();
    const file = bucket.file(destination);

    await file.save(buffer, {
      contentType,
      metadata: {
        cacheControl: 'public, max-age=31536000',
      },
    });

    // Make file publicly accessible
    await file.makePublic();

    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${destination}`;
    firebaseLogger.info(`File uploaded: ${destination}`);
    
    return publicUrl;
  } catch (error) {
    firebaseLogger.error(`Failed to upload file ${destination}:`, error);
    throw error;
  }
};

export const generateSignedUrl = async (
  destination: string,
  expirationMinutes: number = 60
): Promise<string> => {
  try {
    const bucket = storage.bucket();
    const file = bucket.file(destination);

    const [url] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + expirationMinutes * 60 * 1000,
    });

    return url;
  } catch (error) {
    firebaseLogger.error(`Failed to generate signed URL ${destination}:`, error);
    throw error;
  }
};

// ============================================
// Auth Operations
// ============================================

export const verifyIdToken = async (token: string): Promise<admin.auth.DecodedIdToken> => {
  try {
    return await auth.verifyIdToken(token);
  } catch (error) {
    firebaseLogger.error('Token verification failed:', error);
    throw error;
  }
};

export const createAnonymousUser = async (): Promise<string> => {
  try {
    const userRecord = await auth.createUser({});
    firebaseLogger.info(`Anonymous user created: ${userRecord.uid}`);
    return userRecord.uid;
  } catch (error) {
    firebaseLogger.error('Failed to create anonymous user:', error);
    throw error;
  }
};
