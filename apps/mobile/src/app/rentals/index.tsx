import Ionicons from "@expo/vector-icons/Ionicons";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RENTAL_CATEGORIES, rentalCategoryName, type RentalItemDto, type RentalShopSummaryDto } from "@desiconnect/contracts";
import { Badge, Body, Chip, EmptyState, ErrorState, Loading } from "@/components/ui";
import { useLocation } from "@/lib/location";
import { rentalPhotoUri, usd } from "@/lib/market";
import { useRequireAuth } from "@/lib/require-auth";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function RentalsBrowse() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const requireAuth = useRequireAuth();
  const { market } = useLocation();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | undefined>();
  const res = useApi<{ shops: RentalShopSummaryDto[]; items: RentalItemDto[] }>("/rentals", { anonymous: true, query: { market: market.slug, q: search, category } }, [market.slug, search, category]);

  return (
    <>
      <Stack.Screen
        options={{
          title: "Party rentals",
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="My rentals" hitSlop={10} onPress={() => requireAuth(() => router.push("/rentals/requests"))}>
              <Ionicons name="receipt-outline" size={24} color={c.text} />
            </Pressable>
          ),
        }}
      />
      <FlatList
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + space.xxl, gap: space.md }}
        data={res.data?.shops ?? []}
        keyExtractor={(s) => s.providerId}
        refreshControl={<RefreshControl refreshing={res.refreshing} onRefresh={res.reload} />}
        ListHeaderComponent={
          <View style={{ gap: space.md, paddingBottom: space.sm }}>
            <Body muted>Chairs, tables, decor, stages, lighting and DJ setups from local businesses in {market.name}. Pick your dates, send a request, and the business confirms. You pay them directly.</Body>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, borderRadius: 14, paddingHorizontal: 12 }}>
              <Ionicons name="search" size={18} color={c.textMuted} />
              <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => setSearch(q.trim())} returnKeyType="search" placeholder="Search rentals" placeholderTextColor={c.textMuted} accessibilityLabel="Search rentals" style={{ flex: 1, color: c.text, fontSize: 16, minHeight: 44 }} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              <Chip label="All" selected={!category} onPress={() => setCategory(undefined)} />
              {RENTAL_CATEGORIES.map((r) => <Chip key={r.slug} label={r.name} selected={category === r.slug} onPress={() => setCategory(category === r.slug ? undefined : r.slug)} />)}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          res.loading ? <Loading /> : res.error ? <ErrorState message={res.error} onRetry={res.reload} /> : (
            <EmptyState title="No rental shops here yet" body="Businesses can start renting out their chairs, decor and DJ gear from the website: Provider dashboard → Rental shop." />
          )
        }
        renderItem={({ item: s }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${s.businessName}, ${s.itemCount} items`}
            onPress={() => router.push({ pathname: "/rentals/[providerId]", params: { providerId: s.providerId } })}
            style={({ pressed }) => ({ flexDirection: "row", gap: space.md, padding: space.md, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 })}
          >
            {s.photoUrl ? <Image source={{ uri: rentalPhotoUri(s.photoUrl) }} style={{ width: 84, height: 84, borderRadius: 12 }} /> : <View style={{ width: 84, height: 84, borderRadius: 12, backgroundColor: c.peacockSoft, alignItems: "center", justifyContent: "center" }}><Ionicons name="cube-outline" size={30} color={c.peacock} /></View>}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: c.text, fontWeight: "800", fontSize: 16 }} numberOfLines={1}>{s.businessName}</Text>
              <Text style={{ color: c.textMuted, fontSize: 13 }} numberOfLines={2}>{s.categories.map(rentalCategoryName).join(" · ")}</Text>
              <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                {s.fromPricePerDayCents != null ? <Badge label={`From ${usd(s.fromPricePerDayCents)}/day`} /> : null}
                {s.delivery ? <Badge label="Delivery" icon="car-outline" /> : null}
                {s.pickup ? <Badge label="Pickup" /> : null}
                {s.verified ? <Badge label="Verified" tone="success" icon="checkmark-circle" /> : null}
              </View>
            </View>
          </Pressable>
        )}
      />
    </>
  );
}
