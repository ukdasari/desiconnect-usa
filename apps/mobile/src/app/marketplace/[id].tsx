import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Dimensions, Image, ScrollView, View } from "react-native";
import { MARKET_CONDITIONS, type MarketPostDto } from "@desiconnect/contracts";
import { Badge, Body, Button, Card, ErrorState, Field, H1, Loading, Notice, Screen } from "@/components/ui";
import { api, errorMessage, fieldError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { marketPhotoUri, marketPrice } from "@/lib/market";
import { useRequireAuth } from "@/lib/require-auth";
import { space, useTheme } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

type Post = MarketPostDto & { threadId: string | null; threadCount: number };
const W = Dimensions.get("window").width;

export default function MarketPost() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const res = useApi<Post>(`/marketplace/posts/${id}`, {}, [id]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  if (res.loading && !res.data) return <Loading />;
  if (res.error || !res.data) return <ErrorState message={res.error ?? "This item isn't available."} onRetry={res.reload} />;
  const p = res.data;
  const condition = MARKET_CONDITIONS.find((m) => m.value === p.condition)?.label ?? p.condition;

  const send = () =>
    requireAuth(async () => {
      setBusy(true);
      setError(null);
      try {
        const r = await api<{ threadId: string }>(`/marketplace/posts/${p.id}/messages`, { method: "POST", body: { body: message.trim() } });
        setMessage("");
        router.push({ pathname: "/messages/[id]", params: { id: r.data.threadId } });
      } catch (e) {
        setError(e);
      } finally {
        setBusy(false);
      }
    }, "Sign in to message the seller");

  const setStatus = async (status: "ACTIVE" | "SOLD") => {
    setBusy(true);
    try {
      await api(`/marketplace/posts/${p.id}/status`, { method: "PUT", body: { status } });
      res.reload();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    Alert.alert("Delete this item?", "It comes off Buy, sell & free right away. This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api(`/marketplace/posts/${p.id}`, { method: "DELETE" });
            router.back();
          } catch (e) {
            setError(e);
          }
        },
      },
    ]);

  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <Screen padded={false}>
        {p.photoUrls.length ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={p.photoUrls.length > 1} accessibilityLabel={`${p.photoUrls.length} photos`}>
            {p.photoUrls.map((u) => <Image key={u} source={{ uri: marketPhotoUri(u) }} style={{ width: W, height: W, backgroundColor: c.surface }} resizeMode="cover" />)}
          </ScrollView>
        ) : null}
        <View style={{ paddingHorizontal: space.lg, gap: space.md }}>
          <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
            <Badge label={p.categoryName} />
            <Badge label={condition} />
            {p.status === "SOLD" ? <Badge label="Sold" tone="warning" /> : null}
            {p.pickupOnly ? <Badge label="Pickup only" /> : null}
          </View>
          <H1>{p.title}</H1>
          <Body size={22}>{marketPrice(p)}</Body>
          <Body muted>{p.area} · Posted {formatDate(p.createdAt)} · {p.sellerName}, member since {formatDate(p.sellerSince, { month: "short", year: "numeric" })}</Body>
          <Card><Body>{p.description}</Body></Card>
          {error ? <Notice tone="danger">{errorMessage(error)}</Notice> : null}

          {p.mine ? (
            <View style={{ gap: space.sm }}>
              <Notice title="This is your item">{p.threadCount ? `${p.threadCount} ${p.threadCount === 1 ? "person has" : "people have"} messaged you.` : "No messages yet."} It stays up until {formatDate(p.expiresAt)}.</Notice>
              {p.threadCount ? <Button title="Messages" icon="chatbubbles-outline" variant="secondary" onPress={() => router.push("/messages")} /> : null}
              <Button title="Edit" icon="create-outline" variant="secondary" onPress={() => router.push({ pathname: "/marketplace/new", params: { id: p.id } })} />
              {p.status === "SOLD" ? (
                <Button title="Mark as available" variant="secondary" loading={busy} onPress={() => setStatus("ACTIVE")} />
              ) : (
                <Button title={p.free ? "Mark as given away" : "Mark as sold"} icon="checkmark-circle-outline" loading={busy} onPress={() => setStatus("SOLD")} />
              )}
              <Button title="Delete" icon="trash-outline" variant="danger" onPress={remove} />
            </View>
          ) : p.threadId ? (
            <Button title="Open your conversation" icon="chatbubbles-outline" onPress={() => router.push({ pathname: "/messages/[id]", params: { id: p.threadId! } })} />
          ) : p.status === "ACTIVE" ? (
            <View style={{ gap: space.sm }}>
              <Field
                label={`Message ${p.sellerName}`}
                value={message}
                onChangeText={setMessage}
                multiline
                maxLength={1000}
                placeholder={p.free ? "Hi! Is this still available? I can pick it up this week." : "Hi! Is this still available?"}
                error={fieldError(error, "body")}
              />
              <Button title="Send message" icon="send" loading={busy} disabled={!message.trim()} onPress={send} />
              <Body muted size={13}>Your phone and email stay private. Meet in a public place and check the item before you pay.</Body>
            </View>
          ) : (
            <Notice>This item is no longer available.</Notice>
          )}
          {!p.mine ? (
            <Button title="Report this item" variant="ghost" icon="flag-outline" onPress={() => router.push({ pathname: "/report", params: { listingId: p.id, title: p.title, targetType: "MARKET_POST" } })} />
          ) : null}
        </View>
      </Screen>
    </>
  );
}
