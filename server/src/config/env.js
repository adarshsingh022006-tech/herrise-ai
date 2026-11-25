import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/herrise_ai',
  jwtSecret: process.env.JWT_SECRET || 'herrise_dev_fallback_secret_not_for_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  bhashiniApiKey: process.env.BHASHINI_API_KEY || '',
  bhashiniUserId: process.env.BHASHINI_USER_ID || '',
  ocrApiKey: process.env.OCR_API_KEY || '',
  enableDemoFallback: process.env.ENABLE_DEMO_FALLBACK !== 'false',
};
