import Ionicons from "@expo/vector-icons/Ionicons";
import * as ImagePicker from "expo-image-picker";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { MARKET_CATEGORIES, MARKET_CONDITIONS, MARKET_MAX_PHOTOS, type MarketCondition, type MarketPostDto } from "@desiconnect/contracts";
import { Body, Button, Checkbox, Chip, Field, Loading, Notice, Screen } from "@/components/ui";
import { api, errorMessage, fieldError } from "@/lib/api";
import { useLocation } from "@/lib/location";
import { marketPhotoId, marketPhotoUri } from "@/lib/market";
import { space, useTheme } from "@/lib/theme";

type Picked = { uri: string; name: string; type: string };

export default function MarketForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;
  const { c } = useTheme();
  const router = useRouter();
  const { location, market } = useLocation();
  const [loading, setLoading] = useState(editing);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("furniture");
  const [condition, setCondition] = useState<MarketCondition>("GOOD");
  const [free, setFree] = useState(false);
  const [price, setPrice] = useState("");
  const [negotiable, setNegotiable] = useState(false);
  const [area, setArea] = useState(location.city ?? "");
  const [pickupOnly, setPickupOnly] = useState(true);
  const [existing, setExisting] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [postMarket, setPostMarket] = useState(market.slug);

  useEffect(() => {
    if (!id) return;
    api<MarketPostDto>(`/marketplace/posts/${id}`)
      .then(({ data: p }) => {
        setTitle(p.title);
        setDescription(p.description);
        setCategory(p.category);
        setCondition(p.condition);
        setFree(p.free);
        setPrice(p.priceCents != null ? String(p.priceCents / 100) : "");
        setNegotiable(p.negotiable);
        setArea(p.area);
        setPickupOnly(p.pickupOnly);
        setExisting(p.photoUrls);
        setPostMarket(p.market);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id]);

  const kept = existing.filter((u) => !removed.includes(u));
  const room = MARKET_MAX_PHOTOS - kept.length - picked.length;

  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError(new Error("Allow photo access in Settings to add pictures."));
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: room, quality: 0.7 });
    if (r.canceled) return;
    setPicked((prev) => [
      ...prev,
      ...r.assets.slice(0, room).map((a, i) => ({ uri: a.uri, name: a.fileName ?? `photo-${Date.now()}-${i}.jpg`, type: a.mimeType ?? "image/jpeg" })),
    ]);
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    const fd = new FormData();
    const fields: Record<string, string> = {
      title, description, category, condition,
      free: String(free), price: free ? "" : price, negotiable: String(!free && negotiable),
      market: postMarket, area, pickupOnly: String(pickupOnly),
    };
    for (const [k, v] of Object.entries(fields)) fd.append(k, v);
    for (const p of picked) fd.append("photos", p as unknown as Blob);
    if (removed.length) fd.append("removePhotoIds", removed.map(marketPhotoId).join(","));
    try {
      const r = await api<MarketPostDto>(editing ? `/marketplace/posts/${id}` : "/marketplace/posts", { method: editing ? "PATCH" : "POST", formData: fd });
      router.replace({ pathname: "/marketplace/[id]", params: { id: r.data.id } });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <>
      <Stack.Screen options={{ title: editing ? "Edit item" : "Post an item" }} />
      <Screen>
        {!editing ? <Body muted>Selling or giving away something in {market.name}. Buyers message you here; your phone and email stay private.</Body> : null}
        {error ? <Notice tone="danger">{error instanceof Error && !("status" in error) ? error.message : errorMessage(error)}</Notice> : null}

        <Body size={15}>Photos ({kept.length + picked.length}/{MARKET_MAX_PHOTOS})</Body>
        <View style={styles.photos}>
          {kept.map((u) => (
            <Thumb key={u} uri={marketPhotoUri(u)} onRemove={() => setRemoved([...removed, u])} />
          ))}
          {picked.map((p) => (
            <Thumb key={p.uri} uri={p.uri} onRemove={() => setPicked(picked.filter((x) => x.uri !== p.uri))} />
          ))}
          {room > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Add photos" onPress={pick} style={[styles.add, { borderColor: c.border, backgroundColor: c.surface }]}>
              <Ionicons name="camera-outline" size={26} color={c.textMuted} />
              <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: "600" }}>Add</Text>
            </Pressable>
          ) : null}
        </View>

        <Field label="Title" value={title} onChangeText={setTitle} maxLength={80} placeholder="e.g. IKEA dining table with 4 chairs" error={fieldError(error, "title")} />
        <Field label="Description" value={description} onChangeText={setDescription} multiline maxLength={2000} placeholder="Size, age, any wear, why you're selling, pickup times…" error={fieldError(error, "description")} />

        <Body size={15}>Category</Body>
        <View style={styles.wrap}>
          {MARKET_CATEGORIES.map((m) => <Chip key={m.slug} label={`${m.icon} ${m.name}`} selected={category === m.slug} onPress={() => setCategory(m.slug)} />)}
        </View>

        <Body size={15}>Condition</Body>
        <View style={styles.wrap}>
          {MARKET_CONDITIONS.map((m) => <Chip key={m.value} label={m.label} selected={condition === m.value} onPress={() => setCondition(m.value)} />)}
        </View>

        <Checkbox checked={free} onChange={setFree} label="Free: give it away" />
        {!free ? (
          <>
            <Field label="Price (USD)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" maxLength={10} placeholder="e.g. 120" error={fieldError(error, "price")} />
            <Checkbox checked={negotiable} onChange={setNegotiable} label="Open to offers" />
          </>
        ) : null}

        <Field label="City or neighborhood" value={area} onChangeText={setArea} maxLength={60} placeholder="e.g. Frisco" hint="Shown on the post. Don't add your street address." error={fieldError(error, "area")} />
        <Checkbox checked={pickupOnly} onChange={setPickupOnly} label="Pickup only" />

        <Button title={editing ? "Save changes" : "Post item"} loading={busy} disabled={!title.trim() || !description.trim()} onPress={submit} />
        <Body muted size={13}>Posts stay up 30 days; you can renew or mark them sold any time.</Body>
      </Screen>
    </>
  );
}

function Thumb({ uri, onRemove }: { uri: string; onRemove: () => void }) {
  return (
    <View style={styles.thumb}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" hitSlop={8} onPress={onRemove} style={styles.remove}>
        <Ionicons name="close" size={14} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  photos: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  thumb: { width: 76, height: 76, borderRadius: 12, overflow: "hidden" },
  add: { width: 76, height: 76, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", alignItems: "center", justifyContent: "center", gap: 2 },
  remove: { position: "absolute", top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
});
