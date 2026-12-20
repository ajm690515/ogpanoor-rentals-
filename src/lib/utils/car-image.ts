import type { Car } from "@/types/domain";

const TONE_LIST: Car["accentTone"][] = [
  "slate",
  "amber",
  "emerald",
  "indigo",
  "zinc",
  "stone",
];

/** Deterministic fallback tone for cars without uploaded photos yet */
export function pickAccentTone(seed: string): Car["accentTone"] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return TONE_LIST[hash % TONE_LIST.length] ?? "slate";
}

export function buildPublicCarImageUrl(storagePath: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return "";
  const cleaned = storagePath.replace(/^\/+/, "");
  return `${baseUrl.replace(/\/+$/, "")}/storage/v1/object/public/car-images/${cleaned}`;
}
