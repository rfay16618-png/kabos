import type { MediaItem, Project } from "./project-types";

export type NativeProgress = (progress: number) => void;

/**
 * هذه الطبقة هي نقطة الربط لمحرك التصدير Native.
 * لا نضع محاكاة هنا: نسخة Expo الحالية لا تحتوي محرك FFmpeg مدعومًا قابلًا للبناء.
 * عند إضافة custom Expo module مدعوم، تُنفّذ الدوال هنا دون تغيير واجهة التصدير.
 */
function unavailable(): never {
  throw new Error("محرك التصدير Native غير مضمّن في هذه النسخة. المعاينة والتحرير يعملان محليًا، أما إخراج MP4 فيحتاج custom Expo module مدعومًا.");
}

export async function trimVideo(_item: MediaItem, _onProgress?: NativeProgress): Promise<string> { return unavailable(); }
export async function extractAudio(_item: MediaItem, _onProgress?: NativeProgress): Promise<string> { return unavailable(); }
export async function exportProject(_project: Project, _onProgress?: NativeProgress): Promise<string> { return unavailable(); }
