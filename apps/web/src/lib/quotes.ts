import type { InquiryDto } from "@desiconnect/contracts";

/** The latest price a business sent on a request, if any. */
export function latestQuote(inquiry: InquiryDto) {
  return [...inquiry.messages].reverse().find((m) => m.fromProvider && m.amountCents !== null) ?? null;
}
