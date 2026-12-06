import { redirect } from "next/navigation";

/** Listings are managed on the business dashboard; this address just goes there. */
export default function ProviderListingsIndex() {
  redirect("/provider");
}
