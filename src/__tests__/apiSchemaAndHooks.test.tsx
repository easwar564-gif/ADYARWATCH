import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { parseAgent1VisionAssessment } from '../types/api';
import { useAssessment, MAX_IMAGE_UPLOAD_BYTES } from '../hooks/useAssessment';
import { buildDemonstrationFallbackAssessment } from '../data/adyarCorridorData';

describe('API Schema Validation & useAssessment Hook', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('validates complete Agent 01 payloads and rejects incomplete/out-of-range payloads', () => {
    const valid = buildDemonstrationFallbackAssessment('Flood', 'UAV', 'Saidapet');
    expect(parseAgent1VisionAssessment(valid)).toEqual(valid);

    expect(parseAgent1VisionAssessment(null)).toBeNull();
    expect(parseAgent1VisionAssessment({})).toBeNull();
    expect(
      parseAgent1VisionAssessment({
        ...valid,
        visibleWaterIndicators: {
          ...valid.visibleWaterIndicators,
          estimatedCoveragePercent: 140,
        },
      })
    ).toBeNull();
  });

  it('rejects disallowed file MIME types and >10 MB files in handleFileChange', () => {
    const onComplete = vi.fn();
    const { result } = renderHook(() =>
      useAssessment({ onAssessmentComplete: onComplete })
    );

    const badMimeFile = new File(['<svg/>'], 'bad.svg', { type: 'image/svg+xml' });
    act(() => {
      result.current.handleFileChange(badMimeFile);
    });
    expect(result.current.errorKind).toBe('validation');
    expect(result.current.errorMsg).toMatch(/jpeg, png, or webp/i);

    const largeFile = new File(['x'], 'huge.png', { type: 'image/png' });
    Object.defineProperty(largeFile, 'size', { value: MAX_IMAGE_UPLOAD_BYTES + 1 });
    act(() => {
      result.current.handleFileChange(largeFile);
    });
    expect(result.current.errorKind).toBe('validation');
    expect(result.current.errorMsg).toMatch(/10 mb/i);
  });

  it('loads sample preset metadata and handles successful live Gemini response', async () => {
    const onStart = vi.fn();
    const onComplete = vi.fn();
    const aiPayload = buildDemonstrationFallbackAssessment('Flood', 'UAV', 'Manapakkam');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (String(url).includes('/api/assess')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              geminiAvailable: true,
              isDemonstrationFallback: false,
              model: 'gemini-4-hydrogen',
              provenance: 'AI_ESTIMATE',
              generatedAt: '2026-11-30T12:00:00.000Z',
              sanitizedInput: {
                disasterType: 'Flood',
                imageType: 'UAV',
                locationName: 'Manapakkam',
                observationNotes: '',
              },
              assessment: aiPayload,
            }),
          };
        }
        throw new Error('sample image fetch bypassed in test');
      })
    );

    const { result } = renderHook(() =>
      useAssessment({
        onAssessmentStart: onStart,
        onAssessmentComplete: onComplete,
      })
    );

    await act(async () => {
      await result.current.handleLoadSamplePreset('sample-uav-corridor');
    });
    expect(result.current.locationName).toBe('Manapakkam');

    await act(async () => {
      await result.current.handleAnalyseDisaster();
    });

    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].provenance).toBe('AI_ESTIMATE');
    expect(result.current.successMsg).toMatch(/gemini vision assessment recorded/i);
    expect(result.current.errorMsg).toBeNull();
  });

  it('surfaces validation error on 400 response without creating an observation', async () => {
    const onComplete = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (String(url).includes('/api/assess')) {
          return {
            ok: false,
            status: 400,
            json: async () => ({
              geminiAvailable: false,
              error: 'Unsupported image format.',
            }),
          };
        }
        throw new Error('sample image fetch bypassed');
      })
    );

    const { result } = renderHook(() =>
      useAssessment({ onAssessmentComplete: onComplete })
    );

    await act(async () => {
      await result.current.handleLoadSamplePreset('sample-uav-corridor');
    });
    await act(async () => {
      await result.current.handleAnalyseDisaster();
    });

    expect(onComplete).not.toHaveBeenCalled();
    expect(result.current.errorKind).toBe('validation');
    expect(result.current.errorMsg).toBe('Unsupported image format.');
  });

  it('falls back to labelled DEMONSTRATION ANALYSIS on 502 or network failure', async () => {
    const onComplete = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (String(url).includes('/api/assess')) {
          throw new Error('offline');
        }
        throw new Error('sample bypass');
      })
    );

    const { result } = renderHook(() =>
      useAssessment({ onAssessmentComplete: onComplete })
    );

    await act(async () => {
      await result.current.handleLoadSamplePreset('sample-road-blockage');
    });
    await act(async () => {
      await result.current.handleAnalyseDisaster();
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].isDemonstrationFallback).toBe(true);
    expect(result.current.errorKind).toBe('fallback');
    expect(result.current.errorMsg).toContain('DEMONSTRATION ANALYSIS');
  });

  it('reads a valid PNG upload via FileReader and falls back cleanly on HTTP 502 response', async () => {
    const onComplete = vi.fn();
    const validPng = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'adyar-frame.png', {
      type: 'image/png',
    });

    class SyncFileReader {
      result: string | ArrayBuffer | null = null;
      onload: (() => void) | null = null;
      readAsDataURL() {
        this.result = 'data:image/png;base64,iVBORw0KGgo=';
        this.onload?.();
      }
    }
    vi.stubGlobal('FileReader', SyncFileReader);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: async () => ({
          geminiAvailable: false,
          isDemonstrationFallback: true,
          notice: 'Upstream model unavailable.',
        }),
      })
    );

    const { result } = renderHook(() =>
      useAssessment({ onAssessmentComplete: onComplete })
    );

    act(() => {
      result.current.handleFileChange(validPng);
    });
    expect(result.current.imageLabel).toBe('adyar-frame.png');
    expect(result.current.imageDataUrl).toBe('data:image/png;base64,iVBORw0KGgo=');

    await act(async () => {
      await result.current.handleAnalyseDisaster();
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].isDemonstrationFallback).toBe(true);
    expect(result.current.errorKind).toBe('fallback');
    expect(result.current.errorMsg).toContain('Upstream model unavailable.');
  });
});

