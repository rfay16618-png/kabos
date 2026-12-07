import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { ScreenContainer } from "@/components/screen-container";

type Project = { id: string; name: string; ratio: string; updatedAt: string; media: { id: string }[] };
const STORAGE_KEY = "ibdai-projects-v1";
const colors = { bg: "#050505", panel: "#111111", panel2: "#1C1C1E", text: "#FFFFFF", muted: "#8E8E93", accent: "#FFFFFF", coral: "#FFFFFF", line: "#2C2C2E" };

export default function ProjectsScreen() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const load = async () => { const raw = await AsyncStorage.getItem(STORAGE_KEY); setProjects(raw ? JSON.parse(raw) : []); };
  useFocusEffect(useCallback(() => { load(); }, []));
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  return <ScreenContainer style={styles.container}><ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />} contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>مكتبتك الإبداعية</Text><Text style={styles.title}>مشاريعك</Text><Text style={styles.subtitle}>كل أفكارك محفوظة هنا لتكمل من حيث توقفت.</Text>
    <View style={styles.stats}><Stat value={String(projects.length)} label="مشاريع" /><Stat value={String(projects.reduce((sum, p) => sum + (p.media?.length || 0), 0))} label="وسائط" /><Stat value="محلي" label="حفظ آمن" /></View>
    {projects.length === 0 ? <View style={styles.empty}><MaterialIcons name="folder-open" size={42} color={colors.accent} /><Text style={styles.emptyTitle}>لا توجد مشاريع بعد</Text><Text style={styles.emptyText}>ابدأ من الرئيسية لإنشاء أول مشروع وتخزينه تلقائيًا.</Text></View> : projects.map((project) => <Pressable key={project.id} onPress={() => router.push({ pathname: "/editor", params: { id: project.id } })} style={styles.card}><View style={styles.thumb}><MaterialIcons name="movie-edit" size={25} color={colors.coral} /></View><View style={styles.info}><Text style={styles.name}>{project.name}</Text><Text style={styles.meta}>{project.ratio} · {project.media?.length || 0} وسائط</Text><Text style={styles.date}>{new Date(project.updatedAt).toLocaleDateString("ar-EG")}</Text></View><MaterialIcons name="more-vert" size={22} color={colors.muted} /></Pressable>)}
  </ScrollView></ScreenContainer>;
}
function Stat({ value, label }: { value: string; label: string }) { return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }
const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: colors.bg }, content: { padding: 20, paddingTop: 14, paddingBottom: 45 }, eyebrow: { color: colors.coral, fontSize: 12, fontWeight: "800", textAlign: "right" }, title: { color: colors.text, fontSize: 29, fontWeight: "900", textAlign: "right", marginTop: 5 }, subtitle: { color: colors.muted, fontSize: 14, lineHeight: 22, textAlign: "right", marginTop: 6 }, stats: { flexDirection: "row-reverse", gap: 9, marginVertical: 22 }, stat: { flex: 1, backgroundColor: colors.panel, borderRadius: 16, padding: 13, borderWidth: 1, borderColor: colors.line, alignItems: "center" }, statValue: { color: colors.accent, fontSize: 20, fontWeight: "900" }, statLabel: { color: colors.muted, fontSize: 11, marginTop: 4 }, empty: { alignItems: "center", backgroundColor: colors.panel, borderRadius: 22, padding: 30, marginTop: 10, borderWidth: 1, borderColor: colors.line }, emptyTitle: { color: colors.text, fontSize: 17, fontWeight: "800", marginTop: 12 }, emptyText: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 7 }, card: { flexDirection: "row-reverse", alignItems: "center", backgroundColor: colors.panel, borderRadius: 18, padding: 12, marginBottom: 9, borderWidth: 1, borderColor: colors.line }, thumb: { width: 52, height: 52, borderRadius: 15, backgroundColor: colors.panel2, alignItems: "center", justifyContent: "center", marginLeft: 12 }, info: { flex: 1 }, name: { color: colors.text, fontSize: 14, fontWeight: "800", textAlign: "right" }, meta: { color: colors.coral, fontSize: 11, textAlign: "right", marginTop: 4 }, date: { color: colors.muted, fontSize: 10, textAlign: "right", marginTop: 3 } });
