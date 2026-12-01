import React, { useRef } from 'react';
import { UploadCloud } from 'lucide-react';

interface ImageUploaderProps {
  imageDataUrl: string;
  imageLabel: string;
  onFileSelected: (file: File | null) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  imageDataUrl,
  imageLabel,
  onFileSelected,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="space-y-2">
      <label
        htmlFor="disaster-image-upload"
        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]"
      >
        Satellite / Drone Image File
      </label>
      <input
        id="disaster-image-upload"
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-label="Upload satellite, SAR, or UAV disaster image file"
        onChange={(e) => onFileSelected(e.target.files?.[0] ?? null)}
        className="sr-only"
      />
      {!imageDataUrl ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Click to upload satellite or UAV imagery (PNG, JPEG, WebP, max 10 MB)"
          className="w-full h-48 border-2 border-dashed border-[var(--border-ink)] bg-[var(--bg-surface-deep)] hover:bg-[var(--sand)]/45 transition-colors flex flex-col items-center justify-center gap-2 p-4 cursor-pointer"
        >
          <UploadCloud
            className="w-8 h-8 text-[var(--monsoon-indigo)]"
            strokeWidth={1.6}
            aria-hidden="true"
          />
          <span className="font-display text-sm font-bold text-[var(--text-primary)]">
            Click to upload satellite or UAV imagery
          </span>
          <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
            PNG, JPEG, WebP · Max 10 MB
          </span>
        </button>
      ) : (
        <div className="border-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
          <img
            src={imageDataUrl}
            alt={
              imageLabel
                ? `Uploaded disaster imagery preview: ${imageLabel}`
                : 'Uploaded disaster imagery preview'
            }
            width={1280}
            height={714}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-52 object-cover border-b-2 border-[var(--border-ink)]"
          />
          <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-[11px] truncate text-[var(--text-primary)]">
              {imageLabel}
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Replace uploaded disaster imagery file"
              className="font-mono text-[11px] font-bold uppercase text-[var(--monsoon-indigo)] underline cursor-pointer shrink-0"
            >
              Replace
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
