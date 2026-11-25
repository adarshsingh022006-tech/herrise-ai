import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import {
  analyzeLoanDocumentText,
  DECODER_DISCLAIMER,
  extractTextFromUploadedFile,
  SAMPLE_KFS_DOCUMENTS,
} from '../services/loanDecoderService.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
});

const textAnalyzeSchema = z.object({
  text: z.string().trim().min(15, 'Please provide loan document text to analyze').max(25000),
  language: z.enum(['en', 'hi', 'mr']).optional().default('en'),
});

router.get('/samples', requireAuth, (_req, res) => {
  return res.json({ samples: SAMPLE_KFS_DOCUMENTS });
});

router.post(
  '/analyze',
  requireAuth,
  (req, res, next) => {
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
      return upload.single('document')(req, res, (err) => {
        if (err) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File size exceeds the 5 MB limit.' });
          }
          return res.status(400).json({ error: err.message || 'File upload failed.' });
        }
        return next();
      });
    }
    return next();
  },
  async (req, res, next) => {
    try {
      const language = ['en', 'hi', 'mr'].includes(req.body?.language)
        ? req.body.language
        : 'en';

      if (req.file) {
        const extraction = await extractTextFromUploadedFile(req.file);
        if (!extraction.textExtracted) {
          return res.status(422).json({
            error: extraction.message,
            ocrRequired: extraction.ocrRequired,
            ocrConfigured: extraction.ocrConfigured,
            disclaimer: DECODER_DISCLAIMER,
          });
        }

        const analysis = analyzeLoanDocumentText({
          text: extraction.fullText,
          pages: extraction.pages,
          language,
        });

        return res.json({
          sourceType: 'uploaded-pdf',
          fileName: req.file.originalname,
          pageCount: extraction.pages.length,
          analysis,
        });
      }

      const parsedBody = textAnalyzeSchema.safeParse(req.body);
      if (!parsedBody.success) {
        return res.status(400).json({
          error:
            parsedBody.error.issues[0]?.message ||
            'Upload a PDF/image file or provide loan document text.',
        });
      }

      const analysis = analyzeLoanDocumentText({
        text: parsedBody.data.text,
        language: parsedBody.data.language,
      });

      return res.json({
        sourceType: 'pasted-or-sample-text',
        pageCount: 1,
        analysis,
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
