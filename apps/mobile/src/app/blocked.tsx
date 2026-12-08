import { Alert, RefreshControl, ScrollView, Text, View } from "react-native";
import type { BlockedProviderDto } from "@desiconnect/contracts";
import { Body, Button, EmptyState, ErrorState, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

/** Businesses the member has blocked, with a way to unblock each one. */
export default function Blocked() {
  const { c } = useTheme();
  const { data, error, loading, refreshing, reload } = useApi<BlockedProviderDto[]>("/me/blocks");
  if (loading && !data) return <Loading />;
  if (error && !data) return <View style={{ padding: space.lg }}><ErrorState message={error} onRetry={reload} /></View>;

  const unblock = async (b: BlockedProviderDto) => {
    try {
      await api(`/me/blocks/${b.id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      Alert.alert("Couldn't unblock", errorMessage(e));
    }
  };

  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={{ padding: space.lg, gap: space.md }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}>
      <Body muted>Blocked businesses and listings don&apos;t appear in your searches, and blocked businesses can&apos;t message you.</Body>
      {data?.length ? (
        data.map((b) => (
          <View key={b.id} style={{ flexDirection: "row", alignItems: "center", gap: space.md, borderBottomWidth: 1, borderColor: c.border, paddingBottom: space.md }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: c.text, fontWeight: "700" }}>{b.businessName}</Text>
              <Text style={{ color: c.textMuted, fontSize: 13 }}>{b.kind === "listing" ? "Listing" : "Business"} · blocked {formatDate(b.blockedAt)}</Text>
            </View>
            <Button title="Unblock" variant="secondary" onPress={() => unblock(b)} />
          </View>
        ))
      ) : (
        <EmptyState title="No blocked businesses" body="To block a business, open one of its listings and tap Block this business." />
      )}
    </ScrollView>
  );
}
