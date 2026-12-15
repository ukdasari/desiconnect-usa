import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { formatPrice, PRICE_UNIT_LABEL, PRICE_UNITS, REQUEST_TIMELINE_LABEL, type InquiryDto, type PriceUnit, type RequestTimeline } from "@desiconnect/contracts";
import { Badge, Body, Button, Card, Chip, EmptyState, ErrorState, Field, Loading, Notice } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { enumText, relativeTime } from "@/lib/format";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function Leads() {
  const { listingId } = useLocalSearchParams<{ listingId?: string }>();
  const { c } = useTheme();
  const { data, error, loading, refreshing, reload } = useApi<InquiryDto[]>("/provider/inquiries", { query: { listingId } });
  if (loading && !data) return <Loading />;
  if (error && !data) return <View style={{ padding: space.lg }}><ErrorState message={error} onRetry={reload} /></View>;
  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={{ padding: space.lg, gap: space.md }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}>
      {data?.length ? data.map((i) => <Lead key={i.id} inquiry={i} onSaved={reload} />) : <EmptyState title="No requests yet" body="Customers who contact you from a listing appear here." />}
    </ScrollView>
  );
}

export function Lead({ inquiry: i, onSaved }: { inquiry: InquiryDto; onSaved: () => void }) {
  const { c } = useTheme();
  const [reply, setReply] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState<PriceUnit>("TOTAL");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <Card>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ color: c.text, fontWeight: "700", flex: 1 }}>{i.requester?.name ?? "Customer"}</Text>
        <Badge label={enumText(i.status)} tone={i.status === "RESPONDED" ? "success" : i.status === "NEW" ? "warning" : "neutral"} />
      </View>
      <Body muted size={13}>{i.listing.title} · {relativeTime(i.createdAt)}{i.timeline ? ` · ${REQUEST_TIMELINE_LABEL[i.timeline as RequestTimeline] ?? i.timeline}` : ""}{i.budget ? ` · Budget ${i.budget}` : ""}</Body>
      <Body size={15}>{i.message}</Body>
      {i.messages.filter((m) => m.amountCents !== null).slice(-1).map((m) => (
        <Body key={m.id} muted size={13}>You quoted {formatPrice(m.amountCents!, m.priceUnit as PriceUnit)} {relativeTime(m.createdAt)}</Body>
      ))}
      <Field label="Reply in the app" value={reply} onChangeText={setReply} multiline maxLength={2000} hint="Contact details stay private on both sides. The customer gets a notification." />
      <Field label="Price in $ (optional)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="450" />
      <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
        {PRICE_UNITS.map((u) => <Chip key={u} label={PRICE_UNIT_LABEL[u]} selected={unit === u} onPress={() => setUnit(u)} />)}
      </View>
      {msg ? <Notice tone={msg.ok ? "success" : "danger"}>{msg.text}</Notice> : null}
      <Button
        title={price.trim() ? "Send price" : "Send reply"}
        loading={busy}
        disabled={!reply.trim()}
        onPress={async () => {
          setBusy(true);
          try {
            await api(`/inquiries/${i.id}/messages`, { method: "POST", body: { body: reply.trim(), ...(price.trim() ? { amount: price.trim(), priceUnit: unit } : {}) } });
            setReply("");
            setPrice("");
            setMsg({ ok: true, text: "Sent. They'll get a notification." });
            onSaved();
          } catch (e) {
            setMsg({ ok: false, text: errorMessage(e) });
          } finally {
            setBusy(false);
          }
        }}
      />
    </Card>
  );
}
