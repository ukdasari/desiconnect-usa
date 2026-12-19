import { Inject, Injectable, Logger } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../config/config.module";
import { PrismaService } from "../common/prisma.service";
import { EmailService } from "./email.service";
import { emailLayout } from "./email-layout";

/**
 * Emails the team when something is waiting in the moderation queue (a new or edited listing, a new
 * business profile). Goes to MODERATION_EMAIL, else CONTACT_EMAIL, else every admin account.
 * Never throws: a failed alert must not fail the owner's submission.
 */
@Injectable()
export class StaffAlertsService {
  private readonly logger = new Logger(StaffAlertsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async inboxes(): Promise<string[]> {
    for (const value of [this.config.MODERATION_EMAIL, this.config.CONTACT_EMAIL]) {
      const list = value.split(",").map((e) => e.trim()).filter(Boolean);
      if (list.length) return list;
    }
    const admins = await this.prisma.user.findMany({ where: { roles: { some: { role: "ADMIN" } }, deletedAt: null, isDemo: false }, select: { email: true }, take: 10 });
    return admins.map((a) => a.email);
  }

  /** A listing was submitted (or re-submitted after an edit) and needs review. */
  async listingSubmitted(listing: { id: string; title: string; categoryName: string; city: string | null; businessName: string | null; ownerEmail: string }, edited: boolean): Promise<void> {
    const where = [listing.city, listing.categoryName].filter(Boolean).join(" · ");
    await this.send(
      edited ? `[1StopDesi] Edited listing to review: ${listing.title}` : `[1StopDesi] New listing to review: ${listing.title}`,
      edited ? "An edited listing is waiting for review" : "A new listing is waiting for review",
      `${listing.title}\n${where}\nBusiness: ${listing.businessName ?? "—"}\nOwner: ${listing.ownerEmail}\n\nIt stays hidden from the public until you approve it.`,
    );
  }

  /** A business created its profile and is waiting to be verified. */
  async providerSubmitted(provider: { businessName: string; city: string | null; ownerEmail: string; phone: string | null }): Promise<void> {
    await this.send(
      `[1StopDesi] New business to verify: ${provider.businessName}`,
      "A new business profile is waiting for review",
      `${provider.businessName}${provider.city ? ` · ${provider.city}` : ""}\nOwner: ${provider.ownerEmail}${provider.phone ? `\nPhone: ${provider.phone}` : ""}\n\nCheck the details, then approve or reject it in the admin dashboard.`,
    );
  }

  private async send(subject: string, heading: string, body: string): Promise<void> {
    try {
      const web = this.config.WEB_URL.replace(/\/$/, "");
      const to = await this.inboxes();
      await Promise.all(
        to.map((addr) =>
          this.email
            .send({ to: addr, subject, text: `${body}\n\nReview queue: ${web}/admin`, html: emailLayout({ heading, body, cta: { label: "Open the review queue", url: `${web}/admin` } }) })
            .catch((err: unknown) => this.logger.warn({ err }, "Staff alert email failed")),
        ),
      );
    } catch (err) {
      this.logger.warn({ err }, "Staff alert failed");
    }
  }
}
