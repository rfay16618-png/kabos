import AsyncStorage from "@react-native-async-storage/async-storage";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { clipLength, STORAGE_KEY, type Project } from "@/lib/project-types";

const C = { bg: "#050505", panel: "#111111", panel2: "#1C1C1E", text: "#FFFFFF", muted: "#8E8E93", line: "#2C2C2E", warn: "#FFB020" };

// معدل البت تقريبي (ميغابت/ثانية عند 30 إطار) لتقدير الحجم فقط
const QUALITIES = [
  { label: "480p", note: "حجم صغير", mbps: 1.5 },
  { label: "720p", note: "جودة جيدة", mbps: 4 },
  { label: "1080p", note: "موصى به", mbps: 8 },
  { label: "2K", note: "جودة عالية", mbps: 16 },
  { label: "4K", note: "أعلى جودة", mbps: 35 },
];
const FPS_OPTIONS = [24, 30, 60];

type Status = "idle" | "running" | "done";

export default function ExportScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [quality, setQuality] = useState("1080p");
  const [fps, setFps] = useState(30);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      const list: Project[] = raw ? JSON.parse(raw) : [];
      const found = list.find((item) => item.id === params.id) || list[0];
      if (found) {
        setProject(found);
        if (found.exportQuality) setQuality(found.exportQuality);
        if (found.exportFps) setFps(found.exportFps);
      }
    });
  }, [params.id]);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const persist = async (patch: Partial<Project>) => {
    if (!project) return;
    const next = { ...project, ...patch, updatedAt: new Date().toISOString() };
    setProject(next);
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const list: Project[] = raw ? JSON.parse(raw) : [];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list.map((item) => (item.id === next.id ? next : item))));
  };

  const chooseQuality = (label: string) => { if (status === "running") return; setQuality(label); persist({ exportQuality: label }); };
  const chooseFps = (value: number) => { if (status === "running") return; setFps(value); persist({ exportFps: value }); };

  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } };
  const start = () => {
    stop();
    setProgress(0);
    setStatus("running");
    let value = 0;
    timer.current = setInterval(() => {
      value = Math.min(100, value + 4);
      setProgress(value);
      if (value >= 100) { stop(); setStatus("done"); }
    }, 150);
  };
  const cancel = () => { stop(); setProgress(0); setStatus("idle"); };

  if (!project) {
    return <ScreenContainer style={styles.container}><View style={styles.center}><Text style={styles.muted}>جاري التحميل...</Text></View></ScreenContainer>;
  }

  const seconds = project.media.reduce((sum, item) => sum + clipLength(item), 0) / (project.speed || 1);
  const selected = QUALITIES.find((q) => q.label === quality) ?? QUALITIES[2];
  const sizeMb = (selected.mbps * (fps / 30) * seconds) / 8;
  const empty = project.media.length === 0;

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.topbar}>
        <Pressable onPress={() => { cancel(); router.back(); }} style={styles.topIcon}><MaterialIcons name="close" size={25} color={C.text} /></Pressable>
        <View style={styles.titleWrap}>
          <Text style={styles.kicker}>إبداعي ستوديو · تصدير</Text>
          <Text style={styles.title}>{project.name}</Text>
        </View>
        <View style={styles.topIcon} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.notice}>
          <MaterialIcons name="info-outline" size={20} color={C.warn} />
          <Text style={styles.noticeText}>
            معالجة الفيديو الفعلية لم تُربط بعد. زر التجربة يعرض واجهة التقدم والإلغاء فقط، ولا يُنشئ ملف فيديو.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>ملخص المشروع</Text>
          <View style={styles.summaryRow}><Text style={styles.value}>{project.media.length}</Text><Text style={styles.label}>عدد المقاطع</Text></View>
          <View style={styles.summaryRow}><Text style={styles.value}>{seconds.toFixed(1)} ث</Text><Text style={styles.label}>المدة</Text></View>
          <View style={styles.summaryRow}><Text style={styles.value}>{project.ratio}</Text><Text style={styles.label}>المقاس</Text></View>
          <View style={styles.summaryRow}><Text style={styles.value}>{project.speed}x</Text><Text style={styles.label}>السرعة</Text></View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>الجودة</Text>
          <View style={styles.chips}>
            {QUALITIES.map((q) => {
              const on = q.label === quality;
              return (
                <Pressable key={q.label} onPress={() => chooseQuality(q.label)} style={[styles.chip, on && styles.chipOn]}>
                  <Text style={[styles.chipTitle, on && { color: C.bg }]}>{q.label}</Text>
                  <Text style={[styles.chipNote, on && { color: C.bg }]}>{q.note}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.sectionTitle, { marginTop: 14 }]}>عدد الإطارات في الثانية</Text>
          <View style={styles.chips}>
            {FPS_OPTIONS.map((value) => {
              const on = value === fps;
              return (
                <Pressable key={value} onPress={() => chooseFps(value)} style={[styles.chip, on && styles.chipOn]}>
                  <Text style={[styles.chipTitle, on && { color: C.bg }]}>{value} fps</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.muted}>الحجم التقريبي: {sizeMb < 1 ? "أقل من 1" : sizeMb.toFixed(1)} ميغابايت (تقدير فقط)</Text>
        </View>

        {status !== "idle" && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{status === "running" ? "جاري التجربة..." : "انتهت التجربة"}</Text>
            <View style={styles.barBg}><View style={[styles.barFill, { width: `${progress}%` }]} /></View>
            <Text style={styles.muted}>{progress}%</Text>
            {status === "done" && <Text style={styles.noticeText}>هذه محاكاة للواجهة، لم يتم إنشاء أي ملف.</Text>}
          </View>
        )}

        {status === "running" ? (
          <Pressable onPress={cancel} style={styles.cancel}>
            <MaterialIcons name="stop" size={21} color={C.text} />
            <Text style={styles.cancelText}>إلغاء</Text>
          </Pressable>
        ) : (
          <Pressable disabled={empty} onPress={start} style={[styles.primary, empty && { opacity: 0.45 }]}>
            <MaterialIcons name="play-arrow" size={22} color={C.bg} />
            <Text style={styles.primaryText}>{status === "done" ? "إعادة التجربة" : "تجربة التصدير (محاكاة)"}</Text>
          </Pressable>
        )}
        {empty && <Text style={[styles.muted, { marginTop: 8 }]}>أضف صورًا أو فيديو للمشروع أولًا.</Text>}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  topbar: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10 },
  topIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  titleWrap: { flex: 1, alignItems: "center" },
  kicker: { color: C.muted, fontSize: 11, fontWeight: "700" },
  title: { color: C.text, fontSize: 16, fontWeight: "900", marginTop: 3 },
  notice: { flexDirection: "row-reverse", alignItems: "flex-start", gap: 9, backgroundColor: C.panel, borderRadius: 14, borderWidth: 1, borderColor: C.warn, padding: 12 },
  noticeText: { flex: 1, color: C.text, fontSize: 12, lineHeight: 19, textAlign: "right" },
  card: { backgroundColor: C.panel, borderRadius: 17, padding: 14, borderWidth: 1, borderColor: C.line, gap: 10 },
  sectionTitle: { color: C.text, fontSize: 15, fontWeight: "900", textAlign: "right" },
  summaryRow: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  label: { color: C.muted, fontSize: 12 },
  value: { color: C.text, fontSize: 13, fontWeight: "800" },
  muted: { color: C.muted, fontSize: 11, textAlign: "right" },
  chips: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: C.panel2, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 10, alignItems: "center", minWidth: 74 },
  chipOn: { backgroundColor: C.text, borderColor: C.text },
  chipTitle: { color: C.text, fontSize: 13, fontWeight: "900" },
  chipNote: { color: C.muted, fontSize: 9, marginTop: 2 },
  barBg: { height: 10, borderRadius: 5, backgroundColor: C.panel2, overflow: "hidden" },
  barFill: { height: 10, backgroundColor: C.text },
  primary: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 7, backgroundColor: C.text, borderRadius: 14, paddingVertical: 14 },
  primaryText: { color: C.bg, fontWeight: "900", fontSize: 14 },
  cancel: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 7, backgroundColor: C.panel2, borderRadius: 14, paddingVertical: 14, borderWidth: 1, borderColor: C.line },
  cancelText: { color: C.text, fontWeight: "900", fontSize: 14 },
});
