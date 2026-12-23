import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WEDDING_CATEGORIES, WEDDING_EVENT_TYPES, type ListingSummaryDto } from "@desiconnect/contracts";
import { ListingCard } from "@/components/listing-card";
import { Body, Chip, EmptyState, ErrorState, Loading } from "@/components/ui";
import { locationQuery, useLocation } from "@/lib/location";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

const ALL = "event-services,catering,sweets-bakery";

export default function WeddingVendors() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { location } = useLocation();
  const w = WEDDING_CATEGORIES.find((x) => x.key === key);
  const [tag, setTag] = useState<string | undefined>();
  const res = useApi<ListingSummaryDto[]>(
    "/search",
    { query: { kind: "SERVICE", category: w?.category ?? ALL, tag, ...locationQuery(location), radiusMiles: 60, pageSize: 40 } },
    [key, tag, location.label],
  );
  const toggle = (t: string) => setTag(tag === t ? undefined : t);

  const header = (
    <View style={{ gap: space.md, paddingBottom: space.sm }}>
      {w ? <Body muted>{w.hint}</Body> : null}
      {w ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {w.services.map((s) => <Chip key={s} label={s} selected={tag === s} onPress={() => toggle(s)} />)}
        </ScrollView>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {WEDDING_EVENT_TYPES.map((s) => <Chip key={s} label={s} icon="calendar-outline" selected={tag === s} onPress={() => toggle(s)} />)}
      </ScrollView>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: w?.name ?? "All wedding services" }} />
      <FlatList
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + space.xxl, gap: space.md }}
        data={res.data ?? []}
        keyExtractor={(l) => l.id}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={res.refreshing} onRefresh={res.reload} />}
        ListEmptyComponent={
          res.loading ? <Loading /> : res.error ? <ErrorState message={res.error} onRetry={res.reload} /> : (
            <EmptyState title={tag ? `No vendors tagged “${tag}” yet` : "No vendors listed here yet"} body={tag ? "Clear the filter to see everyone nearby." : "We're adding wedding vendors every week. Try All wedding services, or a nearby city."} />
          )
        }
        renderItem={({ item }) => <ListingCard item={item} />}
      />
    </>
  );
}
