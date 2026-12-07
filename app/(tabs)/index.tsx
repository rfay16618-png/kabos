import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { ScreenContainer } from "@/components/screen-container";

type MediaItem = { id: string; uri: string; type: "image" | "video"; name: string; duration?: number };
type Project = {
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
};

const STORAGE_KEY = "ibdai-projects-v1";
const palette = {
  bg: "#050505",
  panel: "#111111",
  panel2: "#1C1C1E",
  text: "#FFFFFF",
  muted: "#8E8E93",
  accent: "#FFFFFF",
  accent2: "#FFFFFF",
  line: "#2C2C2E",
};
const ratios = ["9:16", "16:9", "1:1", "4:5", "4:3"];
const filterOptions = ["أصلي", "سينمائي", "حيوي", "أبيض وأسود", "دافئ", "بارد", "فيلم قديم", "نيون"];
const transitionOptions = ["بدون انتقال", "تلاشي", "انزلاق", "تكبير", "دفع", "وميض", "تشويش"];
const tools = [
  { icon: "content-cut", label: "قص وتقسيم" },
  { icon: "speed", label: "السرعة" },
  { icon: "tune", label: "تعديلات" },
  { icon: "auto-awesome", label: "فلاتر" },
  { icon: "text-fields", label: "نص" },
  { icon: "music-note", label: "موسيقى" },
  { icon: "emoji-emotions", label: "ملصقات" },
  { icon: "compare", label: "انتقال" },
];

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function HomeScreen() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [active, setActive] = useState<Project | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [projectName, setProjectName] = useState("مشروعي الجديد");
  const [ratio, setRatio] = useState("9:16");
  const [darkMode, setDarkMode] = useState(true);
  const [saved, setSaved] = useState(false);
  const [editTool, setEditTool] = useState<"text" | "filters" | "transitions" | null>(null);
  const [draftText, setDraftText] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) setProjects(JSON.parse(raw));
    });
  }, []);

  const persist = async (next: Project[]) => {
    setProjects(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSaved(true);
    setTimeout(() => setSaved(false), 1400);
  };

  const createProject = () => {
    const project: Project = {
      id: uid(),
      name: projectName.trim() || "مشروع بدون اسم",
      ratio,
      updatedAt: new Date().toISOString(),
      media: [],
      text: "",
      music: "بدون موسيقى",
      filter: "أصلي",
      speed: 1,
      transition: "بدون انتقال",
    };
    setActive(project);
    setShowNew(false);
    persist([project, ...projects]);
    router.push({ pathname: "/editor", params: { id: project.id } });
  };

  const chooseMedia = async () => {
    if (!active) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsMultipleSelection: true,
      selectionLimit: 20,
      quality: 1,
    });
    if (result.canceled) return;
    const added = result.assets.map((asset) => ({
      id: uid(),
      uri: asset.uri,
      type: asset.type === "video" ? ("video" as const) : ("image" as const),
      name: asset.fileName || (asset.type === "video" ? "فيديو" : "صورة"),
      duration: asset.duration ? asset.duration / 1000 : undefined,
    }));
    const next = { ...active, media: [...active.media, ...added], updatedAt: new Date().toISOString() };
    setActive(next);
    persist(projects.map((p) => (p.id === next.id ? next : p)));
  };

  const updateActive = (patch: Partial<Project>) => {
    if (!active) return;
    const next = { ...active, ...patch, updatedAt: new Date().toISOString() };
    setActive(next);
    persist(projects.map((p) => (p.id === next.id ? next : p)));
  };

  const emptyState = useMemo(() => projects.length === 0, [projects.length]);

  if (active) {
    return (
      <ScreenContainer style={styles.container}>
        <ScrollView contentContainerStyle={styles.editorScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.editorTop}>
            <Pressable onPress={() => setActive(null)} style={styles.iconButton}>
              <MaterialIcons name="arrow-forward" size={24} color={palette.text} />
            </Pressable>
            <View style={styles.editorTitleWrap}>
              <Text style={styles.eyebrow}>محرر إبداعي</Text>
              <Text style={styles.editorTitle}>{active.name}</Text>
            </View>
            <Pressable onPress={() => Share.share({ message: `مشروعي في إبداعي ستوديو: ${active.name}` })} style={styles.iconButton}>
              <MaterialIcons name="ios-share" size={22} color={palette.text} />
            </Pressable>
          </View>

          <View style={[styles.preview, { aspectRatio: active.ratio === "16:9" ? 16 / 9 : active.ratio === "1:1" ? 1 : active.ratio === "4:5" ? 4 / 5 : 9 / 16 }]}>
            <View style={styles.previewGlow} />
            {active.filter !== "أصلي" && <View pointerEvents="none" style={[styles.filterOverlay, active.filter === "أبيض وأسود" && styles.filterMono, active.filter === "دافئ" && styles.filterWarm, active.filter === "بارد" && styles.filterCool, active.filter === "نيون" && styles.filterNeon]} />}
            {active.media.length ? (
              <View style={styles.previewArtwork}>
                <MaterialIcons name={active.media[0].type === "video" ? "movie" : "image"} size={48} color={palette.text} />
                <Text style={styles.previewText}>{active.media.length} عنصر في الخط الزمني</Text>
                {!!active.text && <Text style={styles.previewCaption}>{active.text}</Text>}
              </View>
            ) : (
              <View style={styles.previewArtwork}>
                <MaterialIcons name="add-photo-alternate" size={48} color={palette.accent2} />
                <Text style={styles.previewText}>أضف صورك وفيديوهاتك وابدأ الإبداع</Text>
                {!!active.text && <Text style={styles.previewCaption}>{active.text}</Text>}
              </View>
            )}
            <View style={styles.playButton}><MaterialIcons name="play-arrow" size={28} color="#050505" /></View>
          </View>

          <View style={styles.timelineHeader}>
            <Text style={styles.sectionTitle}>الخط الزمني</Text>
            <Text style={styles.muted}>{active.media.length} مقطع</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.timeline}>
            {active.media.length ? active.media.map((item, index) => (
              <View key={item.id} style={[styles.clip, index === 0 && styles.clipActive]}>
                <MaterialIcons name={item.type === "video" ? "videocam" : "photo"} size={22} color={index === 0 ? palette.accent : palette.muted} />
                <Text style={styles.clipLabel}>{index + 1}</Text>
              </View>
            )) : <Text style={styles.muted}>أضف وسائط لتظهر هنا</Text>}
            <Pressable onPress={chooseMedia} style={styles.addClip}><MaterialIcons name="add" size={26} color={palette.accent} /></Pressable>
          </ScrollView>

          <View style={styles.toolGrid}>
            {tools.map((tool) => (
              <Pressable key={tool.label} onPress={() => {
                if (tool.label === "نص") { setDraftText(active.text); setEditTool("text"); return; }
                if (tool.label === "فلاتر") { setEditTool("filters"); return; }
                if (tool.label === "السرعة") { updateActive({ speed: active.speed === 1 ? 1.5 : active.speed === 1.5 ? 2 : 1 }); return; }
                if (tool.label === "موسيقى") { updateActive({ music: active.music === "بدون موسيقى" ? "إيقاع سينمائي" : "بدون موسيقى" }); return; }
                if (tool.label === "انتقال") { setEditTool("transitions"); return; }
                Alert.alert(tool.label, "تم تجهيز هذه الأداة داخل المحرر، وستتوسع مع محرك المعالجة الأصلي.");
              }} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.7 }]}>
                <MaterialIcons name={tool.icon as keyof typeof MaterialIcons.glyphMap} size={23} color={palette.accent2} />
                <Text style={styles.toolLabel}>{tool.label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.controlCard}>
            <View style={styles.rowBetween}><Text style={styles.sectionTitle}>نسبة العرض</Text><Text style={styles.accentText}>{active.ratio}</Text></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ratioRow}>
              {ratios.map((item) => <Pressable key={item} onPress={() => updateActive({ ratio: item })} style={[styles.ratioPill, active.ratio === item && styles.ratioSelected]}><Text style={[styles.ratioText, active.ratio === item && { color: "#050505" }]}>{item}</Text></Pressable>)}
            </ScrollView>
            <View style={styles.rowBetween}><Text style={styles.sectionTitle}>إعدادات المقطع</Text><Text style={styles.muted}>{active.filter} · سرعة {active.speed}x</Text></View>
            <View style={styles.rowBetween}><Text style={styles.sectionTitle}>الانتقال</Text><Text style={styles.muted}>{active.transition}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.sectionTitle}>موسيقى المشروع</Text><Text style={styles.muted}>{active.music}</Text></View>
            <Pressable onPress={() => updateActive({ music: active.music === "بدون موسيقى" ? "إيقاع سينمائي" : "بدون موسيقى" })} style={styles.musicButton}><MaterialIcons name="music-note" size={20} color={palette.accent} /><Text style={styles.musicText}>اختيار موسيقى مرخصة</Text><MaterialIcons name="chevron-left" size={20} color={palette.muted} /></Pressable>
          </View>

          <Pressable onPress={chooseMedia} style={styles.primaryButton}><MaterialIcons name="add-to-photos" size={21} color="#050505" /><Text style={styles.primaryText}>إضافة صور وفيديوهات</Text></Pressable>
          <Pressable onPress={() => Alert.alert("التصدير", "تم تجهيز مشروعك للتصدير. ستضاف خيارات 720p و1080p و4K في مرحلة المعالجة الأصلية.")} style={styles.exportButton}><MaterialIcons name="file-download" size={21} color={palette.accent} /><Text style={styles.exportText}>تصدير ومشاركة</Text></Pressable>
        </ScrollView>
        {saved && <View style={styles.savedToast}><MaterialIcons name="check-circle" size={18} color="#9FE3B1" /><Text style={styles.savedText}>تم حفظ المشروع تلقائيًا</Text></View>}
        <Modal visible={editTool === "text"} transparent animationType="slide" onRequestClose={() => setEditTool(null)}>
          <View style={styles.modalBackdrop}><View style={styles.modal}>
            <View style={styles.rowBetween}><Text style={styles.modalTitle}>إضافة نص</Text><Pressable onPress={() => setEditTool(null)}><MaterialIcons name="close" size={24} color={palette.muted} /></Pressable></View>
            <Text style={styles.fieldLabel}>النص الظاهر على الفيديو</Text>
            <TextInput value={draftText} onChangeText={setDraftText} placeholder="اكتب عنوانًا أو اقتباسًا" placeholderTextColor={palette.muted} style={styles.input} textAlign="right" multiline />
            <Pressable onPress={() => { updateActive({ text: draftText }); setEditTool(null); }} style={styles.primaryButton}><Text style={styles.primaryText}>حفظ النص</Text></Pressable>
          </View></View>
        </Modal>
        <Modal visible={editTool === "filters" || editTool === "transitions"} transparent animationType="slide" onRequestClose={() => setEditTool(null)}>
          <View style={styles.modalBackdrop}><View style={styles.modal}>
            <View style={styles.rowBetween}><Text style={styles.modalTitle}>{editTool === "filters" ? "الفلاتر المتقدمة" : "الانتقالات"}</Text><Pressable onPress={() => setEditTool(null)}><MaterialIcons name="close" size={24} color={palette.muted} /></Pressable></View>
            <Text style={styles.modalHint}>{editTool === "filters" ? "اختر طابعًا بصريًا، وستظهر المعاينة مباشرة على لوحة العرض." : "اختر حركة الانتقال بين المقاطع في الخط الزمني."}</Text>
            <View style={styles.optionGrid}>{(editTool === "filters" ? filterOptions : transitionOptions).map((option) => { const selected = editTool === "filters" ? active.filter === option : active.transition === option; return <Pressable key={option} onPress={() => { if (editTool === "filters") updateActive({ filter: option }); else updateActive({ transition: option }); setEditTool(null); }} style={[styles.optionButton, selected && styles.optionSelected]}><MaterialIcons name={editTool === "filters" ? "auto-awesome" : "compare-arrows"} size={19} color={selected ? "#050505" : palette.accent2} /><Text style={[styles.optionText, selected && { color: "#050505" }]}>{option}</Text></Pressable>; })}</View>
          </View></View>
        </Modal>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.homeScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View><Text style={styles.eyebrow}>مساحتك الإبداعية</Text><Text style={styles.brand}>إبداعي <Text style={styles.brandAccent}>ستوديو</Text></Text></View>
          <View style={styles.headerActions}><Pressable onPress={() => setDarkMode(!darkMode)} style={styles.iconButton}><MaterialIcons name={darkMode ? "dark-mode" : "light-mode"} size={22} color={palette.text} /></Pressable><View style={styles.avatar}><Text style={styles.avatarText}>أ</Text></View></View>
        </View>
        <View style={styles.hero}><View style={styles.heroAccent} /><Text style={styles.heroKicker}>اصنعها بطريقتك</Text><Text style={styles.heroTitle}>خلّ فكرتك تظهر</Text><Text style={styles.heroBody}>حرّر لحظاتك، أضف لمستك، وشارك قصة تستحق أن تُرى.</Text><Pressable onPress={() => setShowNew(true)} style={styles.heroButton}><MaterialIcons name="add" size={21} color="#050505" /><Text style={styles.heroButtonText}>مشروع جديد</Text></Pressable></View>
        <View style={styles.quickRow}><QuickAction icon="video-library" label="فيديو" onPress={() => setShowNew(true)} /><QuickAction icon="photo-library" label="صور" onPress={() => setShowNew(true)} /><QuickAction icon="auto-awesome" label="قوالب" onPress={() => Alert.alert("القوالب", "ستجد هنا قوالب الريلز والإعلانات والمناسبات في الإصدار التالي.")} /><QuickAction icon="psychology" label="ذكاء اصطناعي" onPress={() => Alert.alert("أدوات الذكاء الاصطناعي", "ستتم إضافة تحويل النص إلى فيديو، إزالة الخلفية، والترجمة التلقائية تدريجيًا.")} /></View>
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>مشاريعك الأخيرة</Text><Text style={styles.muted}>{projects.length} مشروع</Text></View>
        {emptyState ? <View style={styles.emptyCard}><MaterialIcons name="movie-edit" size={38} color={palette.accent} /><Text style={styles.emptyTitle}>مساحتك جاهزة</Text><Text style={styles.emptyBody}>أنشئ أول مشروع وابدأ بتحويل صورك إلى قصة.</Text><Pressable onPress={() => setShowNew(true)} style={styles.outlineButton}><Text style={styles.outlineText}>أنشئ أول مشروع</Text></Pressable></View> : projects.slice(0, 4).map((project) => <Pressable key={project.id} onPress={() => router.push({ pathname: "/editor", params: { id: project.id } })} style={styles.projectCard}><View style={styles.projectThumb}><MaterialIcons name="movie" size={24} color={palette.accent2} /></View><View style={styles.projectInfo}><Text style={styles.projectName}>{project.name}</Text><Text style={styles.muted}>{project.ratio} · {project.media.length} وسائط</Text></View><MaterialIcons name="chevron-left" size={23} color={palette.muted} /></Pressable>)}
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>أدوات سريعة</Text></View><View style={styles.featureRow}><Feature icon="translate" title="ترجمة تلقائية" text="أضف ترجمة منسقة لفيديوهاتك" /><Feature icon="record-voice-over" title="تعليق صوتي" text="سجّل صوتك فوق القصة" /></View>
      </ScrollView>
      <Modal visible={showNew} transparent animationType="slide" onRequestClose={() => setShowNew(false)}><View style={styles.modalBackdrop}><View style={styles.modal}><View style={styles.rowBetween}><Text style={styles.modalTitle}>مشروع جديد</Text><Pressable onPress={() => setShowNew(false)}><MaterialIcons name="close" size={24} color={palette.muted} /></Pressable></View><Text style={styles.fieldLabel}>اسم المشروع</Text><TextInput value={projectName} onChangeText={setProjectName} placeholder="مثال: رحلة الصيف" placeholderTextColor={palette.muted} style={styles.input} textAlign="right" /><Text style={styles.fieldLabel}>مقاس المشروع</Text><View style={styles.ratioRow}>{ratios.map((item) => <Pressable key={item} onPress={() => setRatio(item)} style={[styles.ratioPill, ratio === item && styles.ratioSelected]}><Text style={[styles.ratioText, ratio === item && { color: "#050505" }]}>{item}</Text></Pressable>)}</View><Pressable onPress={createProject} style={styles.primaryButton}><Text style={styles.primaryText}>إنشاء وفتح المحرر</Text></Pressable></View></View></Modal>
    </ScreenContainer>
  );
}

function QuickAction({ icon, label, onPress }: { icon: keyof typeof MaterialIcons.glyphMap; label: string; onPress: () => void }) { return <Pressable onPress={onPress} style={styles.quickAction}><View style={styles.quickIcon}><MaterialIcons name={icon} size={23} color={palette.accent} /></View><Text style={styles.quickLabel}>{label}</Text></Pressable>; }
function Feature({ icon, title, text }: { icon: keyof typeof MaterialIcons.glyphMap; title: string; text: string }) { return <View style={styles.feature}><MaterialIcons name={icon} size={22} color={palette.accent2} /><Text style={styles.featureTitle}>{title}</Text><Text style={styles.featureText}>{text}</Text></View>; }

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg },
  homeScroll: { padding: 20, paddingTop: 12, paddingBottom: 40 },
  editorScroll: { padding: 18, paddingBottom: 40 },
  header: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  headerActions: { flexDirection: "row-reverse", alignItems: "center", gap: 9 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: palette.accent, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#050505", fontSize: 16, fontWeight: "800" },
  eyebrow: { color: palette.muted, fontSize: 12, fontWeight: "700", textAlign: "right", letterSpacing: 0.4 },
  brand: { color: palette.text, fontSize: 28, fontWeight: "900", textAlign: "right", marginTop: 3 },
  brandAccent: { color: palette.accent2 },
  iconButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: palette.panel, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: palette.line },
  hero: { backgroundColor: palette.panel2, borderRadius: 28, padding: 22, overflow: "hidden", marginBottom: 18 },
  heroAccent: { position: "absolute", width: 170, height: 170, borderRadius: 90, backgroundColor: "#5634A0", opacity: 0.35, left: -45, top: -45 },
  heroKicker: { color: palette.accent2, fontSize: 13, fontWeight: "800", textAlign: "right" },
  heroTitle: { color: palette.text, fontSize: 30, fontWeight: "900", textAlign: "right", marginTop: 7 },
  heroBody: { color: palette.muted, fontSize: 14, lineHeight: 22, textAlign: "right", marginTop: 8, maxWidth: 280, alignSelf: "flex-end" },
  heroButton: { alignSelf: "flex-end", flexDirection: "row-reverse", alignItems: "center", backgroundColor: palette.accent, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, marginTop: 18, gap: 6 },
  heroButtonText: { color: "#050505", fontWeight: "800", fontSize: 14 },
  quickRow: { flexDirection: "row-reverse", justifyContent: "space-between", marginBottom: 28 },
  quickAction: { alignItems: "center", width: "23%" },
  quickIcon: { width: 52, height: 52, borderRadius: 18, backgroundColor: palette.panel, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: palette.line },
  quickLabel: { color: palette.muted, fontSize: 11, marginTop: 7, textAlign: "center" },
  sectionHeader: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sectionTitle: { color: palette.text, fontSize: 16, fontWeight: "800", textAlign: "right" },
  muted: { color: palette.muted, fontSize: 12, textAlign: "right" },
  emptyCard: { alignItems: "center", backgroundColor: palette.panel, borderRadius: 22, padding: 25, borderWidth: 1, borderColor: palette.line, marginBottom: 25 },
  emptyTitle: { color: palette.text, fontWeight: "800", fontSize: 17, marginTop: 10 },
  emptyBody: { color: palette.muted, fontSize: 13, marginTop: 6, textAlign: "center" },
  outlineButton: { borderWidth: 1, borderColor: palette.accent, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10, marginTop: 16 },
  outlineText: { color: palette.accent, fontWeight: "800" },
  projectCard: { flexDirection: "row-reverse", alignItems: "center", backgroundColor: palette.panel, padding: 12, borderRadius: 18, marginBottom: 9, borderWidth: 1, borderColor: palette.line },
  projectThumb: { width: 48, height: 48, borderRadius: 14, backgroundColor: palette.panel2, alignItems: "center", justifyContent: "center", marginLeft: 12 },
  projectInfo: { flex: 1 },
  projectName: { color: palette.text, fontSize: 14, fontWeight: "800", textAlign: "right", marginBottom: 4 },
  featureRow: { flexDirection: "row-reverse", gap: 10 },
  feature: { flex: 1, backgroundColor: palette.panel, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: palette.line },
  featureTitle: { color: palette.text, fontSize: 13, fontWeight: "800", textAlign: "right", marginTop: 10 },
  featureText: { color: palette.muted, fontSize: 11, lineHeight: 17, textAlign: "right", marginTop: 4 },
  editorTop: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  editorTitleWrap: { flex: 1, alignItems: "center" },
  editorTitle: { color: palette.text, fontSize: 16, fontWeight: "800", marginTop: 3 },
  preview: { backgroundColor: "#25203D", borderRadius: 22, overflow: "hidden", alignItems: "center", justifyContent: "center", marginBottom: 18, maxHeight: 420 },
  previewGlow: { position: "absolute", width: 280, height: 280, borderRadius: 140, backgroundColor: palette.accent, opacity: 0.2, top: -80 },
  filterOverlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "#9A6BFF", opacity: 0.12 },
  filterMono: { backgroundColor: "#D9D9D9", opacity: 0.3 },
  filterWarm: { backgroundColor: "#F3A15B", opacity: 0.22 },
  filterCool: { backgroundColor: "#4F9BC4", opacity: 0.2 },
  filterNeon: { backgroundColor: "#EA54D9", opacity: 0.18 },
  previewArtwork: { alignItems: "center", gap: 12 },
  previewText: { color: palette.text, fontSize: 13, fontWeight: "700" },
  previewCaption: { color: "#050505", fontSize: 20, fontWeight: "900", textAlign: "center", paddingHorizontal: 18 },
  playButton: { position: "absolute", bottom: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: palette.accent, alignItems: "center", justifyContent: "center" },
  timelineHeader: { flexDirection: "row-reverse", justifyContent: "space-between", marginBottom: 10 },
  timeline: { flexDirection: "row-reverse", alignItems: "center", gap: 8, paddingBottom: 12 },
  clip: { width: 70, height: 48, borderRadius: 12, backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.line, alignItems: "center", justifyContent: "center" },
  clipActive: { borderColor: palette.accent, backgroundColor: palette.panel2 },
  clipLabel: { color: palette.muted, fontSize: 10, marginTop: 2 },
  addClip: { width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: palette.accent, borderStyle: "dashed", alignItems: "center", justifyContent: "center" },
  toolGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  tool: { width: "23%", minHeight: 70, backgroundColor: palette.panel, borderRadius: 14, padding: 9, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: palette.line },
  toolLabel: { color: palette.muted, fontSize: 10, marginTop: 6, textAlign: "center" },
  controlCard: { backgroundColor: palette.panel, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: palette.line, gap: 12, marginBottom: 14 },
  rowBetween: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  accentText: { color: palette.accent2, fontWeight: "800" },
  ratioRow: { flexDirection: "row-reverse", gap: 8, flexWrap: "wrap" },
  ratioPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: palette.panel2, borderWidth: 1, borderColor: palette.line },
  ratioSelected: { backgroundColor: palette.accent, borderColor: palette.accent },
  ratioText: { color: palette.muted, fontSize: 12, fontWeight: "700" },
  musicButton: { flexDirection: "row-reverse", alignItems: "center", gap: 8, backgroundColor: palette.panel2, borderRadius: 12, padding: 11 },
  musicText: { color: palette.text, flex: 1, textAlign: "right", fontSize: 13 },
  primaryButton: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 7, backgroundColor: palette.accent, borderRadius: 14, paddingVertical: 14, marginTop: 4 },
  primaryText: { color: "#050505", fontSize: 14, fontWeight: "900" },
  exportButton: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 7, backgroundColor: palette.panel, borderRadius: 14, paddingVertical: 13, marginTop: 9, borderWidth: 1, borderColor: palette.line },
  exportText: { color: palette.accent, fontSize: 14, fontWeight: "900" },
  savedToast: { position: "absolute", bottom: 20, alignSelf: "center", flexDirection: "row-reverse", gap: 7, alignItems: "center", backgroundColor: "#24362A", borderRadius: 14, paddingHorizontal: 16, paddingVertical: 11 },
  savedText: { color: "#D9F4DF", fontSize: 12, fontWeight: "700" },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.65)" },
  modal: { backgroundColor: palette.panel, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: 34 },
  modalTitle: { color: palette.text, fontSize: 20, fontWeight: "900" },
  modalHint: { color: palette.muted, fontSize: 12, lineHeight: 19, textAlign: "right", marginTop: 9 },
  optionGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 9, marginTop: 18 },
  optionButton: { width: "31%", minHeight: 58, alignItems: "center", justifyContent: "center", gap: 5, backgroundColor: palette.panel2, borderRadius: 13, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 5 },
  optionSelected: { backgroundColor: palette.accent, borderColor: palette.accent },
  optionText: { color: palette.muted, fontSize: 11, fontWeight: "800", textAlign: "center" },
  fieldLabel: { color: palette.muted, fontSize: 12, fontWeight: "700", textAlign: "right", marginTop: 20, marginBottom: 8 },
  input: { backgroundColor: palette.panel2, borderRadius: 12, borderWidth: 1, borderColor: palette.line, color: palette.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
});
