import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import type { FocalPoint, ImageAsset, ImageFitMode } from '../types/invite';
import { compressImageFile, formatBytes } from '../utils/imageCompression';
import { uploadInviteImage } from '../services/inviteService';

interface PhotoUploaderProps {
  slug: string;
  label: string;
  helperText?: string;
  asset: ImageAsset | null;
  onChange: (next: ImageAsset | null) => void;
  maxDimension?: number;
}

const FOCAL_POINTS: { id: FocalPoint; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'center', label: 'Center' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
];

/**
 * Reusable photo uploader with client-side canvas compression, Firebase Storage
 * upload (with automatic offline Data URL fallback), fit toggle (cover/contain),
 * and focal-point selector so portrait faces never get cropped across devices.
 */
export function PhotoUploader({
  slug,
  label,
  helperText,
  asset,
  onChange,
  maxDimension = 1200,
}: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatusNote(null);
    setBusy(true);
    try {
      const compressed = await compressImageFile(file, { maxDimension, quality: 0.8 });
      const uploaded = await uploadInviteImage(slug, compressed.blob, compressed.dataUrl, 'cover');
      onChange({
        url: uploaded.url,
        alt: file.name.replace(/\.[^.]+$/, ''),
        fit: asset?.fit ?? 'cover',
        focalPoint: asset?.focalPoint ?? 'top',
        name: file.name,
      });
      setStatusNote(
        `Compressed ${formatBytes(compressed.originalBytes)} → ${formatBytes(compressed.compressedBytes)} (${
          uploaded.storageMode === 'firebase-storage' ? 'uploaded' : 'local draft'
        })`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">{label}</span>
        {asset && (
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setStatusNote(null);
            }}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        className="hidden"
      />

      {!asset ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex w-full min-h-[96px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center transition hover:border-slate-500 hover:bg-slate-100 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
          ) : (
            <ImagePlus className="h-5 w-5 text-slate-600" />
          )}
          <span className="text-xs font-semibold text-slate-700">
            {busy ? 'Compressing image...' : 'Tap to upload photo'}
          </span>
          {helperText && <span className="text-[11px] text-slate-500">{helperText}</span>}
        </button>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
          <div className="flex items-start gap-3">
            <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              <img
                src={asset.url}
                alt={asset.alt}
                className={`h-full w-full ${asset.fit === 'contain' ? 'object-contain' : 'object-cover'} ${
                  asset.focalPoint === 'top'
                    ? 'object-top'
                    : asset.focalPoint === 'bottom'
                      ? 'object-bottom'
                      : asset.focalPoint === 'left'
                        ? 'object-left'
                        : asset.focalPoint === 'right'
                          ? 'object-right'
                          : 'object-center'
                }`}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="truncate text-xs font-semibold text-slate-800">{asset.name || 'Uploaded image'}</p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                Replace Photo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Fit Mode</label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                {(['cover', 'contain'] as ImageFitMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChange({ ...asset, fit: mode })}
                    className={`min-h-[34px] rounded-md text-[11px] font-semibold capitalize transition ${
                      asset.fit === mode
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Focal Point</label>
              <select
                value={asset.focalPoint}
                onChange={(e) => onChange({ ...asset, focalPoint: e.target.value as FocalPoint })}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800"
              >
                {FOCAL_POINTS.map((fp) => (
                  <option key={fp.id} value={fp.id}>
                    {fp.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {statusNote && <p className="text-[11px] font-medium text-emerald-700">{statusNote}</p>}
      {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}
