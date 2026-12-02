import type { ListingDetailDto } from "@desiconnect/contracts";

const address = (l: ListingDetailDto) => ({
  "@type": "PostalAddress",
  ...(l.location.addressLine ? { streetAddress: l.location.addressLine } : {}),
  addressLocality: l.location.city,
  addressRegion: l.location.state,
  ...(l.location.zipCode ? { postalCode: l.location.zipCode } : {}),
  addressCountry: "US",
});

const EMPLOYMENT: Record<string, string> = { FULL_TIME: "FULL_TIME", PART_TIME: "PART_TIME", CONTRACT: "CONTRACTOR", INTERNSHIP: "INTERN", TEMPORARY: "TEMPORARY" };
const PERIOD: Record<string, string> = { HOUR: "HOUR", YEAR: "YEAR", MONTH: "MONTH", WEEK: "WEEK", DAY: "DAY" };

/** schema.org data for a listing page, so Google can show events, jobs and businesses as rich results. */
export function listingStructuredData(l: ListingDetailDto, url: string): Record<string, unknown> | null {
  if (l.event) {
    return {
      "@context": "https://schema.org",
      "@type": "Event",
      name: l.title,
      description: l.excerpt,
      startDate: l.event.startAt,
      ...(l.event.endAt ? { endDate: l.event.endAt } : {}),
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@type": "Place", name: l.event.venue, address: address(l) },
      ...(l.provider ? { organizer: { "@type": "Organization", name: l.provider.businessName } } : {}),
      offers: { "@type": "Offer", url: l.event.ticketUrl ?? url, ...(l.event.isFree ? { price: 0, priceCurrency: "USD" } : {}), availability: "https://schema.org/InStock" },
      url,
    };
  }
  if (l.job) {
    const remote = l.job.workArrangement === "REMOTE";
    return {
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: l.title,
      description: l.description,
      datePosted: l.publishedAt ?? l.createdAt,
      employmentType: EMPLOYMENT[l.job.employmentType] ?? "OTHER",
      hiringOrganization: { "@type": "Organization", name: l.job.company },
      ...(remote ? { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { "@type": "Country", name: "USA" } } : { jobLocation: { "@type": "Place", address: address(l) } }),
      ...(l.job.salaryMin && l.job.salaryPeriod
        ? {
            baseSalary: {
              "@type": "MonetaryAmount",
              currency: "USD",
              value: { "@type": "QuantitativeValue", minValue: l.job.salaryMin, ...(l.job.salaryMax ? { maxValue: l.job.salaryMax } : {}), unitText: PERIOD[l.job.salaryPeriod] ?? "YEAR" },
            },
          }
        : {}),
      directApply: true,
      url,
    };
  }
  if (l.property) return null;
  const restaurant = l.category.slug === "food" && (l.subcategory?.slug === "restaurants" || l.tags.length > 0);
  return {
    "@context": "https://schema.org",
    "@type": restaurant ? "Restaurant" : "LocalBusiness",
    name: l.provider?.businessName ?? l.title,
    description: l.excerpt,
    address: address(l),
    ...(l.contactPhone ? { telephone: l.contactPhone } : {}),
    ...(l.website ? { sameAs: [l.website] } : {}),
    ...(l.location.latitude && l.location.longitude ? { geo: { "@type": "GeoCoordinates", latitude: l.location.latitude, longitude: l.location.longitude } } : {}),
    ...(l.priceText ? { priceRange: l.priceText.slice(0, 100) } : {}),
    ...(restaurant && l.tags.length ? { servesCuisine: l.tags.slice(0, 5) } : {}),
    ...(l.ratingCount > 0 && l.ratingAverage ? { aggregateRating: { "@type": "AggregateRating", ratingValue: l.ratingAverage, reviewCount: l.ratingCount } } : {}),
    url,
  };
}
