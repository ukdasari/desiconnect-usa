import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { MARKET_CATEGORIES, type MarketPostDto } from "@desiconnect/contracts";
import { marketPhotoUri, marketPrice } from "@/lib/market";
import { space, useTheme } from "@/lib/theme";

export function PostTile({ post, onPress }: { post: MarketPostDto; onPress: () => void }) {
  const { c } = useTheme();
  const photo = post.photoUrls[0];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${post.title}, ${marketPrice(post)}, ${post.area}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.85 : 1 }]}
    >
      {photo ? (
        <Image source={{ uri: marketPhotoUri(photo) }} style={styles.photo} resizeMode="cover" />
      ) : (
        <View style={[styles.photo, { backgroundColor: c.peacockSoft, alignItems: "center", justifyContent: "center" }]}>
          <Text style={{ fontSize: 34 }}>{MARKET_CATEGORIES.find((m) => m.slug === post.category)?.icon ?? "📦"}</Text>
        </View>
      )}
      <View style={{ padding: space.sm, gap: 2 }}>
        <Text style={{ color: post.free ? c.success : c.text, fontWeight: "800", fontSize: 15 }}>{marketPrice(post)}</Text>
        <Text style={{ color: c.text, fontSize: 14 }} numberOfLines={2}>{post.title}</Text>
        <Text style={{ color: c.textMuted, fontSize: 12 }} numberOfLines={1}>{post.area}{post.status === "SOLD" ? " · Sold" : ""}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, maxWidth: "50%", borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  photo: { width: "100%", aspectRatio: 1 },
});
