import { cacheDirectory } from "expo-file-system/legacy";
import { FFmpegKit, ReturnCode } from "ffmpeg-kit-react-native";
import type { MediaItem, Project } from "./project-types";

export type NativeProgress = (progress: number) => void;

function quote(value: string) {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function outputPath(name: string) {
  return `${cacheDirectory || ""}${name}`;
}

export async function trimVideo(item: MediaItem, onProgress?: NativeProgress) {
  if (item.type !== "video") throw new Error("القص الأصلي متاح للفيديو فقط");
  const output = outputPath(`ibdai-trim-${Date.now()}.mp4`);
  const start = item.trimStart ?? 0;
  const duration = Math.max(0.1, (item.trimEnd ?? (item.duration || 10)) - start);
  const command = `-y -ss ${start} -i ${quote(item.uri)} -t ${duration} -c:v h264 -c:a aac -movflags +faststart ${quote(output)}`;
  return run(command, output, onProgress);
}

export async function extractAudio(item: MediaItem, onProgress?: NativeProgress) {
  const output = outputPath(`ibdai-audio-${Date.now()}.m4a`);
  const command = `-y -i ${quote(item.uri)} -vn -c:a aac -b:a 192k ${quote(output)}`;
  return run(command, output, onProgress);
}

export async function exportProject(project: Project, onProgress?: NativeProgress) {
  const first = project.media.find((item) => item.type === "video");
  if (!first) throw new Error("أضف فيديو واحدًا على الأقل للتصدير Native");
  const output = outputPath(`ibdai-export-${Date.now()}.mp4`);
  const start = first.trimStart ?? 0;
  const duration = Math.max(0.1, (first.trimEnd ?? (first.duration || 10)) - start);
  const scale = project.exportQuality === "480p" ? "scale=-2:480" : project.exportQuality === "720p" ? "scale=-2:720" : project.exportQuality === "2K" ? "scale=-2:1440" : project.exportQuality === "4K" ? "scale=-2:2160" : "scale=-2:1080";
  const fps = project.exportFps || 30;
  const command = `-y -ss ${start} -i ${quote(first.uri)} -t ${duration} -vf ${quote(`${scale},fps=${fps}`)} -c:v h264 -preset veryfast -crf 20 -c:a aac -movflags +faststart ${quote(output)}`;
  return run(command, output, onProgress);
}

async function run(command: string, output: string, onProgress?: NativeProgress) {
  onProgress?.(1);
  const session = await FFmpegKit.executeAsync(command, undefined, undefined, (statistics) => {
    const duration = statistics.getTime();
    onProgress?.(Math.min(99, Math.max(2, Math.round(duration / 1000))));
  });
  const code = await session.getReturnCode();
  if (!ReturnCode.isSuccess(code)) throw new Error(`FFmpeg Native failed: ${code}`);
  onProgress?.(100);
  return output;
}
