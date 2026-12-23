import { Stack, useRouter } from "expo-router";
import { FlatList, Image, Pressable, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MarketThreadDto } from "@desiconnect/contracts";
import { EmptyState, ErrorState, Loading } from "@/components/ui";
import { relativeTime } from "@/lib/format";
import { marketPhotoUri } from "@/lib/market";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function Messages() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const res = useApi<MarketThreadDto[]>("/me/marketplace/threads");
  return (
    <>
      <Stack.Screen options={{ title: "Messages" }} />
      <FlatList
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + space.xxl, gap: space.sm }}
        data={res.data ?? []}
        keyExtractor={(t) => t.id}
        refreshControl={<RefreshControl refreshing={res.refreshing} onRefresh={res.reload} />}
        ListEmptyComponent={
          res.loading ? <Loading /> : res.error ? <ErrorState message={res.error} onRetry={res.reload} /> : <EmptyState title="No messages yet" body="When you message a seller, or a buyer messages you, the conversation shows up here." />
        }
        renderItem={({ item: t }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t.withName} about ${t.postTitle}${t.unread ? ", unread" : ""}`}
            onPress={() => router.push({ pathname: "/messages/[id]", params: { id: t.id } })}
            style={({ pressed }) => ({ flexDirection: "row", gap: space.md, alignItems: "center", padding: space.md, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 })}
          >
            {t.photoUrl ? <Image source={{ uri: marketPhotoUri(t.photoUrl) }} style={{ width: 52, height: 52, borderRadius: 10 }} /> : <View style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: c.peacockSoft }} />}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: c.text, fontWeight: t.unread ? "800" : "600" }} numberOfLines={1}>{t.withName} · {t.role === "seller" ? "buyer" : "seller"}</Text>
              <Text style={{ color: c.textMuted, fontSize: 13 }} numberOfLines={1}>{t.postTitle}</Text>
              <Text style={{ color: t.unread ? c.text : c.textMuted, fontSize: 13 }} numberOfLines={1}>{t.lastMessage}</Text>
            </View>
            <Text style={{ color: c.textMuted, fontSize: 12 }}>{relativeTime(t.lastAt)}</Text>
          </Pressable>
        )}
      />
    </>
  );
}
