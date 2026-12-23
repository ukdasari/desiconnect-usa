import Ionicons from "@expo/vector-icons/Ionicons";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MARKET_CATEGORIES, type MarketPostDto } from "@desiconnect/contracts";
import { categoryPhoto } from "@/components/listing-card";
import { PostTile } from "@/components/market-tile";
import { Body, Button, Chip, EmptyState, ErrorState, Loading } from "@/components/ui";
import { useLocation } from "@/lib/location";
import { useRequireAuth } from "@/lib/require-auth";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

type Browse = { posts: MarketPostDto[]; total: number; page: number; pageSize: number };

export default function MarketplaceBrowse() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const requireAuth = useRequireAuth();
  const { market } = useLocation();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | undefined>();
  const [free, setFree] = useState(false);
  const res = useApi<Browse>("/marketplace", { anonymous: false, query: { market: market.slug, q: search, category, free: free ? "1" : undefined } }, [market.slug, search, category, free]);
  const posts = res.data?.posts ?? [];
  const post = () => requireAuth(() => router.push("/marketplace/new"), "Sign in to post an item");

  const header = (
    <View style={{ gap: space.md, paddingBottom: space.md }}>
      <View style={[styles.hero, { backgroundColor: c.peacockSoft }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }}>Pass it on to a Desi family nearby</Text>
          <Body muted size={14}>Furniture, kids' things, lehengas, cars and more in {market.name}. Message sellers privately; your phone and email stay hidden.</Body>
        </View>
        {categoryPhoto("marketplace") ? <Image source={categoryPhoto("marketplace")!} style={{ width: 72, height: 72 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
      </View>
      <View style={[styles.search, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search" size={18} color={c.textMuted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => setSearch(q.trim())}
          returnKeyType="search"
          placeholder="Search items"
          placeholderTextColor={c.textMuted}
          accessibilityLabel="Search items"
          style={{ flex: 1, color: c.text, fontSize: 16, minHeight: 44 }}
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        <Chip label="All" selected={!category && !free} onPress={() => { setCategory(undefined); setFree(false); }} />
        <Chip label="🎁 Free" selected={free} onPress={() => setFree(!free)} />
        {MARKET_CATEGORIES.map((m) => (
          <Chip key={m.slug} label={`${m.icon} ${m.name}`} selected={category === m.slug} onPress={() => setCategory(category === m.slug ? undefined : m.slug)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: "Buy, sell & free",
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="My items and messages" hitSlop={10} onPress={() => requireAuth(() => router.push("/marketplace/mine"))}>
              <Ionicons name="person-circle-outline" size={26} color={c.text} />
            </Pressable>
          ),
        }}
      />
      <FlatList
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + 96, gap: space.md }}
        columnWrapperStyle={{ gap: space.md }}
        numColumns={2}
        data={posts}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={res.refreshing} onRefresh={res.reload} />}
        ListEmptyComponent={
          res.loading ? <Loading /> : res.error ? <ErrorState message={res.error} onRetry={res.reload} /> : (
            <EmptyState
              title={search || category || free ? "Nothing matches yet" : `Be the first to post in ${market.name}`}
              body="Moving, decluttering or outgrown baby gear? Post it in a minute: sell it, or give it to a family who needs it."
              action={<Button title="Post an item" icon="add" onPress={post} />}
            />
          )
        }
        renderItem={({ item }) => <PostTile post={item} onPress={() => router.push({ pathname: "/marketplace/[id]", params: { id: item.id } })} />}
      />
      <View style={[styles.fab, { bottom: insets.bottom + space.lg }]}>
        <Button title="Post an item" icon="add" onPress={post} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", gap: space.md, borderRadius: 20, padding: space.lg },
  search: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12 },
  fab: { position: "absolute", left: space.lg, right: space.lg },
});
