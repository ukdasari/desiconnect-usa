import { redirect } from "next/navigation";
/** Listings and businesses are reviewed from the admin dashboard; this address just goes there. */
export default function AdminProvidersIndex() { redirect("/admin"); }
