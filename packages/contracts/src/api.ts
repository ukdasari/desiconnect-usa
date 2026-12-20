// Response shapes returned by the API (`/api/v1`). Every response is wrapped in an envelope.
import type {
  ApplicationStatus,
  CredentialType,
  EmploymentType,
  InquiryStatus,
  ListingKind,
  ListingStatus,
  PropertyType,
  RegistrationStatus,
  ReportReason,
  ReportStatus,
  Role,
  SalaryPeriod,
  TransactionType,
  VerificationStatus,
  WorkArrangement,
  ContactMethod,
} from "./enums";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  data: T;
  meta?: PaginationMeta & Record<string, unknown>;
  traceId: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    /** Field-level validation errors keyed by dotted path. */
    details?: Record<string, string[]>;
  };
  traceId: string;
}

export const ERROR_CODES = {
  VALIDATION_FAILED: "VALIDATION_FAILED",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  RATE_LIMITED: "RATE_LIMITED",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  UNAVAILABLE: "UNAVAILABLE",
  INTERNAL: "INTERNAL_ERROR",
} as const;

// ---------- DTOs ----------

export interface CategoryDto {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  kind: ListingKind;
  regulated: boolean;
  parentSlug: string | null;
  listingCount: number;
  children: Omit<CategoryDto, "children">[];
}

export interface LocationDto {
  addressLine: string | null;
  city: string;
  state: string;
  zipCode: string | null;
  /** Omitted when the owner has not allowed exact coordinates. */
  latitude: number | null;
  longitude: number | null;
}

export interface ProviderSummaryDto {
  id: string;
  businessName: string;
  verification: VerificationStatus;
  languages: string[];
  /** Customers can book a time online. */
  bookingEnabled?: boolean;
  /** WhatsApp number the business chose to show (opt-in); null when off. */
  whatsapp?: string | null;
}

export interface EventDetailsDto {
  startAt: string;
  endAt: string | null;
  venue: string;
  capacity: number | null;
  isFree: boolean;
  ticketUrl: string | null;
  registeredCount: number;
  /** Tickets sold on 1StopDesi. */
  ticketsEnabled?: boolean;
  ticketPriceCents?: number | null;
}

export interface JobDetailsDto {
  company: string;
  employmentType: EmploymentType;
  workArrangement: WorkArrangement;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryPeriod: SalaryPeriod | null;
  skills: string[];
}

export interface PropertyDetailsDto {
  transactionType: TransactionType;
  propertyType: PropertyType;
  price: number;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  availableFrom: string | null;
}

export interface ListingSummaryDto {
  id: string;
  slug: string;
  kind: ListingKind;
  title: string;
  excerpt: string;
  /** Top-level category (one of the 15). */
  category: { slug: string; name: string; icon: string };
  subcategory: { slug: string; name: string } | null;
  location: LocationDto;
  languages: string[];
  priceText: string | null;
  provider: ProviderSummaryDto | null;
  /** Demonstration content created by the seed script — never a real business. */
  isDemo: boolean;
  /** Distance from the search center, when a location was supplied. */
  distanceMiles: number | null;
  event: EventDetailsDto | null;
  job: JobDetailsDto | null;
  property: PropertyDetailsDto | null;
  isFavorite?: boolean;
  /** True when the signed-in viewer has blocked this business. */
  isBlocked?: boolean;
  publishedAt: string | null;
  /** Free-form labels (cuisine, "Halal", "Vegetarian"…). */
  tags: string[];
  /** Paid placement is active. */
  featured?: boolean;
  featuredUntil?: string | null;
}

export interface CredentialDto {
  id: string;
  type: CredentialType;
  jurisdiction: string;
  licenseNumber: string;
  issuingAuthority: string | null;
  expiresAt: string | null;
  reviewStatus: VerificationStatus;
  reviewedAt: string | null;
}

export interface ReviewDto {
  id: string;
  rating: number;
  body: string;
  authorName: string;
  createdAt: string;
}

export interface ListingDetailDto extends ListingSummaryDto {
  description: string;
  /** Hidden (null) for visitors when the business takes requests through 1StopDesi; see contactHidden. */
  contactEmail: string | null;
  contactPhone: string | null;
  /** True when the business's email and phone are hidden and customers message or ask for a price here instead. */
  contactHidden: boolean;
  website: string | null;
  status: ListingStatus;
  regulated: boolean;
  credentials: CredentialDto[];
  reviews: ReviewDto[];
  ratingAverage: number | null;
  ratingCount: number;
  ownerId: string;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProviderDto {
  id: string;
  businessName: string;
  description: string;
  /** Null on public profiles: customers contact the business through 1StopDesi. */
  email: string | null;
  phone: string | null;
  website: string | null;
  /** Opt-in WhatsApp number, shown publicly as a chat button. */
  whatsapp: string | null;
  verification: VerificationStatus;
  languages: string[];
  categories: { slug: string; name: string }[];
  /** Wedding & event service slugs this business offers. */
  services: string[];
  location: LocationDto | null;
  serviceRadiusMiles: number | null;
  credentials: CredentialDto[];
  isDemo: boolean;
  createdAt: string;
}

export interface MeDto {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  preferredLanguages: string[];
  roles: Role[];
  providerId: string | null;
  suspended: boolean;
  /** Text-message confirmations are on (and a phone is saved). */
  smsOptIn: boolean;
  /** False for accounts created by email link or social sign-in until they set one. */
  hasPassword: boolean;
  createdAt: string;
}

/** GET /me/dashboard: everything the account overview shows, in one call. */
export interface DashboardDto {
  memberNumber: string;
  memberSince: string;
  counts: { openRequests: number; upcomingEvents: number; applications: number; saved: number; alerts: number; unread: number };
  upcoming: { id: string; title: string; slug: string; startsAt: string; venue: string | null; guests: number }[];
  requests: { id: string; listingTitle: string; listingSlug: string; status: string; updatedAt: string }[];
  applications: { id: string; jobTitle: string; jobSlug: string; status: string; updatedAt: string }[];
  /** What still needs doing on the profile, shown as a checklist. */
  setup: { phone: boolean; location: boolean; sms: boolean; password: boolean; alert: boolean };
}

export interface ContactMessageDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  topic: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface SessionDto {
  token: string;
  expiresAt: string;
  user: MeDto;
}

export interface InquiryDto {
  id: string;
  status: InquiryStatus;
  message: string;
  phone: string | null;
  preferredContact: ContactMethod;
  providerResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
  listing: { id: string; slug: string; title: string; categorySlug: string };
  /** Present for the listing owner only: a first name and last initial. Email and phone stay private. */
  requester?: { name: string };
  /** When the customer needs it, and their budget, if they said. */
  timeline: string | null;
  budget: string | null;
  /** Follow-up messages after the first one, oldest first. A message with amountCents is a price quote. */
  messages: { id: string; fromProvider: boolean; body: string; createdAt: string; amountCents: number | null; priceUnit: string | null }[];
}

export interface ApplicationDto {
  id: string;
  status: ApplicationStatus;
  coverLetter: string | null;
  phone: string | null;
  hasResume: boolean;
  createdAt: string;
  job: { listingId: string; slug: string; title: string; company: string };
  applicant?: { name: string | null; email: string };
}

export interface RegistrationDto {
  id: string;
  status: RegistrationStatus;
  guests: number;
  createdAt: string;
  event: { listingId: string; slug: string; title: string; startAt: string; venue: string };
}

export interface ReportDto {
  id: string;
  targetType: "LISTING" | "PROVIDER" | "REVIEW" | "MARKET_POST";
  targetId: string;
  targetTitle: string | null;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  createdAt: string;
  reporterEmail: string;
}

export interface AuditLogDto {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  actorEmail: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminStatsDto {
  users: number;
  providers: { total: number; verified: number; pending: number };
  listings: { published: number; pending: number; rejected: number; demo: number };
  inquiries: { total: number; last7Days: number };
  openReports: number;
}

export interface AdminReviewQueueDto {
  listings: (ListingSummaryDto & { ownerEmail: string; submittedAt: string; regulated: boolean })[];
  providers: (ProviderDto & { ownerEmail: string })[];
  credentials: (CredentialDto & { providerId: string; businessName: string })[];
  reviews: (ReviewDto & { listingId: string; listingTitle: string })[];
  claims: (ClaimDto & { claimantEmail: string; claimantName: string | null; businessName: string; businessVerification: string })[];
}

export type ClaimStatus = "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";

export interface ClaimDto {
  id: string;
  status: ClaimStatus;
  role: string;
  phone: string;
  verification: string | null;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  listing: { id: string; slug: string; title: string; city: string | null };
}

export interface ProviderDashboardDto {
  provider: ProviderDto;
  listings: (ListingSummaryDto & { status: ListingStatus; rejectionReason: string | null; inquiryCount: number; views30?: number; contacts30?: number })[];
  stats: {
    activeListings: number;
    pendingListings: number;
    newInquiries: number;
    totalInquiries: number;
    /** Last 30 days, across all listings. */
    views30?: number;
    contacts30?: number;
    shares30?: number;
    /** Page views per day for the last 30 days, oldest first. */
    daily?: { day: string; views: number; contacts: number }[];
  };
}

export type AiIntent = {
  categorySlug: string | null;
  query: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  radiusMiles: number | null;
  language: string | null;
  maxPrice: number | null;
  transactionType: TransactionType | null;
  timeframe: "today" | "this_weekend" | "this_week" | "this_month" | null;
};

export interface AiChatResponseDto {
  conversationId: string;
  reply: string;
  intent: AiIntent | null;
  results: ListingSummaryDto[];
  /** Links to run the same search on the website. */
  searchUrl: string | null;
  safety: { type: "emergency" | "crisis" | "regulated" | "out_of_scope"; message: string } | null;
  suggestions: string[];
  usage: { remainingToday: number };
}

/** GET /auth/config: how this deployment signs people in. */
export interface AuthConfigDto {
  mode: "local" | "oidc";
  issuer: string | null;
  audience: string | null;
  /** Social sign-in buttons to show in local mode, with the public client IDs needed to start the flow. */
  social: { provider: "google" | "facebook" | "x"; clientId: string }[];
}

/** GET /sitemap: what search engines should index. */
export interface SitemapDto {
  listings: { slug: string; updatedAt: string; city: string; state: string; category: string }[];
  providers: { id: string; updatedAt: string }[];
  categories: string[];
}

export interface AppointmentDto {
  id: string;
  status: "REQUESTED" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
  startsAt: string;
  endsAt: string | null;
  notes: string | null;
  phone: string | null;
  listing: { id: string; slug: string; title: string } | null;
  provider: { id: string; businessName: string };
  /** The business's local time zone, for showing the time (e.g. America/New_York). */
  timeZone: string;
  /** Present for the business only. */
  /** For the business only: a first name and last initial. Email and phone stay private. */
  requester?: { name: string };
  createdAt: string;
}

/** GET /listings/:id/slots: open booking times, grouped by day in the business's local time zone. */
export interface SlotsDto {
  timezone: string;
  slotMinutes: number;
  days: { date: string; label: string; slots: string[] }[];
}

export interface BookingSettingsDto {
  bookingEnabled: boolean;
  slotMinutes: number;
  hours: Partial<Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", { open: string; close: string } | null>>;
}

export interface PaymentDto {
  id: string;
  kind: "FEATURED_LISTING" | "EVENT_TICKETS" | "PARTNER_AD";
  status: "PENDING" | "PAID" | "CANCELLED" | "REFUNDED";
  amountCents: number;
  description: string;
  createdAt: string;
  paidAt: string | null;
  /** Where to send the person after paying, e.g. the listing. */
  returnPath: string;
}

export interface CheckoutDto {
  paymentId: string;
  /** Stripe Checkout page (or the test checkout in development). */
  url: string;
}

export interface PricesDto {
  paymentsEnabled: boolean;
  testMode: boolean;
  featured: { days: number; cents: number }[];
  partnerAdMonthCents: number;
}

export interface PartnerAdDto {
  id: string;
  name: string;
  url: string;
  logoUrl: string;
  tileColor: string | null;
  /** City (market) whose pages show the tile, e.g. "dfw" or "nj". */
  market: string;
  status: "AWAITING_PAYMENT" | "IN_REVIEW" | "ACTIVE" | "REJECTED" | "EXPIRED";
  months: number;
  startsAt: string | null;
  endsAt: string | null;
  reviewNote: string | null;
  owner?: { name: string | null; email: string };
}

/** GET /markets/stats: published listings per city, by top-level category slug (e.g. food, community, shopping). */
export interface MarketStatsDto {
  market: string;
  total: number;
  byCategory: Record<string, number>;
}

/** A business (or a single unclaimed listing) the signed-in member has blocked. */
export interface BlockedProviderDto {
  /** The business id, or the listing id when kind is "listing". Pass it to DELETE /me/blocks/:id. */
  id: string;
  kind: "business" | "listing";
  /** @deprecated use id */
  providerId?: string;
  businessName: string;
  blockedAt: string;
}
