// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';

const { generateContentMock } = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
}));

vi.mock('@google/genai', () => {
  class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
    };
  }
  return {
    GoogleGenAI: MockGoogleGenAI,
    Type: {
      OBJECT: 'OBJECT',
      STRING: 'STRING',
      NUMBER: 'NUMBER',
      BOOLEAN: 'BOOLEAN',
      ARRAY: 'ARRAY',
    },
  };
});

import {
  clearConditionsCache,
  createApp,
  detectImageMimeFromMagicBytes,
  sanitizeTextInput,
} from '../../server';

// Minimal valid 1x1 PNG buffer (signature + IHDR + IDAT + IEND)
const VALID_1X1_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const VALID_GEMINI_ASSESSMENT = {
  visualSummary: 'Turbid standing water visible along primary arterial carriageway.',
  severityEstimate: 'High',
  confidenceLevel: 'Moderate',
  confidenceRationale: 'Clear oblique daylight frame with minor shadow occlusion.',
  visibleWaterIndicators: {
    detected: true,
    extentDescription: 'Sheet flow covering low-lying carriageway shoulders.',
    estimatedCoveragePercent: 42,
  },
  structuralDamageIndicators: {
    detected: false,
    findings: ['No structural roof collapse observed in frame.'],
  },
  roadAndAccessObstructions: {
    detected: true,
    findings: ['Debris and standing water restrict single-lane passage.'],
  },
  detectedObjectsAndAssets: ['Concrete bridge parapet', 'Submerged kerb'],
  affectedAreasSummary: 'Low-lying bridge approach segment.',
  triageAdvisory: 'Verify deck clearance locally prior to heavy truck dispatch.',
  limitationsNote: 'Visual estimate only; depth cannot be measured from pixels.',
};

describe('Server Helpers — sanitizeTextInput & detectImageMimeFromMagicBytes', () => {
  it('strips HTML tags, replaces control chars, collapses whitespace, and truncates', () => {
    const dirty = '  <script>alert(1)</script>Hello\u0000\n\t<b>Adyar</b>   World!  ';
    expect(sanitizeTextInput(dirty, 50)).toBe('alert(1)Hello Adyar World!');
    expect(sanitizeTextInput('abcdef', 3)).toBe('abc');
  });

  it('returns empty string for non-string sanitizeTextInput values', () => {
    expect(sanitizeTextInput(null, 50)).toBe('');
    expect(sanitizeTextInput(undefined, 50)).toBe('');
    expect(sanitizeTextInput(12345, 50)).toBe('');
    expect(sanitizeTextInput({ text: 'bad' }, 50)).toBe('');
  });

  it('detects JPEG, PNG, and WebP magic bytes accurately', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = Buffer.concat([
      Buffer.from('RIFF'),
      Buffer.from([0, 0, 0, 0]),
      Buffer.from('WEBP'),
    ]);

    expect(detectImageMimeFromMagicBytes(jpeg)).toBe('image/jpeg');
    expect(detectImageMimeFromMagicBytes(png)).toBe('image/png');
    expect(detectImageMimeFromMagicBytes(webp)).toBe('image/webp');
  });

  it('rejects GIF, truncated buffers, and plain text in detectImageMimeFromMagicBytes', () => {
    const gif = Buffer.from('GIF89a00000000');
    const shortBuf = Buffer.from([0xff, 0xd8, 0xff]);
    const textBuf = Buffer.from('plain ascii text payload');

    expect(detectImageMimeFromMagicBytes(gif)).toBeNull();
    expect(detectImageMimeFromMagicBytes(shortBuf)).toBeNull();
    expect(detectImageMimeFromMagicBytes(textBuf)).toBeNull();
  });
});

describe('Server API Security, Live Conditions & Gemini Integration', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
    clearConditionsCache();
    generateContentMock.mockReset();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    if (originalKey !== undefined) {
      process.env.GEMINI_API_KEY = originalKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
    if (originalModel !== undefined) {
      process.env.GEMINI_MODEL = originalModel;
    } else {
      delete process.env.GEMINI_MODEL;
    }
    vi.unstubAllGlobals();
  });

  it('applies helmet security headers, disables x-powered-by, and reports health', async () => {
    const app = await createApp({ enableVite: false, production: false });
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeUndefined();
    expect(res.body.geminiConfigured).toBe(false);
    expect(res.body.model).toBeNull();
  });

  it('enforces strict Content-Security-Policy only when production=true', async () => {
    const prodApp = await createApp({ enableVite: false, production: true });
    const res = await request(prodApp).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers['content-security-policy']).toContain('tile.openstreetmap.org');
  });

  it('reports configured Gemini model in /api/health when GEMINI_API_KEY is set', async () => {
    process.env.GEMINI_API_KEY = 'test-key-123';
    process.env.GEMINI_MODEL = 'gemini-custom-test';
    const app = await createApp({ enableVite: false });
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.geminiConfigured).toBe(true);
    expect(res.body.model).toBe('gemini-custom-test');
  });

  it('returns JSON 404 for unknown /api routes', async () => {
    const app = await createApp({ enableVite: false });
    const res = await request(app).get('/api/unknown-endpoint');

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('fetches live Open-Meteo conditions and caches them for subsequent requests', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('flood-api')) {
        return {
          ok: true,
          json: async () => ({ daily: { river_discharge: [24.75] } }),
        };
      }
      return {
        ok: true,
        json: async () => ({ current: { precipitation: 6.4, rain: 6.2, weather_code: 63 } }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const app = await createApp({ enableVite: false });
    const first = await request(app).get('/api/conditions');
    expect(first.status).toBe(200);
    expect(first.body.provenance).toBe('VERIFIED_EXTERNAL');
    expect(first.body.available).toBe(true);
    expect(first.body.status).toBe('LIVE');
    expect(first.body.cacheHit).toBe(false);
    expect(first.body.precipitationMm).toBe(6.4);
    expect(first.body.riverDischargeM3s).toBe(24.75);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const second = await request(app).get('/api/conditions');
    expect(second.status).toBe(200);
    expect(second.body.cacheHit).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('degrades gracefully to PARTIAL or DATA_UNAVAILABLE when Open-Meteo fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (url.includes('flood-api')) {
          throw new Error('flood timeout');
        }
        return {
          ok: true,
          json: async () => ({ current: { precipitation: 2.0, rain: 2.0, weather_code: 51 } }),
        };
      })
    );

    const app = await createApp({ enableVite: false });
    const partial = await request(app).get('/api/conditions');
    expect(partial.status).toBe(200);
    expect(partial.body.status).toBe('PARTIAL');
    expect(partial.body.precipitationMm).toBe(2.0);
    expect(partial.body.riverDischargeM3s).toBeNull();

    clearConditionsCache();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    const down = await request(app).get('/api/conditions');
    expect(down.status).toBe(200);
    expect(down.body.available).toBe(false);
    expect(down.body.status).toBe('DATA_UNAVAILABLE');
  });

  it('rejects missing, invalid base64, bare comma, and disallowed MIME payloads with 400', async () => {
    const app = await createApp({ enableVite: false });

    const missing = await request(app)
      .post('/api/assess')
      .send({ disasterType: 'Flood', locationName: 'Saidapet' });
    expect(missing.status).toBe(400);

    const bareComma = await request(app)
      .post('/api/assess')
      .send({ imageBase64: 'foo,bar' });
    expect(bareComma.status).toBe(400);

    const badBase64 = await request(app)
      .post('/api/assess')
      .send({ imageBase64: 'not!valid!base64!chars!!' });
    expect(badBase64.status).toBe(400);

    const svgRes = await request(app)
      .post('/api/assess')
      .send({
        imageBase64: `data:image/svg+xml;base64,${Buffer.from('<svg></svg>').toString('base64')}`,
        mimeType: 'image/svg+xml',
      });
    expect(svgRes.status).toBe(400);

    const spoofRes = await request(app)
      .post('/api/assess')
      .send({
        imageBase64: Buffer.from('NOT_A_REAL_PNG_FILE_CONTENT').toString('base64'),
        mimeType: 'image/png',
      });
    expect(spoofRes.status).toBe(400);
  });

  it('returns 400 JSON for malformed JSON request bodies', async () => {
    const app = await createApp({ enableVite: false });
    const res = await request(app)
      .post('/api/assess')
      .set('Content-Type', 'application/json')
      .send('{bad-json');

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/malformed json/i);
  });

  it('rejects images larger than 10 MB with 413', async () => {
    const app = await createApp({ enableVite: false });
    const oversized = Buffer.alloc(11 * 1024 * 1024, 0x41);
    oversized[0] = 0x89;
    oversized[1] = 0x50;
    oversized[2] = 0x4e;
    oversized[3] = 0x47;
    oversized[4] = 0x0d;
    oversized[5] = 0x0a;
    oversized[6] = 0x1a;
    oversized[7] = 0x0a;

    const res = await request(app)
      .post('/api/assess')
      .send({
        imageBase64: oversized.toString('base64'),
        mimeType: 'image/png',
      });

    expect(res.status).toBe(413);
    expect(res.body.error).toMatch(/10 mb/i);
  });

  it('falls back to labelled DEMONSTRATION ANALYSIS when GEMINI_API_KEY is absent', async () => {
    const app = await createApp({ enableVite: false });
    const longNotes = `<script>alert('x')</script> Water near bridge ${'a'.repeat(600)}`;

    const res = await request(app)
      .post('/api/assess')
      .send({
        imageBase64: `data:image/png;base64,${VALID_1X1_PNG_BASE64}`,
        mimeType: 'image/png',
        disasterType: 'Flood',
        imageType: 'UAV',
        locationName: '<b>Kotturpuram</b>',
        observationNotes: longNotes,
      });

    expect(res.status).toBe(200);
    expect(res.body.geminiAvailable).toBe(false);
    expect(res.body.isDemonstrationFallback).toBe(true);
    expect(res.body.provenance).toBe('SIMULATED_DEMO');
    expect(res.body.notice).toContain('DEMONSTRATION ANALYSIS');
    expect(res.body.sanitizedInput.locationName).toBe('Kotturpuram');
    expect(res.body.sanitizedInput.observationNotes).not.toContain('<script>');
    expect(res.body.sanitizedInput.observationNotes.length).toBeLessThanOrEqual(500);
  });

  it('invokes mocked Gemini SDK, passes sanitized prompt text, and returns AI_ESTIMATE', async () => {
    process.env.GEMINI_API_KEY = 'live-mock-key';
    generateContentMock.mockResolvedValue({
      text: JSON.stringify(VALID_GEMINI_ASSESSMENT),
    });

    const app = await createApp({ enableVite: false });
    const res = await request(app)
      .post('/api/assess')
      .send({
        imageBase64: `data:image/png;base64,${VALID_1X1_PNG_BASE64}`,
        disasterType: 'Cyclone',
        imageType: 'Optical',
        locationName: '<b>Saidapet</b>',
        observationNotes: '<img src=x>Bridge approach check',
      });

    expect(res.status).toBe(200);
    expect(res.body.geminiAvailable).toBe(true);
    expect(res.body.isDemonstrationFallback).toBe(false);
    expect(res.body.provenance).toBe('AI_ESTIMATE');
    expect(res.body.assessment.severityEstimate).toBe('High');

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    const callArg = generateContentMock.mock.calls[0][0];
    const promptPart = callArg.contents.parts[1].text as string;
    expect(promptPart).toContain('Saidapet');
    expect(promptPart).toContain('Bridge approach check');
    expect(promptPart).not.toContain('<img');
  });

  it('never leaks upstream Gemini error messages and returns 502 on invalid outputs', async () => {
    process.env.GEMINI_API_KEY = 'live-mock-key';
    const app = await createApp({ enableVite: false });

    // 1. Upstream rejection must not leak internal error text
    generateContentMock.mockRejectedValueOnce(new Error('secret upstream token sk-leak-999'));
    const upstreamErrRes = await request(app)
      .post('/api/assess')
      .send({ imageBase64: VALID_1X1_PNG_BASE64 });
    expect(upstreamErrRes.status).toBe(502);
    expect(upstreamErrRes.body.reason).toBe('UPSTREAM_GEMINI_ERROR');
    expect(JSON.stringify(upstreamErrRes.body)).not.toContain('sk-leak-999');

    // 2. Empty response
    generateContentMock.mockResolvedValueOnce({ text: '   ' });
    const emptyRes = await request(app)
      .post('/api/assess')
      .send({ imageBase64: VALID_1X1_PNG_BASE64 });
    expect(emptyRes.status).toBe(502);
    expect(emptyRes.body.reason).toBe('EMPTY_MODEL_RESPONSE');

    // 3. Malformed JSON
    generateContentMock.mockResolvedValueOnce({ text: '{not-json' });
    const badJsonRes = await request(app)
      .post('/api/assess')
      .send({ imageBase64: VALID_1X1_PNG_BASE64 });
    expect(badJsonRes.status).toBe(502);
    expect(badJsonRes.body.reason).toBe('INVALID_MODEL_JSON');

    // 4. Schema mismatch
    generateContentMock.mockResolvedValueOnce({ text: JSON.stringify({ visualSummary: 'only one field' }) });
    const badSchemaRes = await request(app)
      .post('/api/assess')
      .send({ imageBase64: VALID_1X1_PNG_BASE64 });
    expect(badSchemaRes.status).toBe(502);
    expect(badSchemaRes.body.reason).toBe('INVALID_MODEL_SCHEMA');
  });

  it('accepts valid JPEG and WebP signatures and clamps unknown disasterType/imageType to safe defaults', async () => {
    const app = await createApp({ enableVite: false });
    const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0x01, 0x02]);
    const webpBuf = Buffer.concat([
      Buffer.from('RIFF'),
      Buffer.from([0x10, 0, 0, 0]),
      Buffer.from('WEBP'),
      Buffer.from([0, 0, 0, 0]),
    ]);

    const jpegRes = await request(app).post('/api/assess').send({
      imageBase64: jpegBuf.toString('base64'),
      mimeType: 'image/jpeg',
      disasterType: 'MeteorStrike',
      imageType: 'Hyperspectral',
    });
    expect(jpegRes.status).toBe(200);
    expect(jpegRes.body.sanitizedInput.disasterType).toBe('Flood');
    expect(jpegRes.body.sanitizedInput.imageType).toBe('UAV');

    const webpRes = await request(app).post('/api/assess').send({
      imageBase64: webpBuf.toString('base64'),
      mimeType: 'image/webp',
    });
    expect(webpRes.status).toBe(200);
    expect(webpRes.body.isDemonstrationFallback).toBe(true);
  });

  it('handles malformed Open-Meteo JSON payloads gracefully without crashing /api/conditions', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ unexpected: 'shape' }),
      })
    );

    const app = await createApp({ enableVite: false });
    const res = await request(app).get('/api/conditions');
    expect(res.status).toBe(200);
    expect(res.body.available).toBe(false);
    expect(res.body.status).toBe('DATA_UNAVAILABLE');
  });

  it('enforces 30 req/min rate limiting on /api/assess with 429 on 31st request', async () => {
    const isolatedApp = await createApp({ enableVite: false });

    for (let i = 0; i < 30; i += 1) {
      const r = await request(isolatedApp)
        .post('/api/assess')
        .send({ imageBase64: VALID_1X1_PNG_BASE64 });
      expect(r.status).toBe(200);
    }

    const throttled = await request(isolatedApp)
      .post('/api/assess')
      .send({ imageBase64: VALID_1X1_PNG_BASE64 });
    expect(throttled.status).toBe(429);
    expect(throttled.body.error).toMatch(/too many/i);
  });
});
