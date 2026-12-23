import { Stack, useRouter } from "expo-router";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MarketPostDto } from "@desiconnect/contracts";
import { Button, EmptyState, ErrorState, ListRow, Loading } from "@/components/ui";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import { PostTile } from "@/components/market-tile";

export default function MyMarketItems() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const res = useApi<(MarketPostDto & { threadCount: number })[]>("/me/marketplace/posts");
  return (
    <>
      <Stack.Screen options={{ title: "My items" }} />
      <FlatList
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + space.xxl, gap: space.md }}
        columnWrapperStyle={{ gap: space.md }}
        numColumns={2}
        data={res.data ?? []}
        keyExtractor={(p) => p.id}
        refreshControl={<RefreshControl refreshing={res.refreshing} onRefresh={res.reload} />}
        ListHeaderComponent={
          <View style={{ gap: space.md, paddingBottom: space.sm }}>
            <ListRow title="Messages" subtitle="Conversations with buyers and sellers" icon="chatbubbles-outline" onPress={() => router.push("/messages")} />
            <Button title="Post an item" icon="add" onPress={() => router.push("/marketplace/new")} />
          </View>
        }
        ListEmptyComponent={
          res.loading ? <Loading /> : res.error ? <ErrorState message={res.error} onRetry={res.reload} /> : <EmptyState title="You haven't posted anything yet" body="Items you sell or give away show up here." />
        }
        renderItem={({ item }) => <PostTile post={item} onPress={() => router.push({ pathname: "/marketplace/[id]", params: { id: item.id } })} />}
      />
    </>
  );
}
