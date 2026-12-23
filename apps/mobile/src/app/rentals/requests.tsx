import { Stack } from "expo-router";
import { useState } from "react";
import { Alert, FlatList, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { RentalRequestDto } from "@desiconnect/contracts";
import { Badge, Body, Button, Card, EmptyState, ErrorState, Loading, Notice } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { shortDate, usd } from "@/lib/market";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

const STATUS: Record<RentalRequestDto["status"], { label: string; tone: "neutral" | "success" | "warning" | "danger" }> = {
  REQUESTED: { label: "Waiting for the business", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "success" },
  DECLINED: { label: "Declined", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  COMPLETED: { label: "Completed", tone: "neutral" },
};

export default function MyRentals() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const res = useApi<RentalRequestDto[]>("/me/rental-requests");
  const [error, setError] = useState<unknown>(null);

  const cancel = (r: RentalRequestDto) =>
    Alert.alert("Cancel this rental?", `${r.businessName} will be told, and the items are freed up for others.`, [
      { text: "Keep it", style: "cancel" },
      {
        text: "Cancel rental",
        style: "destructive",
        onPress: async () => {
          try {
            await api(`/rental-requests/${r.id}`, { method: "PATCH", body: { status: "CANCELLED" } });
            res.reload();
          } catch (e) {
            setError(e);
          }
        },
      },
    ]);

  return (
    <>
      <Stack.Screen options={{ title: "My rentals" }} />
      <FlatList
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + space.xxl, gap: space.md }}
        data={res.data ?? []}
        keyExtractor={(r) => r.id}
        refreshControl={<RefreshControl refreshing={res.refreshing} onRefresh={res.reload} />}
        ListHeaderComponent={error ? <Notice tone="danger">{errorMessage(error)}</Notice> : undefined}
        ListEmptyComponent={res.loading ? <Loading /> : res.error ? <ErrorState message={res.error} onRetry={res.reload} /> : <EmptyState title="No rentals yet" body="Rental requests you send to shops show up here." />}
        renderItem={({ item: r }) => (
          <Card>
            <View style={{ gap: space.sm }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: space.sm, alignItems: "center" }}>
                <Text style={{ color: c.text, fontWeight: "800", fontSize: 16, flex: 1 }} numberOfLines={1}>{r.businessName}</Text>
                <Badge label={STATUS[r.status].label} tone={STATUS[r.status].tone} />
              </View>
              <Body muted size={14}>{shortDate(r.startDate)}{r.days > 1 ? ` to ${shortDate(r.endDate)}` : ""} · {r.fulfillment === "DELIVERY" ? "Delivery" : "Pickup"}{r.eventType ? ` · ${r.eventType}` : ""}</Body>
              <Body size={14}>{r.lines.map((l) => `${l.quantity}× ${l.name}`).join(", ")}</Body>
              <Text style={{ color: c.text, fontWeight: "700" }}>Total {usd(r.totalCents)}</Text>
              {r.sellerNote ? <Notice title="From the business">{r.sellerNote}</Notice> : null}
              {r.status === "REQUESTED" || r.status === "CONFIRMED" ? <Button title="Cancel rental" variant="secondary" onPress={() => cancel(r)} /> : null}
            </View>
          </Card>
        )}
      />
    </>
  );
}
