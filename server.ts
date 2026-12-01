import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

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
  imageBase64?: string;
  mimeType?: string;
  disasterType?: string;
  imageType?: string;
  locationName?: string;
  observationNotes?: string;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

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

  app.post('/api/assess', async (req, res) => {
    const body = (req.body || {}) as AssessRequestBody;
    const {
      imageBase64,
      mimeType,
      disasterType = 'Flood',
      imageType = 'UAV',
      locationName = 'Adyar River Corridor (Unspecified Zone)',
      observationNotes = '',
    } = body;

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({
        geminiAvailable: false,
        error: 'Image payload is required for disaster assessment.',
      });
      return;
    }

    const cleanMime = typeof mimeType === 'string' && ALLOWED_MIME_TYPES.has(mimeType)
      ? mimeType
      : 'image/jpeg';

    const cleanBase64 = imageBase64.includes(',')
      ? imageBase64.split(',')[1]
      : imageBase64;

    if (!cleanBase64 || cleanBase64.length < 100) {
      res.status(400).json({
        geminiAvailable: false,
        error: 'Invalid or empty base64 image payload.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        geminiAvailable: false,
        reason: 'API_KEY_NOT_CONFIGURED',
        error:
          'Gemini API key is not configured on the server. Review demonstration analysis or configure GEMINI_API_KEY in Settings > Secrets.',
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
      `Context provided by operator:`,
      `- Selected Disaster Type: ${String(disasterType).slice(0, 60)}`,
      `- Selected Imagery Modality: ${String(imageType).slice(0, 40)}`,
      `- Corridor Study Location / Area Tag: ${String(locationName).slice(0, 120)}`,
      `- Operator Observation Notes: ${String(observationNotes || 'None provided').slice(0, 500)}`,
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
                mimeType: cleanMime,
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
                description: 'Explicit caveats on what cannot be verified from pixels alone (e.g., water depth, exact GPS, structural integrity).',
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
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*path}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ADYARWATCH server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start ADYARWATCH server:', err);
  process.exit(1);
});
