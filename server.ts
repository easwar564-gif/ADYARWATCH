import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import {
  LiveConditionsResponse,
  parseAgent1VisionAssessment,
} from './src/types/api';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_PORT = 3000;
const PORT = Number(process.env.PORT || DEFAULT_PORT);
const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
const GEMINI_TIMEOUT_MS = 45_000;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB decoded image limit
const JSON_BODY_LIMIT = '15mb';
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const GLOBAL_API_RATE_LIMIT_MAX = 120;
const ASSESS_RATE_LIMIT_MAX = 30;
const MIN_BASE64_LENGTH = 16;
const MAX_DISASTER_TYPE_LENGTH = 30;
const MAX_IMAGE_TYPE_LENGTH = 20;
const MAX_LOCATION_NAME_LENGTH = 100;
const MAX_OBSERVATION_NOTES_LENGTH = 500;
const ONE_YEAR_SECONDS = 31_536_000;

const ADYAR_CORRIDOR_LAT = 13.0;
const ADYAR_CORRIDOR_LON = 80.2;
const CONDITIONS_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const CONDITIONS_FETCH_TIMEOUT_MS = 5_000;

const OPEN_METEO_FORECAST_URL = `https://api.open-meteo.com/v1/forecast?latitude=${ADYAR_CORRIDOR_LAT}&longitude=${ADYAR_CORRIDOR_LON}&current=precipitation,rain,weather_code&forecast_days=1`;
const OPEN_METEO_FLOOD_URL = `https://flood-api.open-meteo.com/v1/flood?latitude=${ADYAR_CORRIDOR_LAT}&longitude=${ADYAR_CORRIDOR_LON}&daily=river_discharge&forecast_days=1`;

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

const OpenMeteoWeatherSchema = z.object({
  current: z
    .object({
      precipitation: z.number().finite().min(0).optional(),
      rain: z.number().finite().min(0).optional(),
      weather_code: z.number().finite().optional(),
    })
    .optional(),
});

const OpenMeteoFloodSchema = z.object({
  daily: z
    .object({
      river_discharge: z.array(z.number().finite().min(0).nullable()).optional(),
    })
    .optional(),
});

let cachedConditions: { data: LiveConditionsResponse; expiresAt: number } | null = null;

/**
 * Clears the in-memory Open-Meteo conditions cache (used in tests and manual resets).
 */
export function clearConditionsCache(): void {
  cachedConditions = null;
}

/**
 * Strips HTML tags, control characters, collapses whitespace, and limits string length.
 */
export function sanitizeTextInput(raw: unknown, maxLength: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Inspects binary magic bytes to identify JPEG, PNG, or WebP images.
 */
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

function getConfiguredGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: GEMINI_TIMEOUT_MS,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Upstream HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveCorridorConditions(): Promise<LiveConditionsResponse> {
  const nowMs = Date.now();
  if (cachedConditions && cachedConditions.expiresAt > nowMs) {
    return {
      ...cachedConditions.data,
      cacheHit: true,
    };
  }

  const [weatherOutcome, floodOutcome] = await Promise.allSettled([
    fetchJsonWithTimeout(OPEN_METEO_FORECAST_URL, CONDITIONS_FETCH_TIMEOUT_MS),
    fetchJsonWithTimeout(OPEN_METEO_FLOOD_URL, CONDITIONS_FETCH_TIMEOUT_MS),
  ]);

  let precipitationMm: number | null = null;
  let rainMm: number | null = null;
  let weatherCode: number | null = null;
  let riverDischargeM3s: number | null = null;

  if (weatherOutcome.status === 'fulfilled') {
    const parsedWeather = OpenMeteoWeatherSchema.safeParse(weatherOutcome.value);
    if (parsedWeather.success && parsedWeather.data.current) {
      precipitationMm = parsedWeather.data.current.precipitation ?? null;
      rainMm = parsedWeather.data.current.rain ?? null;
      weatherCode = parsedWeather.data.current.weather_code ?? null;
    }
  }

  if (floodOutcome.status === 'fulfilled') {
    const parsedFlood = OpenMeteoFloodSchema.safeParse(floodOutcome.value);
    if (parsedFlood.success && parsedFlood.data.daily?.river_discharge?.length) {
      const firstVal = parsedFlood.data.daily.river_discharge[0];
      riverDischargeM3s = typeof firstVal === 'number' ? firstVal : null;
    }
  }

  const hasWeather = precipitationMm !== null || rainMm !== null || weatherCode !== null;
  const hasFlood = riverDischargeM3s !== null;
  const available = hasWeather || hasFlood;

  const status: LiveConditionsResponse['status'] =
    hasWeather && hasFlood ? 'LIVE' : available ? 'PARTIAL' : 'DATA_UNAVAILABLE';

  const result: LiveConditionsResponse = {
    provenance: 'VERIFIED_EXTERNAL',
    available,
    status,
    source: 'Open-Meteo Weather & GloFAS Flood API (13.0°N, 80.2°E)',
    coordinates: { lat: ADYAR_CORRIDOR_LAT, lon: ADYAR_CORRIDOR_LON },
    fetchedAt: new Date().toISOString(),
    cacheHit: false,
    precipitationMm,
    rainMm,
    weatherCode,
    riverDischargeM3s,
    notice: available
      ? 'Live meteorological and/or modelled river discharge values fetched from Open-Meteo.'
      : 'DATA UNAVAILABLE: External Open-Meteo weather and flood feeds could not be reached.',
  };

  if (available) {
    cachedConditions = {
      data: result,
      expiresAt: nowMs + CONDITIONS_CACHE_TTL_MS,
    };
  }

  return result;
}

interface AssessRequestBody {
  imageBase64?: unknown;
  mimeType?: unknown;
  disasterType?: unknown;
  imageType?: unknown;
  locationName?: unknown;
  observationNotes?: unknown;
}

interface HttpBodyError extends Error {
  type?: string;
  status?: number;
  statusCode?: number;
}

/**
 * Creates and configures the Express application for ADYARWATCH.
 */
export async function createApp(options?: { enableVite?: boolean; production?: boolean }) {
  const enableVite = options?.enableVite ?? true;
  const isProd = options?.production ?? process.env.NODE_ENV === 'production';
  const app = express();

  app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
  app.disable('x-powered-by');
  app.use(compression());

  app.use(
    helmet({
      contentSecurityPolicy: isProd
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:', 'https://*.tile.openstreetmap.org'],
              connectSrc: ["'self'"],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              formAction: ["'self'"],
              frameAncestors: ["'self'", 'https://aistudio.google.com'],
            },
          }
        : false,
      crossOriginEmbedderPolicy: false,
      xFrameOptions: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  // 15 MB JSON envelope supports up to 10 MB raw image encoded as base64 (~13.4 MB)
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  const globalApiRateLimiter = rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: GLOBAL_API_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many API requests. Please wait a minute before retrying.',
    },
  });

  const assessRateLimiter = rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: ASSESS_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      geminiAvailable: false,
      error: 'Too many assessment requests. Please wait a minute before retrying.',
    },
  });

  app.use('/api', globalApiRateLimiter);

  app.get('/api/health', (_req, res) => {
    const client = getGeminiClient();
    res.json({
      status: 'operational',
      geminiConfigured: client !== null,
      model: client ? getConfiguredGeminiModel() : null,
      adkIntegrated: false,
      mode: 'DEMONSTRATION_MODE',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/conditions', async (_req, res) => {
    const conditions = await fetchLiveCorridorConditions();
    res.json(conditions);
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
    if (
      cleanBase64.length < MIN_BASE64_LENGTH ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(cleanBase64)
    ) {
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
    const rawDisaster = sanitizeTextInput(body.disasterType, MAX_DISASTER_TYPE_LENGTH);
    const disasterType = ALLOWED_DISASTER_TYPES.has(rawDisaster) ? rawDisaster : 'Flood';

    const rawImageType = sanitizeTextInput(body.imageType, MAX_IMAGE_TYPE_LENGTH);
    const imageType = ALLOWED_IMAGE_TYPES.has(rawImageType) ? rawImageType : 'UAV';

    const locationName =
      sanitizeTextInput(body.locationName, MAX_LOCATION_NAME_LENGTH) ||
      'Adyar River Corridor (Unspecified Zone)';
    const observationNotes = sanitizeTextInput(
      body.observationNotes,
      MAX_OBSERVATION_NOTES_LENGTH
    );

    const sanitizedInput = {
      disasterType,
      imageType,
      locationName,
      observationNotes,
    };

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
        sanitizedInput,
        assessment: buildServerDemonstrationFallback(disasterType, imageType, locationName),
      });
      return;
    }

    const activeModel = getConfiguredGeminiModel();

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
        model: activeModel,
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
                description:
                  'Why this confidence level applies (e.g., resolution, cloud/shadow, angle).',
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
                description:
                  'Visible vehicles, bridges, utility poles, rooftops, boats, or debris.',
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
          error: 'Upstream AI returned an empty response.',
        });
        return;
      }

      let parsedRaw: unknown;
      try {
        parsedRaw = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          geminiAvailable: false,
          reason: 'INVALID_MODEL_JSON',
          error: 'Upstream AI returned malformed JSON output.',
        });
        return;
      }

      const validatedAssessment = parseAgent1VisionAssessment(parsedRaw);
      if (!validatedAssessment) {
        res.status(502).json({
          geminiAvailable: false,
          reason: 'INVALID_MODEL_SCHEMA',
          error: 'Upstream AI response failed schema validation.',
        });
        return;
      }

      res.json({
        geminiAvailable: true,
        isDemonstrationFallback: false,
        model: activeModel,
        provenance: 'AI_ESTIMATE',
        generatedAt: new Date().toISOString(),
        sanitizedInput,
        assessment: validatedAssessment,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown Gemini API error';
      console.error('[ADYARWATCH /api/assess error]:', message);
      res.status(502).json({
        geminiAvailable: false,
        reason: 'UPSTREAM_GEMINI_ERROR',
        error: 'Upstream AI assessment service failed. Please try again later.',
      });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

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
      app.use(
        express.static(distDir, {
          setHeaders: (res, filePath) => {
            if (filePath.includes(`${path.sep}assets${path.sep}`)) {
              res.setHeader(
                'Cache-Control',
                `public, max-age=${ONE_YEAR_SECONDS}, immutable`
              );
            } else if (path.basename(filePath) === 'index.html') {
              res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            }
          },
        })
      );
      app.get(/^\/(?!api\/).*/, (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.use(
    (
      err: HttpBodyError,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err.type === 'entity.too.large' || err.status === 413 || err.statusCode === 413) {
        res.status(413).json({
          geminiAvailable: false,
          error: 'Request payload exceeds maximum allowed limit.',
        });
        return;
      }
      if (
        err.type === 'entity.parse.failed' ||
        (err instanceof SyntaxError && (err.status === 400 || err.statusCode === 400))
      ) {
        res.status(400).json({
          geminiAvailable: false,
          error: 'Malformed JSON request body.',
        });
        return;
      }
      console.error('[ADYARWATCH unhandled server error]:', err.message);
      res.status(500).json({
        error: 'Internal server error.',
      });
    }
  );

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
