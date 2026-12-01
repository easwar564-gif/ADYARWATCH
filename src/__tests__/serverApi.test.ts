// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../server';

// Minimal valid 1x1 PNG buffer (signature + IHDR + IDAT + IEND)
const VALID_1X1_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('Server API Security & Assessment Endpoint', () => {
  const originalKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    if (originalKey !== undefined) {
      process.env.GEMINI_API_KEY = originalKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  });

  it('applies helmet security headers on API responses', async () => {
    const app = await createApp({ enableVite: false });
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-dns-prefetch-control']).toBeDefined();
    expect(res.body.geminiConfigured).toBe(false);
  });

  it('rejects missing image data with 400', async () => {
    const app = await createApp({ enableVite: false });
    const res = await request(app)
      .post('/api/assess')
      .send({ disasterType: 'Flood', locationName: 'Saidapet' });

    expect(res.status).toBe(400);
    expect(res.body.geminiAvailable).toBe(false);
    expect(res.body.error).toMatch(/required/i);
  });

  it('rejects disallowed MIME types like SVG or non-image magic bytes', async () => {
    const app = await createApp({ enableVite: false });

    const svgRes = await request(app)
      .post('/api/assess')
      .send({
        imageBase64: `data:image/svg+xml;base64,${Buffer.from('<svg></svg>').toString('base64')}`,
        mimeType: 'image/svg+xml',
      });
    expect(svgRes.status).toBe(400);
    expect(svgRes.body.error).toMatch(/only jpeg, png, and webp/i);

    // Spoofed MIME claiming PNG but containing plain text bytes
    const spoofRes = await request(app)
      .post('/api/assess')
      .send({
        imageBase64: Buffer.from('NOT_A_REAL_PNG_FILE_CONTENT').toString('base64'),
        mimeType: 'image/png',
      });
    expect(spoofRes.status).toBe(400);
    expect(spoofRes.body.error).toMatch(/not a valid jpeg, png, or webp/i);
  });

  it('rejects images larger than 10 MB with 413', async () => {
    const app = await createApp({ enableVite: false });
    // Create an 11 MB buffer starting with PNG magic bytes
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

  it('falls back to labelled DEMONSTRATION ANALYSIS and sanitizes text when GEMINI_API_KEY is absent', async () => {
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
    expect(res.body.assessment.visualSummary).toContain('DEMONSTRATION ANALYSIS');
    expect(res.body.sanitizedInput.locationName).toBe('Kotturpuram');
    expect(res.body.sanitizedInput.observationNotes).not.toContain('<script>');
    expect(res.body.sanitizedInput.observationNotes.length).toBeLessThanOrEqual(500);
  });
});
