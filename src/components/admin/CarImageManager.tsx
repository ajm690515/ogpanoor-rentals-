"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import type { CarImageItem } from "@/types/domain";
import {
  deleteCarImage,
  moveCarImage,
  setPrimaryCarImage,
  uploadCarImage,
  type CarActionState,
} from "@/lib/actions/cars";

const initialState: CarActionState = {};

export function CarImageManager({
  carId,
  images,
}: {
  carId: string;
  images: CarImageItem[];
}) {
  const uploadAction = uploadCarImage.bind(null, carId);
  const [state, formAction, isUploading] = useActionState(
    uploadAction,
    initialState
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyImageId, setBusyImageId] = useState<string | null>(null);
  const [selectedCount, setSelectedCount] = useState(0);

  async function handleSetPrimary(imageId: string) {
    setActionError(null);
    setBusyImageId(imageId);
    const result = await setPrimaryCarImage(carId, imageId);
    if (result.error) setActionError(result.error);
    setBusyImageId(null);
  }

  async function handleMove(imageId: string, direction: "up" | "down") {
    setActionError(null);
    setBusyImageId(imageId);
    const result = await moveCarImage(carId, imageId, direction);
    if (result.error) setActionError(result.error);
    setBusyImageId(null);
  }

  async function handleDelete(imageId: string) {
    setActionError(null);
    setBusyImageId(imageId);
    const result = await deleteCarImage(carId, imageId);
    if (result.error) setActionError(result.error);
    setBusyImageId(null);
  }

  return (
    <div className="space-y-5">
      <form
        action={formAction}
        className="space-y-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Upload Photos (Multi-select · JPEG/PNG/WebP · max 5 MB each)
        </p>

        <input
          type="file"
          name="files"
          multiple
          accept="image/jpeg,image/png,image/webp"
          required
          onChange={(e) => setSelectedCount(e.target.files?.length ?? 0)}
          className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
        />

        {selectedCount > 0 && (
          <p className="text-[11px] font-medium text-amber-800">
            {selectedCount} {selectedCount === 1 ? "photo" : "photos"} selected
            (up to 10 per batch)
          </p>
        )}

        <input
          type="text"
          name="altText"
          placeholder="Optional shared caption (e.g. Exterior gallery)"
          maxLength={140}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-amber-500"
        />

        <button
          type="submit"
          disabled={isUploading}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
        >
          {isUploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Uploading…
            </>
          ) : (
            <>
              <Upload className="h-3.5 w-3.5" />
              Upload to Supabase Storage
            </>
          )}
        </button>

        {state.error && (
          <p className="flex items-start gap-1.5 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {state.error}
          </p>
        )}
        {state.success && (
          <p className="flex items-center gap-1.5 text-xs text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {state.success}
          </p>
        )}
      </form>

      {actionError && (
        <p className="flex items-center gap-1.5 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {actionError}
        </p>
      )}

      {images.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
          No photos uploaded yet. The storefront displays a sleek placeholder
          until you add a photo.
        </p>
      ) : (
        <div className="space-y-2.5">
          <p className="text-[11px] text-slate-500">
            The cover photo (<strong>★ Primary</strong>) appears first on the
            homepage showcase and catalog. Use arrows to reorder gallery photos.
          </p>

          {images.map((img, index) => {
            const busy = busyImageId === img.id;
            const isFirstGallery = img.isPrimary || index <= 1;
            const isLast = index === images.length - 1;

            return (
              <div
                key={img.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.publicUrl}
                  alt={img.altText || "Vehicle photo"}
                  className="h-16 w-24 shrink-0 rounded-lg bg-slate-100 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {img.isPrimary ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        <Star className="h-3 w-3 fill-amber-600 text-amber-600" />
                        Primary Cover
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSetPrimary(img.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-800 disabled:opacity-50"
                      >
                        <Star className="h-3 w-3" />
                        Set cover
                      </button>
                    )}
                  </div>
                  <p className="mt-1 truncate text-[11px] text-slate-500">
                    #{index + 1} · {img.altText || "No caption"}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {!img.isPrimary && (
                    <>
                      <button
                        type="button"
                        disabled={busy || isFirstGallery}
                        onClick={() => handleMove(img.id, "up")}
                        title="Move earlier"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busy || isLast}
                        onClick={() => handleMove(img.id, "down")}
                        title="Move later"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(img.id)}
                    title="Delete photo"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
