import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { CategoryDto, ListingSummaryDto } from "@desiconnect/contracts";
import { CategoryIcon, categoryPhoto, ListingCard } from "@/components/listing-card";
import { Body, Button, EmptyState, H2 } from "@/components/ui";
import { locationQuery, useLocation } from "@/lib/location";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function HomeScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { location } = useLocation();
  const [q, setQ] = useState("");
  const near = { ...locationQuery(location), radiusMiles: 40 };
  const categories = useApi<CategoryDto[]>("/categories", { anonymous: true });
  const events = useApi<ListingSummaryDto[]>("/events", { query: { ...near, pageSize: 3 } }, [location.label]);
  const jobs = useApi<ListingSummaryDto[]>("/jobs", { query: { ...near, pageSize: 3, sort: "newest" } }, [location.label]);
  const food = useApi<ListingSummaryDto[]>("/search", { query: { ...near, category: "food", pageSize: 3, sort: "distance" } }, [location.label]);
  const services = useApi<ListingSummaryDto[]>("/search", { query: { ...near, kind: "SERVICE", pageSize: 3 } }, [location.label]);

  const refreshing = categories.refreshing || events.refreshing || jobs.refreshing || food.refreshing || services.refreshing;
  const search = () => router.push({ pathname: "/explore", params: { q } });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl, gap: space.xl }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { categories.reload(); events.reload(); jobs.reload(); food.reload(); services.reload(); }} />}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.hero, { backgroundColor: c.peacock, paddingTop: insets.top + space.lg }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Location: ${location.label}. Change location`} onPress={() => router.push("/location")} style={styles.locationChip}>
          <Ionicons name="location" size={16} color={c.primary} />
          <Text style={{ color: "#fff", fontWeight: "600" }}>{location.label}</Text>
          <Ionicons name="chevron-down" size={14} color="rgba(255,255,255,0.7)" />
        </Pressable>
        <Text accessibilityRole="header" style={styles.heroTitle}>Find the people who get it.</Text>
        <View style={[styles.searchBox, { backgroundColor: c.surface }]}>
          <Ionicons name="search" size={20} color={c.textMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={search}
            returnKeyType="search"
            placeholder="Tax preparer, tiffin, garba…"
            placeholderTextColor={c.textMuted}
            accessibilityLabel="Search 1StopDesi"
            style={{ flex: 1, color: c.text, fontSize: 16, minHeight: 48 }}
          />
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push("/ai")} style={styles.aiLink}>
          <Ionicons name="sparkles" size={16} color={c.primary} />
          <Text style={{ color: "#fff", fontWeight: "600" }}>Or ask Desi AI in your own words</Text>
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: space.lg, gap: space.sm }}>
        {[
          { key: "marketplace", title: "Buy, sell & free", body: "Furniture, kids' things, lehengas from Desi families nearby", href: "/marketplace" },
          { key: "event-services", title: "Wedding & event services", body: "Venues, caterers, decor, priests, DJs, mehendi and more", href: "/weddings" },
          { key: "rentals", title: "Party rentals", body: "Chairs, tables, decor and DJ setups by the day", href: "/rentals" },
        ].map((f) => (
          <Pressable
            key={f.key}
            accessibilityRole="button"
            accessibilityLabel={`${f.title}. ${f.body}`}
            onPress={() => router.push(f.href as never)}
            style={({ pressed }) => [styles.feature, { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.85 : 1 }]}
          >
            {categoryPhoto(f.key) ? <Image source={categoryPhoto(f.key)!} style={{ width: 52, height: 52 }} resizeMode="contain" /> : null}
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: "800", fontSize: 16 }}>{f.title}</Text>
              <Text style={{ color: c.textMuted, fontSize: 13 }} numberOfLines={2}>{f.body}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
          </Pressable>
        ))}
      </View>

      <View style={{ paddingHorizontal: space.lg, gap: space.md }}>
        <H2>Browse</H2>
        <View style={styles.grid}>
          {(categories.data ?? []).map((cat) => (
            <Pressable
              key={cat.slug}
              accessibilityRole="button"
              accessibilityLabel={`${cat.name}, ${cat.listingCount} listed`}
              onPress={() => (cat.slug === "emergency" ? router.push("/emergency") : router.push({ pathname: "/explore", params: { category: cat.slug } }))}
              style={styles.tile}
            >
              <CategoryIcon icon={cat.icon} slug={cat.slug} size={52} />
              <Text style={{ color: c.text, fontSize: 12, fontWeight: "600", textAlign: "center" }} numberOfLines={2}>{cat.name}</Text>
            </Pressable>
          ))}
        </View>
        {categories.error ? <Body muted>{categories.error}</Body> : null}
      </View>

      {/* Sections appear only when there is something nearby to show. */}
      <Section title="Coming up near you" items={events.data} onAll={() => router.push({ pathname: "/explore", params: { section: "EVENT" } })} />
      <Section title="Desi food near you" items={food.data} onAll={() => router.push({ pathname: "/explore", params: { category: "food" } })} />
      <Section title="New jobs" items={jobs.data} onAll={() => router.push({ pathname: "/explore", params: { section: "JOB" } })} />
      <Section title="Trusted local services" items={services.data} onAll={() => router.push({ pathname: "/explore", params: { section: "SERVICE" } })} />
      {!events.loading && !food.loading && !jobs.loading && !services.loading && !events.data?.length && !food.data?.length && !jobs.data?.length && !services.data?.length ? (
        <View style={{ paddingHorizontal: space.lg }}>
          <EmptyState title="We're still adding listings here" body="Try a nearby city, or browse a category above." />
        </View>
      ) : null}

      <Pressable accessibilityRole="button" accessibilityLabel="Emergency: call 911" onPress={() => Linking.openURL("tel:911")} style={[styles.emergency, { borderColor: c.danger, backgroundColor: c.dangerSoft }]}>
        <Ionicons name="call" size={20} color={c.danger} />
        <Text style={{ color: c.text, flex: 1, fontWeight: "600" }}>In danger? Call 911. In crisis? Call or text 988.</Text>
      </Pressable>
    </ScrollView>
  );
}

function Section({ title, items, onAll }: { title: string; items?: ListingSummaryDto[] | null; onAll: () => void }) {
  if (!items?.length) return null;
  return (
    <View style={{ paddingHorizontal: space.lg, gap: space.md }}>
      <H2 action={<Button title="All" variant="ghost" onPress={onAll} />}>{title}</H2>
      {items.map((l) => <ListingCard key={l.id} item={l} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: space.lg, paddingBottom: space.xl, gap: space.md, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  locationChip: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", minHeight: 36, paddingHorizontal: 12, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.12)" },
  heroTitle: { color: "#fff", fontSize: 30, fontWeight: "800", letterSpacing: -0.4, lineHeight: 34 },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, paddingHorizontal: 14 },
  aiLink: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 36 },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: space.lg },
  tile: { width: "20%", alignItems: "center", gap: 6, minHeight: 88 },
  feature: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 16, padding: 12 },
  emergency: { marginHorizontal: space.lg, flexDirection: "row", gap: 12, alignItems: "center", borderWidth: 1, borderRadius: 16, padding: 16 },
});
