import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { REQUEST_TIMELINE_LABEL, REQUEST_TIMELINES, type RequestTimeline } from "@desiconnect/contracts";
import { Body, Button, Chip, Field, H1, Notice, Screen } from "@/components/ui";
import { api, errorMessage, fieldError } from "@/lib/api";
import { space } from "@/lib/theme";

const PLACEHOLDER: Record<string, string> = {
  SERVICE: "Describe the job: what needs doing, size or quantity, area, and anything that helps them price it.",
  PROPERTY: "Introduce yourself, your move-in date and any questions.",
  EVENT: "Ask about parking, food, accessibility or group tickets.",
};

export default function Inquire() {
  const { listingId, title, kind } = useLocalSearchParams<{ listingId: string; title: string; kind?: string }>();
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [timeline, setTimeline] = useState<RequestTimeline>("FLEXIBLE");
  const [budget, setBudget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <Screen>
        <Notice tone="success" title="Request sent">Your email and phone stay private. The business replies in the app, and you'll see their price under My requests.</Notice>
        <Button title="View my requests" onPress={() => router.replace("/requests")} />
        <Button title="Done" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <H1>{title}</H1>
      <Body muted>Private: your email and phone are never shared. Messages and prices come through 1StopDesi.</Body>
      {error ? <Notice tone="danger">{errorMessage(error)}</Notice> : null}
      <Field label="What do you need?" value={message} onChangeText={setMessage} multiline maxLength={2000} placeholder={PLACEHOLDER[kind ?? "SERVICE"] ?? PLACEHOLDER.SERVICE} error={fieldError(error, "message")} />
      {(kind ?? "SERVICE") === "SERVICE" ? (
        <>
          <Body size={15}>When do you need it?</Body>
          <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
            {REQUEST_TIMELINES.map((t) => <Chip key={t} label={REQUEST_TIMELINE_LABEL[t]} selected={timeline === t} onPress={() => setTimeline(t)} />)}
          </View>
          <Field label="Budget (optional)" value={budget} onChangeText={setBudget} maxLength={100} placeholder="e.g. $500" error={fieldError(error, "budget")} />
        </>
      ) : null}
      <Button
        title={(kind ?? "SERVICE") === "SERVICE" ? "Ask for a price" : "Send request"}
        loading={busy}
        disabled={message.trim().length < 10}
        onPress={async () => {
          setBusy(true);
          setError(null);
          try {
            await api("/inquiries", { method: "POST", body: { listingId, message: message.trim(), ...((kind ?? "SERVICE") === "SERVICE" ? { timeline, budget: budget.trim() } : {}) } });
            setSent(true);
          } catch (e) {
            setError(e);
          } finally {
            setBusy(false);
          }
        }}
      />
    </Screen>
  );
}
