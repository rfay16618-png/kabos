export type MediaItem = {
  id: string;
  uri: string;
  type: "image" | "video";
  name: string;
  /** فيديو: طول المصدر بالثواني. صورة: مدة العرض بالثواني. */
  duration?: number;
  /** فيديو فقط: نقطة البداية والنهاية (بالثواني) بعد القص. */
  trimStart?: number;
  trimEnd?: number;
  /** صورة فقط: تعديلات غير مدمّرة (لا تغيّر الملف الأصلي). */
  rotation?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  /** 1 = بدون تغيير */
  brightness?: number;
  contrast?: number;
  /** مثل "1:1" أو "16:9". غير موجود = بدون قص. */
  crop?: string;
};

export type Project = {
  id: string;
  name: string;
  ratio: string;
  updatedAt: string;
  media: MediaItem[];
  text: string;
  music: string;
  filter: string;
  speed: number;
  transition: string;
  effect?: string;
  animation?: string;
  captions?: string[];
  captionStyle?: string;
  font?: string;
  fontSize?: number;
  textColor?: string;
  textStrokeColor?: string;
  textShadowColor?: string;
  textOpacity?: number;
  textBrightness?: number;
  textGradient?: string[];
  textGlow?: boolean;
  textBehindBody?: boolean;
  textStretch?: number;
  bodyFeather?: number;
  bodyEdgeStrength?: number;
  decoration?: string;
  sticker?: string;
  safeZone?: "none" | "tiktok" | "youtube" | "reels" | "story";
  blenderPreset?: "none" | "text3d" | "neon3d" | "metal3d" | "glass3d" | "particles";
  adjustExposure?: number;
  adjustContrast?: number;
  adjustSaturation?: number;
  audioVolume?: number;
  fadeIn?: boolean;
  fadeOut?: boolean;
  noiseReduction?: boolean;
  extractedAudio?: boolean;
  exportQuality?: string;
  exportFps?: number;
};

export const STORAGE_KEY = "ibdai-projects-v1";
export const IMAGE_DEFAULT_SECONDS = 3;
/** تُستخدم عندما لا يعرف التطبيق طول الفيديو (مثلاً مشاريع قديمة). */
export const VIDEO_FALLBACK_SECONDS = 10;

export function sourceLength(item: MediaItem): number {
  return item.duration ?? (item.type === "video" ? VIDEO_FALLBACK_SECONDS : IMAGE_DEFAULT_SECONDS);
}

/** مدة المقطع الفعلية بعد القص. */
export function clipLength(item: MediaItem): number {
  if (item.type === "image") return item.duration ?? IMAGE_DEFAULT_SECONDS;
  const total = sourceLength(item);
  const start = item.trimStart ?? 0;
  const end = item.trimEnd ?? total;
  return Math.max(0, end - start);
}

/** هل يمكن دمج المقطعين (قطعتان متتاليتان من نفس الفيديو)؟ */
export function canMergeClips(a?: MediaItem, b?: MediaItem): boolean {
  if (!a || !b) return false;
  if (a.type !== "video" || b.type !== "video" || a.uri !== b.uri) return false;
  return (a.trimEnd ?? sourceLength(a)) === (b.trimStart ?? 0);
}

export function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
