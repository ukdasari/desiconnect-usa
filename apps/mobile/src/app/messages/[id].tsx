import Ionicons from "@expo/vector-icons/Ionicons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MarketMessageDto, MarketThreadDto } from "@desiconnect/contracts";
import { ErrorState, Loading, Notice } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { relativeTime } from "@/lib/format";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

type Thread = MarketThreadDto & { messages: MarketMessageDto[] };

export default function Conversation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const res = useApi<Thread>(`/me/marketplace/threads/${id}`, {}, [id]);
  const [text, setText] = useState("");
  const [sent, setSent] = useState<MarketMessageDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const list = useRef<FlatList<MarketMessageDto>>(null);

  if (res.loading && !res.data) return <Loading />;
  if (res.error || !res.data) return <ErrorState message={res.error ?? "Conversation not found."} onRetry={res.reload} />;
  const t = res.data;
  const messages = [...t.messages, ...sent.filter((m) => !t.messages.some((x) => x.id === m.id))];

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api<MarketMessageDto>(`/me/marketplace/threads/${t.id}/messages`, { method: "POST", body: { body } });
      setSent((s) => [...s, r.data]);
      setText("");
      requestAnimationFrame(() => list.current?.scrollToEnd({ animated: true }));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: t.withName }} />
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/marketplace/[id]", params: { id: t.postId } })} style={{ padding: space.md, borderBottomWidth: 1, borderColor: c.border, flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Ionicons name="pricetag-outline" size={16} color={c.textMuted} />
        <Text style={{ color: c.text, flex: 1, fontWeight: "600" }} numberOfLines={1}>{t.postTitle}{t.postStatus === "SOLD" ? " · Sold" : ""}</Text>
        <Ionicons name="chevron-forward" size={16} color={c.textMuted} />
      </Pressable>
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: space.lg, gap: space.sm }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        renderItem={({ item: m }) => (
          <View style={{ alignSelf: m.mine ? "flex-end" : "flex-start", maxWidth: "80%", gap: 2 }}>
            <View style={{ backgroundColor: m.mine ? c.peacock : c.surface, borderColor: c.border, borderWidth: m.mine ? 0 : 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
              <Text style={{ color: m.mine ? "#fff" : c.text, fontSize: 15 }}>{m.body}</Text>
            </View>
            <Text style={{ color: c.textMuted, fontSize: 11, textAlign: m.mine ? "right" : "left" }}>{relativeTime(m.createdAt)}</Text>
          </View>
        )}
      />
      {error ? <View style={{ paddingHorizontal: space.lg }}><Notice tone="danger">{errorMessage(error)}</Notice></View> : null}
      <View style={{ flexDirection: "row", gap: space.sm, alignItems: "flex-end", padding: space.md, paddingBottom: insets.bottom + space.sm, borderTopWidth: 1, borderColor: c.border, backgroundColor: c.background }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write a message"
          placeholderTextColor={c.textMuted}
          accessibilityLabel="Message"
          multiline
          maxLength={1000}
          style={{ flex: 1, color: c.text, fontSize: 16, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: c.border, borderRadius: 22, paddingHorizontal: 14, paddingTop: 11, backgroundColor: c.surface }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={busy || !text.trim()} onPress={send} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.primary, alignItems: "center", justifyContent: "center", opacity: busy || !text.trim() ? 0.5 : 1 }}>
          <Ionicons name="send" size={18} color={c.onPrimary} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
