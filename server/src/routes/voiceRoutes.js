import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { parseVoiceTranscript } from '../services/voiceParserService.js';

const router = express.Router();

const voiceParseSchema = z.object({
  transcript: z.string().trim().min(1, 'Transcript text is required').max(1000),
  language: z.enum(['en', 'hi', 'mr']).optional().default('en'),
});

router.post('/parse', requireAuth, validateBody(voiceParseSchema), (req, res) => {
  const parsed = parseVoiceTranscript({
    transcript: req.validated.transcript,
    language: req.validated.language,
  });

  return res.json(parsed);
});

export default router;
