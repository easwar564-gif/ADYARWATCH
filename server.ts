import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB decoded image limit

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_DISASTER_TYPES = new Set([
  'Flood',
  'Landslide',
  'Earthquake',
  'Cyclone',
  'Fire',
]);

const ALLOWED_IMAGE_TYPES = new Set(['Optical', 'SAR', 'UAV']);

export function sanitizeTextInput(raw: unknown, maxLength: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function detectImageMimeFromMagicBytes(
  buf: Buffer
): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function buildServerDemonstrationFallback(
  disasterType: string,
  imageType: string,
  locationName: string
) {
  return {
    visualSummary: `DEMONSTRATION ANALYSIS ONLY (GEMINI_API_KEY absent — sample findings are NOT derived from your uploaded image). Simulated ${imageType} template for ${disasterType} reconnaissance near ${locationName}.`,
    severityEstimate: 'Moderate (Sample Placeholder)',
    confidenceLevel: 'Not Applicable — Demonstration Sample',
    confidenceRationale:
      'Live Gemini multimodal inference was not executed because GEMINI_API_KEY is unconfigured.',
    visibleWaterIndicators: {
      detected: true,
      extentDescription:
        'Sample template: simulated turbid water encroachment along low-lying drainage margins.',
      estimatedCoveragePercent: 0,
    },
    structuralDamageIndicators: {
      detected: false,
      findings: [
        'Sample template: no verified structural collapse reported; requires live Gemini or human review.',
      ],
    },
    roadAndAccessObstructions: {
      detected: true,
      findings: [
        'Sample template: potential standing water / debris bottleneck along secondary access lanes (unverified).',
      ],
    },
    detectedObjectsAndAssets: [
      'Sample template placeholder — configure GEMINI_API_KEY for live object identification',
    ],
    affectedAreasSummary: `Demonstration template referencing ${locationName} corridor profile. Connect GEMINI_API_KEY to analyse actual uploaded imagery.`,
    triageAdvisory:
      'Configure GEMINI_API_KEY on the server or perform manual visual review before acting on imagery.',
    limitationsNote:
      'IMPORTANT: This fallback output is a static DEMONSTRATION ANALYSIS and was NOT generated from the uploaded image.',
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface AssessRequestBody {
  imageBase64?: unknown;
  mimeType?: unknown;
  disasterType?: unknown;
  imageType?: unknown;
  locationName?: unknown;
  observationNotes?: unknown;
}

export async function createApp(options?: { enableVite?: boolean }) {
  const enableVite = options?.enableVite ?? true;
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      xFrameOptions: false,
    })
  );

  // 15 MB JSON envelope supports up to 10 MB raw image encoded as base64 (~13.4 MB)
  app.use(express.json({ limit: '15mb' }));

  const assessRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      geminiAvailable: false,
      error: 'Too many assessment requests. Please wait a minute before retrying.',
    },
  });

  app.get('/api/health', (_req, res) => {
    const client = getGeminiClient();
    res.json({
      status: 'operational',
      geminiConfigured: client !== null,
      model: client ? 'gemini-4-hydrogen' : null,
      adkIntegrated: false,
      mode: 'DEMONSTRATION_MODE',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/assess', assessRateLimiter, async (req, res) => {
    const body = (req.body || {}) as AssessRequestBody;
    const rawImage = body.imageBase64;

    if (!rawImage || typeof rawImage !== 'string') {
      res.status(400).json({
        geminiAvailable: false,
        error: 'Image payload is required for disaster assessment.',
      });
      return;
    }

    // Parse optional data URI prefix and verify MIME allowlist
    let declaredMime =
      typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    let base64Body = rawImage.trim();

    const dataUriMatch = rawImage.match(/^data:([^;]+);base64,(.+)$/i);
    if (dataUriMatch) {
      const uriMime = dataUriMatch[1].toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(uriMime)) {
        res.status(400).json({
          geminiAvailable: false,
          error: 'Unsupported image format. Only JPEG, PNG, and WebP images are allowed.',
        });
        return;
      }
      declaredMime = declaredMime || uriMime;
      base64Body = dataUriMatch[2];
    } else if (rawImage.includes(',')) {
      res.status(400).json({
        geminiAvailable: false,
        error: 'Invalid image data URI encoding.',
      });
      return;
    }

    if (declaredMime && !ALLOWED_MIME_TYPES.has(declaredMime)) {
      res.status(400).json({
        geminiAvailable: false,
        error: 'Unsupported MIME type. Only JPEG, PNG, and WebP are permitted.',
      });
      return;
    }

    // Strip whitespace and validate base64 characters
    const cleanBase64 = base64Body.replace(/\s+/g, '');
    if (cleanBase64.length < 16 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleanBase64)) {
      res.status(400).json({
        geminiAvailable: false,
        error: 'Invalid base64 image payload.',
      });
      return;
    }

    const decodedBuffer = Buffer.from(cleanBase64, 'base64');
    if (decodedBuffer.byteLength === 0) {
      res.status(400).json({
        geminiAvailable: false,
        error: 'Decoded image payload is empty.',
      });
      return;
    }

    if (decodedBuffer.byteLength > MAX_UPLOAD_BYTES) {
      res.status(413).json({
        geminiAvailable: false,
        error: 'Image exceeds the maximum allowed size of 10 MB.',
      });
      return;
    }

    const detectedMime = detectImageMimeFromMagicBytes(decodedBuffer);
    if (!detectedMime) {
      res.status(400).json({
        geminiAvailable: false,
        error: 'Uploaded file signature is not a valid JPEG, PNG, or WebP image.',
      });
      return;
    }

    // Sanitize and length-limit text fields
    const rawDisaster = sanitizeTextInput(body.disasterType, 30);
    const disasterType = ALLOWED_DISASTER_TYPES.has(rawDisaster)
      ? rawDisaster
      : 'Flood';

    const rawImageType = sanitizeTextInput(body.imageType, 20);
    const imageType = ALLOWED_IMAGE_TYPES.has(rawImageType) ? rawImageType : 'UAV';

    const locationName =
      sanitizeTextInput(body.locationName, 100) ||
      'Adyar River Corridor (Unspecified Zone)';
    const observationNotes = sanitizeTextInput(body.observationNotes, 500);

    const ai = getGeminiClient();
    if (!ai) {
      res.status(200).json({
        geminiAvailable: false,
        isDemonstrationFallback: true,
        provenance: 'SIMULATED_DEMO',
        reason: 'API_KEY_NOT_CONFIGURED',
        notice:
          'DEMONSTRATION ANALYSIS: GEMINI_API_KEY is not configured on the server. Returning clearly labelled sample findings (NOT derived from the uploaded image).',
        generatedAt: new Date().toISOString(),
        sanitizedInput: {
          disasterType,
          imageType,
          locationName,
          observationNotes,
        },
        assessment: buildServerDemonstrationFallback(
          disasterType,
          imageType,
          locationName
        ),
      });
      return;
    }

    const systemInstruction = [
      'You are ADYARWATCH Agent 1 (Vision & Damage Assessment) and advisory analyst for emergency responders studying the Adyar River Flood Corridor in Chennai, Tamil Nadu, India.',
      'Examine the uploaded satellite, SAR, or UAV/drone image strictly and honestly.',
      'CRITICAL DATA INTEGRITY RULES:',
      '1. Report ONLY visual features actually observable in the submitted image.',
      '2. Clearly label interpretations as visual estimates; never claim verified ground truth or live casualty counts.',
      '3. NEVER invent or guess exact GPS latitude/longitude coordinates from image pixels.',
      '4. NEVER fabricate hospital capacity, ambulance availability, verified road closure permits, or real-time water gauge measurements.',
      '5. Provide confidence levels ("High", "Moderate", "Low", or "Insufficient visual evidence") grounded in image clarity, occlusion, and resolution.',
      '6. If the image does not depict a disaster or flooding (e.g., an unrelated photo), state that honestly in visualSummary and set severityEstimate to "None / Non-disaster imagery" or "Low".',
    ].join('\n');

    const promptText = [
      'Context provided by operator:',
      `- Selected Disaster Type: ${disasterType}`,
      `- Selected Imagery Modality: ${imageType}`,
      `- Corridor Study Location / Area Tag: ${locationName}`,
      `- Operator Observation Notes: ${observationNotes || 'None provided'}`,
      '',
      'Analyze the attached image and return a structured JSON assessment covering visible water/inundation, structural damage indicators, road/access obstructions, visible vehicles or critical assets, affected area summary, confidence note, and recommended immediate field verification steps.',
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: detectedMime,
                data: cleanBase64,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              visualSummary: {
                type: Type.STRING,
                description: 'Concise factual summary of what is visible in the uploaded image.',
              },
              severityEstimate: {
                type: Type.STRING,
                description: 'One of: Critical, High, Moderate, Low, or Non-disaster imagery.',
              },
              confidenceLevel: {
                type: Type.STRING,
                description: 'One of: High, Moderate, Low.',
              },
              confidenceRationale: {
                type: Type.STRING,
                description: 'Why this confidence level applies (e.g., resolution, cloud/shadow, angle).',
              },
              visibleWaterIndicators: {
                type: Type.OBJECT,
                properties: {
                  detected: { type: Type.BOOLEAN },
                  extentDescription: { type: Type.STRING },
                  estimatedCoveragePercent: { type: Type.NUMBER },
                },
                required: ['detected', 'extentDescription', 'estimatedCoveragePercent'],
              },
              structuralDamageIndicators: {
                type: Type.OBJECT,
                properties: {
                  detected: { type: Type.BOOLEAN },
                  findings: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['detected', 'findings'],
              },
              roadAndAccessObstructions: {
                type: Type.OBJECT,
                properties: {
                  detected: { type: Type.BOOLEAN },
                  findings: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['detected', 'findings'],
              },
              detectedObjectsAndAssets: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Visible vehicles, bridges, utility poles, rooftops, boats, or debris.',
              },
              affectedAreasSummary: {
                type: Type.STRING,
                description: 'Summary of zones/land-use visible as potentially impacted.',
              },
              triageAdvisory: {
                type: Type.STRING,
                description: 'AI-generated operational recommendation requiring ground verification.',
              },
              limitationsNote: {
                type: Type.STRING,
                description: 'Explicit caveats on what cannot be verified from pixels alone.',
              },
            },
            required: [
              'visualSummary',
              'severityEstimate',
              'confidenceLevel',
              'confidenceRationale',
              'visibleWaterIndicators',
              'structuralDamageIndicators',
              'roadAndAccessObstructions',
              'detectedObjectsAndAssets',
              'affectedAreasSummary',
              'triageAdvisory',
              'limitationsNote',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          geminiAvailable: false,
          reason: 'EMPTY_MODEL_RESPONSE',
          error: 'Gemini returned an empty response.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        geminiAvailable: true,
        isDemonstrationFallback: false,
        model: 'gemini-4-hydrogen',
        provenance: 'AI_ESTIMATE',
        generatedAt: new Date().toISOString(),
        assessment: parsed,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown Gemini API error';
      console.error('[ADYARWATCH /api/assess error]:', message);
      res.status(502).json({
        geminiAvailable: false,
        reason: 'UPSTREAM_GEMINI_ERROR',
        error: message,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd && enableVite) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*path}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

const isEntryPoint =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === __filename;

if (isEntryPoint) {
  createApp({ enableVite: true })
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`ADYARWATCH server listening on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start ADYARWATCH server:', err);
      process.exit(1);
    });
}
