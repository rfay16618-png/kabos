import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState } from "react";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { clipLength, sourceLength, type MediaItem } from "@/lib/project-types";

const C = { bg: "#050505", panel: "#111111", panel2: "#1C1C1E", text: "#FFFFFF", muted: "#8E8E93", line: "#2C2C2E", mark: "#FF4D6D" };

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const sec = (n: number) => `${round1(n).toFixed(1)} ث`;

/* ------------------------------------------------------------------ */
/* عرض الصورة مع التعديلات (قص، تدوير، قلب، إضاءة، تباين) بدون تغيير الملف */
/* ------------------------------------------------------------------ */
export function EditedImage({ item, boxWidth, boxHeight }: { item: MediaItem; boxWidth: number; boxHeight: number }) {
  if (!boxWidth || !boxHeight) return null;

  let frameW = boxWidth;
  let frameH = boxHeight;
  if (item.crop) {
    const [a, b] = item.crop.split(":").map(Number);
    if (a > 0 && b > 0) {
      const aspect = a / b;
      frameW = Math.min(boxWidth, boxHeight * aspect);
      frameH = frameW / aspect;
    }
  }

  const rotation = item.rotation ?? 0;
  const swapped = rotation === 90 || rotation === 270;
  const imageW = swapped ? frameH : frameW;
  const imageH = swapped ? frameW : frameH;

  return (
    <View style={{ width: frameW, height: frameH, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
      <Image
        source={{ uri: item.uri }}
        resizeMode="cover"
        style={{
          width: imageW,
          height: imageH,
          // القلب أولاً ثم التدوير ليكون القلب بالنسبة للشاشة
          transform: [{ scaleX: item.flipH ? -1 : 1 }, { scaleY: item.flipV ? -1 : 1 }, { rotate: `${rotation}deg` }],
          filter: [{ brightness: item.brightness ?? 1 }, { contrast: item.contrast ?? 1 }],
        }}
      />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* مكونات صغيرة مشتركة                                                  */
/* ------------------------------------------------------------------ */
function StepRow({ label, value, onMinus, onPlus }: { label: string; value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={s.stepRow}>
      <View style={s.stepButtons}>
        <Pressable onPress={onMinus} style={s.stepBtn}><Text style={s.stepBtnText}>−</Text></Pressable>
        <Pressable onPress={onPlus} style={s.stepBtn}><Text style={s.stepBtnText}>＋</Text></Pressable>
      </View>
      <View style={s.stepInfo}>
        <Text style={s.stepLabel}>{label}</Text>
        <Text style={s.stepValue}>{value}</Text>
      </View>
    </View>
  );
}

function ActionButton({ icon, label, onPress, disabled }: { icon: keyof typeof MaterialIcons.glyphMap; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={[s.action, disabled && { opacity: 0.4 }]}>
      <MaterialIcons name={icon} size={17} color={C.text} />
      <Text style={s.actionText}>{label}</Text>
    </Pressable>
  );
}

/** شريط زمني: اضغط عليه لتحريك مؤشر التشغيل. المنطقة البيضاء هي الجزء المحتفظ به. */
function Track({ total, start, end, head, onSeek }: { total: number; start: number; end: number; head: number; onSeek: (t: number) => void }) {
  const [width, setWidth] = useState(0);
  const x = (t: number) => (total > 0 ? (t / total) * width : 0);
  return (
    <Pressable
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onPress={(e) => { if (width > 0) onSeek(clamp((e.nativeEvent.locationX / width) * total, 0, total)); }}
      style={s.track}
    >
      <View pointerEvents="none" style={s.trackBg} />
      <View pointerEvents="none" style={[s.trackKept, { left: x(start), width: Math.max(2, x(end) - x(start)) }]} />
      <View pointerEvents="none" style={[s.trackHead, { left: x(head) - 1.5 }]} />
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* لوحة القص والتقسيم والترتيب                                           */
/* ------------------------------------------------------------------ */
type ClipPanelProps = {
  item: MediaItem;
  index: number;
  count: number;
  canMergeNext: boolean;
  onChange: (patch: Partial<MediaItem>) => void;
  onSplit: (at: number) => void;
  onMergeNext: () => void;
  onMove: (dir: -1 | 1) => void;
};

export function ClipPanel({ item, index, count, canMergeNext, onChange, onSplit, onMergeNext, onMove }: ClipPanelProps) {
  const isVideo = item.type === "video";
  const total = sourceLength(item);
  const start = item.trimStart ?? 0;
  const end = item.trimEnd ?? total;
  const [head, setHead] = useState(start);
  const [lengthUnknown] = useState(isVideo && item.duration === undefined);

  const moveHead = (delta: number) => setHead((h) => round1(clamp(h + delta, 0, total)));

  const setTotal = (value: number) => {
    const v = clamp(value, 1, 3600);
    onChange({
      duration: v,
      trimStart: item.trimStart !== undefined ? Math.min(item.trimStart, Math.max(0, v - 0.2)) : undefined,
      trimEnd: item.trimEnd !== undefined ? Math.min(item.trimEnd, v) : undefined,
    });
  };

  const setStart = () => {
    if (head >= end - 0.2) return Alert.alert("البداية", "نقطة البداية لازم تكون قبل النهاية.");
    onChange({ trimStart: head });
  };
  const setEnd = () => {
    if (head <= start + 0.2) return Alert.alert("النهاية", "نقطة النهاية لازم تكون بعد البداية.");
    onChange({ trimEnd: head });
  };
  const split = () => {
    if (head <= start + 0.2 || head >= end - 0.2) return Alert.alert("التقسيم", "حرّك المؤشر إلى نقطة داخل المقطع ثم قسّم.");
    onSplit(head);
  };

  return (
    <ScrollView style={{ maxHeight: 520 }} showsVerticalScrollIndicator={false}>
      <View style={s.body}>
        <Text style={s.hint}>
          {isVideo
            ? "اضغط على الشريط لتحريك المؤشر (الأحمر)، ثم حدّد البداية أو النهاية أو قسّم المقطع عند المؤشر. المنطقة البيضاء هي الجزء المحتفظ به."
            : "حدّد المدة التي تظهر فيها الصورة في الفيديو."}
        </Text>

        {isVideo ? (
          <>
            <Track total={total} start={start} end={end} head={head} onSeek={(t) => setHead(round1(t))} />
            <View style={s.timesRow}>
              <Text style={s.time}>0.0 ث</Text>
              <Text style={s.timeMain}>المؤشر: {sec(head)}</Text>
              <Text style={s.time}>{sec(total)}</Text>
            </View>
            <View style={s.wrapRow}>
              <ActionButton icon="keyboard-arrow-right" label="+1ث" onPress={() => moveHead(1)} />
              <ActionButton icon="chevron-right" label="+0.1" onPress={() => moveHead(0.1)} />
              <ActionButton icon="chevron-left" label="−0.1" onPress={() => moveHead(-0.1)} />
              <ActionButton icon="keyboard-arrow-left" label="−1ث" onPress={() => moveHead(-1)} />
            </View>
            <View style={s.summary}>
              <Text style={s.summaryText}>الجزء المحتفظ به: {sec(start)} → {sec(end)}</Text>
              <Text style={s.summaryText}>مدة المقطع: {sec(clipLength(item))}</Text>
            </View>
            <View style={s.wrapRow}>
              <ActionButton icon="first-page" label="ابدأ من هنا" onPress={setStart} />
              <ActionButton icon="last-page" label="انتهِ هنا" onPress={setEnd} />
              <ActionButton icon="content-cut" label="قسّم هنا" onPress={split} />
              <ActionButton
                icon="restart-alt"
                label="إعادة الطول الكامل"
                disabled={item.trimStart === undefined && item.trimEnd === undefined}
                onPress={() => { onChange({ trimStart: undefined, trimEnd: undefined }); setHead(0); }}
              />
            </View>
            {lengthUnknown && (
              <StepRow
                label="طول الفيديو الأصلي"
                value={`${sec(total)} (لم يُعرف تلقائيًا، عدّله إذا لزم)`}
                onMinus={() => setTotal(total - 1)}
                onPlus={() => setTotal(total + 1)}
              />
            )}
          </>
        ) : (
          <StepRow
            label="مدة عرض الصورة"
            value={sec(item.duration ?? total)}
            onMinus={() => onChange({ duration: round1(clamp((item.duration ?? total) - 0.5, 1, 30)) })}
            onPlus={() => onChange({ duration: round1(clamp((item.duration ?? total) + 0.5, 1, 30)) })}
          />
        )}

        <Text style={s.sectionTitle}>الترتيب والدمج</Text>
        <View style={s.wrapRow}>
          <ActionButton icon="arrow-forward" label="تقديم" disabled={index <= 0} onPress={() => onMove(-1)} />
          <ActionButton icon="arrow-back" label="تأخير" disabled={index >= count - 1} onPress={() => onMove(1)} />
          <ActionButton icon="call-merge" label="دمج مع التالي" disabled={!canMergeNext} onPress={onMergeNext} />
        </View>
        <Text style={s.hint}>الدمج متاح فقط لقطعتين متتاليتين جاءتا من تقسيم نفس الفيديو.</Text>
      </View>
    </ScrollView>
  );
}

/* ------------------------------------------------------------------ */
/* محرر الصور                                                           */
/* ------------------------------------------------------------------ */
const CROPS: { label: string; value: string | undefined }[] = [
  { label: "أصلي", value: undefined },
  { label: "1:1", value: "1:1" },
  { label: "4:5", value: "4:5" },
  { label: "4:3", value: "4:3" },
  { label: "16:9", value: "16:9" },
  { label: "9:16", value: "9:16" },
];

export function ImageEditorPanel({ item, onChange }: { item: MediaItem; onChange: (patch: Partial<MediaItem>) => void }) {
  const rotation = item.rotation ?? 0;
  const brightness = item.brightness ?? 1;
  const contrast = item.contrast ?? 1;
  const edited = !!item.crop || rotation !== 0 || !!item.flipH || !!item.flipV || brightness !== 1 || contrast !== 1;

  const rotate = (delta: 90 | -90) => onChange({ rotation: ((((rotation + delta) % 360) + 360) % 360) as 0 | 90 | 180 | 270 });
  const step = (key: "brightness" | "contrast", current: number, delta: number) => {
    const value = round1(clamp(current + delta, 0.5, 1.5));
    onChange(key === "brightness" ? { brightness: value } : { contrast: value });
  };
  const pct = (v: number) => `${v === 1 ? "" : v > 1 ? "+" : "−"}${Math.abs(Math.round((v - 1) * 100))}%`;

  return (
    <ScrollView style={{ maxHeight: 560 }} showsVerticalScrollIndicator={false}>
      <View style={s.body}>
        <View style={s.imageStage}>
          <EditedImage item={item} boxWidth={250} boxHeight={170} />
        </View>
        <Text style={s.hint}>التعديلات محفوظة داخل المشروع ولا تغيّر صورتك الأصلية.</Text>

        <Text style={s.sectionTitle}>القص</Text>
        <View style={s.wrapRow}>
          {CROPS.map((crop) => {
            const selected = (item.crop ?? undefined) === crop.value;
            return (
              <Pressable key={crop.label} onPress={() => onChange({ crop: crop.value })} style={[s.chip, selected && s.chipSelected]}>
                <Text style={[s.chipText, selected && { color: C.bg }]}>{crop.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={s.sectionTitle}>التدوير والقلب</Text>
        <View style={s.wrapRow}>
          <ActionButton icon="rotate-left" label="يسار" onPress={() => rotate(-90)} />
          <ActionButton icon="rotate-right" label="يمين" onPress={() => rotate(90)} />
          <ActionButton icon="flip" label={item.flipH ? "إلغاء القلب الأفقي" : "قلب أفقي"} onPress={() => onChange({ flipH: !item.flipH })} />
          <ActionButton icon="flip-camera-android" label={item.flipV ? "إلغاء القلب العمودي" : "قلب عمودي"} onPress={() => onChange({ flipV: !item.flipV })} />
        </View>

        <Text style={s.sectionTitle}>الإضاءة والتباين</Text>
        <StepRow label="الإضاءة" value={pct(brightness)} onMinus={() => step("brightness", brightness, -0.1)} onPlus={() => step("brightness", brightness, 0.1)} />
        <StepRow label="التباين" value={pct(contrast)} onMinus={() => step("contrast", contrast, -0.1)} onPlus={() => step("contrast", contrast, 0.1)} />

        <Pressable
          disabled={!edited}
          onPress={() => onChange({ crop: undefined, rotation: 0, flipH: false, flipV: false, brightness: 1, contrast: 1 })}
          style={[s.reset, !edited && { opacity: 0.4 }]}
        >
          <MaterialIcons name="restart-alt" size={18} color={C.text} />
          <Text style={s.actionText}>إعادة ضبط كل التعديلات</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { gap: 10 },
  hint: { color: C.muted, fontSize: 12, lineHeight: 19, textAlign: "right" },
  sectionTitle: { color: C.text, fontSize: 13, fontWeight: "900", textAlign: "right", marginTop: 6 },
  wrapRow: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 },
  action: { flexDirection: "row-reverse", alignItems: "center", gap: 5, backgroundColor: C.panel2, borderRadius: 10, borderWidth: 1, borderColor: C.line, paddingHorizontal: 11, paddingVertical: 9 },
  actionText: { color: C.text, fontSize: 11, fontWeight: "800" },
  chip: { backgroundColor: C.panel2, borderRadius: 11, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 9 },
  chipSelected: { backgroundColor: C.text, borderColor: C.text },
  chipText: { color: C.muted, fontSize: 12, fontWeight: "800" },
  track: { height: 46, justifyContent: "center", marginTop: 4 },
  trackBg: { position: "absolute", left: 0, right: 0, height: 14, borderRadius: 5, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line },
  trackKept: { position: "absolute", height: 14, borderRadius: 5, backgroundColor: C.text, opacity: 0.85 },
  trackHead: { position: "absolute", width: 3, height: 34, borderRadius: 2, backgroundColor: C.mark },
  timesRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  time: { color: C.muted, fontSize: 10 },
  timeMain: { color: C.text, fontSize: 12, fontWeight: "900" },
  summary: { backgroundColor: C.panel2, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 11, gap: 4 },
  summaryText: { color: C.text, fontSize: 11, fontWeight: "700", textAlign: "right" },
  stepRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", backgroundColor: C.panel2, borderRadius: 13, borderWidth: 1, borderColor: C.line, padding: 12 },
  stepInfo: { flex: 1 },
  stepLabel: { color: C.text, fontSize: 13, fontWeight: "800", textAlign: "right" },
  stepValue: { color: C.muted, fontSize: 11, textAlign: "right", marginTop: 3 },
  stepButtons: { flexDirection: "row-reverse", gap: 8 },
  stepBtn: { width: 42, height: 38, borderRadius: 11, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  stepBtnText: { color: C.text, fontSize: 22, fontWeight: "900" },
  imageStage: { alignSelf: "center", width: 250, height: 170, backgroundColor: C.bg, borderRadius: 14, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  reset: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 7, backgroundColor: C.panel2, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingVertical: 12, marginTop: 6 },
});
