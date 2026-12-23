import Ionicons from "@expo/vector-icons/Ionicons";
import { Stack, useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { WEDDING_CATEGORIES, WEDDING_NAV } from "@desiconnect/contracts";
import { categoryPhoto } from "@/components/listing-card";
import { Body, H2, Screen } from "@/components/ui";
import { useLocation } from "@/lib/location";
import { space, useTheme } from "@/lib/theme";

const ORDER = [...WEDDING_NAV, ...WEDDING_CATEGORIES.map((w) => w.key).filter((k) => !(WEDDING_NAV as readonly string[]).includes(k))];

export default function Weddings() {
  const { c } = useTheme();
  const router = useRouter();
  const { market } = useLocation();
  const open = (key: string) => router.push({ pathname: "/weddings/[key]", params: { key } });
  return (
    <>
      <Stack.Screen options={{ title: "Wedding & events" }} />
      <Screen>
        <View style={[styles.hero, { backgroundColor: c.peacockSoft }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }}>Wedding & Event Services</Text>
            <Body muted size={14}>Venues, caterers, mandap decor, photographers, bridal makeup, mehendi, priests, DJs, baraat and more in {market.name}.</Body>
          </View>
          {categoryPhoto("event-services") ? <Image source={categoryPhoto("event-services")!} style={{ width: 72, height: 72 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
        </View>

        <Pressable accessibilityRole="button" onPress={() => open("all")} style={[styles.all, { backgroundColor: c.peacock }]}>
          <Ionicons name="sparkles" size={20} color="#fff" />
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16, flex: 1 }}>All wedding services</Text>
          <Ionicons name="chevron-forward" size={18} color="#fff" />
        </Pressable>

        <H2>What does your wedding need?</H2>
        <View style={styles.grid}>
          {ORDER.map((key) => {
            const w = WEDDING_CATEGORIES.find((x) => x.key === key)!;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={`${w.name}: ${w.hint}`}
                onPress={() => open(key)}
                style={({ pressed }) => [styles.tile, { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.85 : 1 }]}
              >
                <Text style={{ color: c.text, fontWeight: "700", fontSize: 14 }} numberOfLines={2}>{w.name}</Text>
                <Text style={{ color: c.textMuted, fontSize: 12 }} numberOfLines={2}>{w.hint}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable accessibilityRole="button" onPress={() => router.push("/rentals")} style={[styles.rentals, { borderColor: c.primary, backgroundColor: c.surface }]}>
          {categoryPhoto("rentals") ? <Image source={categoryPhoto("rentals")!} style={{ width: 48, height: 48 }} resizeMode="contain" /> : null}
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontWeight: "800" }}>Party rentals by the day</Text>
            <Body muted size={13}>Chairs, tables, decor, stages and DJ setups from local businesses.</Body>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
        </Pressable>
        <Body muted size={13}>Get a written quote and contract, ask what the deposit covers, and check recent reviews before you book.</Body>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", gap: space.md, borderRadius: 20, padding: space.lg },
  all: { flexDirection: "row", alignItems: "center", gap: space.md, borderRadius: 16, padding: space.lg },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  tile: { width: "48.5%", minHeight: 76, borderWidth: 1, borderRadius: 14, padding: space.md, gap: 2 },
  rentals: { flexDirection: "row", alignItems: "center", gap: space.md, borderWidth: 1, borderRadius: 16, padding: space.md },
});
