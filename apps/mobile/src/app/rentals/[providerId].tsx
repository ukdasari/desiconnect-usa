import Ionicons from "@expo/vector-icons/Ionicons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { RENTAL_MAX_DAYS, type RentalRequestDto, type RentalShopDto } from "@desiconnect/contracts";
import { Badge, Body, Button, Card, Chip, ErrorState, Field, H1, H2, Loading, Notice, Screen } from "@/components/ui";
import { api, errorMessage, fieldError } from "@/lib/api";
import { addDays, isoDay, rentalPhotoUri, shortDate, usd } from "@/lib/market";
import { useRequireAuth } from "@/lib/require-auth";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function RentalShop() {
  const { providerId } = useLocalSearchParams<{ providerId: string }>();
  const { c } = useTheme();
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const today = isoDay(new Date());
  const [start, setStart] = useState<string | undefined>();
  const [days, setDays] = useState(1);
  const end = start ? addDays(start, days - 1) : undefined;
  const res = useApi<RentalShopDto>(`/rentals/shops/${providerId}`, { anonymous: true, query: { start, end } }, [providerId, start, end]);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [fulfillment, setFulfillment] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [address, setAddress] = useState("");
  const [eventType, setEventType] = useState("");
  const [notes, setNotes] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [done, setDone] = useState<RentalRequestDto | null>(null);

  const shop = res.data;
  const firstDay = shop ? addDays(today, shop.leadDays) : today;
  const dayChoices = useMemo(() => Array.from({ length: 60 }, (_, i) => addDays(firstDay, i)), [firstDay]);

  if (res.loading && !shop) return <Loading />;
  if (res.error || !shop) return <ErrorState message={res.error ?? "This rental shop isn't available."} onRetry={res.reload} />;

  const lines = [
    ...shop.packages.filter((p) => p.active && (qty[`p:${p.id}`] ?? 0) > 0).map((p) => ({ packageId: p.id, quantity: qty[`p:${p.id}`]!, per: p.pricePerDayCents })),
    ...shop.items.filter((i) => i.active && (qty[`i:${i.id}`] ?? 0) > 0).map((i) => ({ itemId: i.id, quantity: qty[`i:${i.id}`]!, per: i.pricePerDayCents })),
  ];
  const subtotal = lines.reduce((s, l) => s + l.per * l.quantity, 0) * days;
  const delivery = fulfillment === "DELIVERY" ? shop.deliveryFeeCents ?? 0 : 0;
  const belowMinimum = shop.minimumOrderCents != null && lines.length > 0 && subtotal < shop.minimumOrderCents;

  const bump = (key: string, max: number, d: number) => setQty((q) => ({ ...q, [key]: Math.max(0, Math.min(max, (q[key] ?? 0) + d)) }));

  const submit = () =>
    requireAuth(async () => {
      if (!start || !end) return;
      setBusy(true);
      setError(null);
      try {
        const r = await api<RentalRequestDto>("/rentals/requests", {
          method: "POST",
          body: { providerId: shop.providerId, startDate: start, endDate: end, fulfillment, address, eventType, notes, phone, lines: lines.map(({ per: _per, ...l }) => l) },
        });
        setDone(r.data);
      } catch (e) {
        setError(e);
      } finally {
        setBusy(false);
      }
    }, "Sign in to send a rental request");

  if (done) {
    return (
      <Screen>
        <Notice tone="success" title="Request sent">
          {shop.businessName} will confirm your rental for {shortDate(done.startDate)}{done.days > 1 ? ` to ${shortDate(done.endDate)}` : ""}. You'll get an update in the app. Pay the business directly once they confirm.
        </Notice>
        <Button title="My rentals" onPress={() => router.replace("/rentals/requests")} />
        <Button title="Done" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <Screen>
        <H1>{shop.businessName}</H1>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          {shop.city ? <Badge label={shop.city} icon="location-outline" /> : null}
          {shop.pickup ? <Badge label={shop.pickupArea ? `Pickup: ${shop.pickupArea}` : "Pickup"} /> : null}
          {shop.delivery ? <Badge label={shop.deliveryFeeCents ? `Delivery ${usd(shop.deliveryFeeCents)}` : "Delivery"} icon="car-outline" /> : null}
          {shop.verified ? <Badge label="Verified" tone="success" icon="checkmark-circle" /> : null}
        </View>
        {shop.notes ? <Body muted>{shop.notes}</Body> : null}

        <H2>1. Pick your dates</H2>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {dayChoices.map((d) => <Chip key={d} label={shortDate(d)} selected={start === d} onPress={() => setStart(d)} />)}
        </ScrollView>
        {shop.leadDays > 0 ? <Body muted size={13}>Book at least {shop.leadDays} day{shop.leadDays === 1 ? "" : "s"} ahead.</Body> : null}
        <View style={styles.stepRow}>
          <Body>For {days} day{days === 1 ? "" : "s"}{start ? `: ${shortDate(start)}${days > 1 ? ` to ${shortDate(end!)}` : ""}` : ""}</Body>
          <Stepper value={days} onMinus={() => setDays(Math.max(1, days - 1))} onPlus={() => setDays(Math.min(RENTAL_MAX_DAYS, days + 1))} label="days" />
        </View>

        <H2>2. Choose items</H2>
        {!start ? <Body muted size={13}>Pick a start date to see what's free on your dates.</Body> : null}
        {shop.packages.filter((p) => p.active).map((p) => (
          <Card key={p.id}>
            <View style={styles.itemRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: c.text, fontWeight: "800" }}>{p.name} <Text style={{ color: c.primary }}>· Package</Text></Text>
                <Body muted size={13}>{p.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</Body>
                <Text style={{ color: c.text, fontWeight: "700" }}>{usd(p.pricePerDayCents)}/day{start ? ` · ${p.available} free` : ""}</Text>
              </View>
              <Stepper value={qty[`p:${p.id}`] ?? 0} onMinus={() => bump(`p:${p.id}`, p.available, -1)} onPlus={() => bump(`p:${p.id}`, p.available, 1)} label={p.name} />
            </View>
          </Card>
        ))}
        {shop.items.filter((i) => i.active).map((i) => (
          <Card key={i.id}>
            <View style={styles.itemRow}>
              {i.photoUrl ? <Image source={{ uri: rentalPhotoUri(i.photoUrl) }} style={styles.photo} /> : <View style={[styles.photo, { backgroundColor: c.peacockSoft, alignItems: "center", justifyContent: "center" }]}><Ionicons name="cube-outline" size={22} color={c.peacock} /></View>}
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: c.text, fontWeight: "700" }}>{i.name}</Text>
                <Text style={{ color: c.textMuted, fontSize: 13 }}>{usd(i.pricePerDayCents)}/day{i.depositCents ? ` · ${usd(i.depositCents)} deposit` : ""}</Text>
                <Text style={{ color: i.available ? c.textMuted : c.danger, fontSize: 12 }}>{start ? (i.available ? `${i.available} free on your dates` : "Booked on your dates") : `${i.quantity} in stock`}</Text>
              </View>
              <Stepper value={qty[`i:${i.id}`] ?? 0} onMinus={() => bump(`i:${i.id}`, i.available, -1)} onPlus={() => bump(`i:${i.id}`, i.available, 1)} label={i.name} />
            </View>
          </Card>
        ))}

        <H2>3. Pickup or delivery</H2>
        <View style={{ flexDirection: "row", gap: space.sm }}>
          {shop.pickup ? <Chip label="I'll pick up" icon="walk-outline" selected={fulfillment === "PICKUP"} onPress={() => setFulfillment("PICKUP")} /> : null}
          {shop.delivery ? <Chip label="Deliver it" icon="car-outline" selected={fulfillment === "DELIVERY"} onPress={() => setFulfillment("DELIVERY")} /> : null}
        </View>
        {fulfillment === "DELIVERY" ? <Field label="Delivery address" value={address} onChangeText={setAddress} maxLength={300} error={fieldError(error, "address")} /> : null}
        <Field label="Your phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={20} hint="Shared only with this business, so they can confirm." error={fieldError(error, "phone")} />
        <Field label="Event (optional)" value={eventType} onChangeText={setEventType} maxLength={80} placeholder="e.g. Haldi, birthday, Diwali party" />
        <Field label="Notes (optional)" value={notes} onChangeText={setNotes} multiline maxLength={1000} placeholder="Setup time, venue details, colors…" />

        <Card>
          <View style={styles.total}><Body>Items × {days} day{days === 1 ? "" : "s"}</Body><Body>{usd(subtotal)}</Body></View>
          {delivery ? <View style={styles.total}><Body>Delivery</Body><Body>{usd(delivery)}</Body></View> : null}
          <View style={styles.total}><Text style={{ color: c.text, fontWeight: "800", fontSize: 16 }}>Estimated total</Text><Text style={{ color: c.text, fontWeight: "800", fontSize: 16 }}>{usd(subtotal + delivery)}</Text></View>
          <Body muted size={12}>The business confirms the final price. You pay them directly, not through 1StopDesi.</Body>
        </Card>
        {belowMinimum ? <Notice tone="warning">This shop's minimum order is {usd(shop.minimumOrderCents!)}.</Notice> : null}
        {error ? <Notice tone="danger">{errorMessage(error)}</Notice> : null}
        <Button title="Send rental request" icon="send" loading={busy} disabled={!start || !lines.length || belowMinimum || !phone.trim()} onPress={submit} />
      </Screen>
    </>
  );
}

function Stepper({ value, onMinus, onPlus, label }: { value: number; onMinus: () => void; onPlus: () => void; label: string }) {
  const { c } = useTheme();
  const btn = { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: c.border, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: c.surface };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Fewer ${label}`} onPress={onMinus} style={btn}><Ionicons name="remove" size={18} color={c.text} /></Pressable>
      <Text style={{ color: c.text, fontWeight: "800", minWidth: 20, textAlign: "center" }} accessibilityLabel={`${value} ${label}`}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`More ${label}`} onPress={onPlus} style={btn}><Ionicons name="add" size={18} color={c.text} /></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stepRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md },
  itemRow: { flexDirection: "row", alignItems: "center", gap: space.md },
  photo: { width: 56, height: 56, borderRadius: 10 },
  total: { flexDirection: "row", justifyContent: "space-between" },
});
