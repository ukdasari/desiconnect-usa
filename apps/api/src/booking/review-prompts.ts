import { timingSafeEqual } from "node:crypto";
import { Body, Controller, Headers, HttpCode, Inject, Injectable, Logger, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Public } from "../auth/decorators";
import { forbidden } from "../common/errors";
import { PrismaService } from "../common/prisma.service";
import { APP_CONFIG, type AppConfig } from "../config/config.module";
import { emailLayout } from "../notifications/email-layout";
import { NotificationsService } from "../notifications/notifications.service";

const DAY = 86_400_000;

/**
 * Asks customers for a review once: 3 days after a business replied to their request, or 1 day after a booking
 * was marked completed. Skips anyone who already reviewed that listing. Safe to run repeatedly.
 */
@Injectable()
export class ReviewPromptsService {
  private readonly logger = new Logger(ReviewPromptsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async run(): Promise<{ sent: number }> {
    const now = Date.now();
    const listing = { select: { id: true, slug: true, title: true, status: true, deletedAt: true, isDemo: true } } as const;
    const [inquiries, appointments] = await Promise.all([
      this.prisma.inquiry.findMany({
        where: { status: { in: ["RESPONDED", "CLOSED"] }, respondedAt: { lte: new Date(now - 3 * DAY), gte: new Date(now - 30 * DAY) }, reviewPromptedAt: null, requester: { deletedAt: null } },
        select: { id: true, requesterId: true, listing },
        take: 500,
      }),
      this.prisma.appointment.findMany({
        where: { status: "COMPLETED", updatedAt: { lte: new Date(now - DAY), gte: new Date(now - 30 * DAY) }, reviewPromptedAt: null, listingId: { not: null }, requester: { deletedAt: null } },
        select: { id: true, requesterId: true, listing },
        take: 500,
      }),
    ]);
    const asked = new Set<string>();
    let sent = 0;
    const web = this.config.WEB_URL.replace(/\/$/, "");
    for (const item of [...inquiries.map((i) => ({ ...i, kind: "inquiry" as const })), ...appointments.map((a) => ({ ...a, kind: "appointment" as const }))]) {
      const l = item.listing;
      const key = `${item.requesterId}:${l?.id}`;
      const mark = () =>
        item.kind === "inquiry"
          ? this.prisma.inquiry.update({ where: { id: item.id }, data: { reviewPromptedAt: new Date() } })
          : this.prisma.appointment.update({ where: { id: item.id }, data: { reviewPromptedAt: new Date() } });
      if (!l || l.status !== "PUBLISHED" || l.deletedAt || l.isDemo || asked.has(key)) {
        await mark();
        continue;
      }
      const reviewed = await this.prisma.review.findUnique({ where: { listingId_authorId: { listingId: l.id, authorId: item.requesterId } } });
      if (!reviewed) {
        const url = `${web}/listings/${l.slug}?review=1#write-review`;
        const body = `How did it go with “${l.title}”? A short, honest review helps other families in the community choose well. It takes a minute.`;
        await this.notifications.notify({
          userId: item.requesterId,
          eventType: "review.request",
          title: `How was “${l.title}”?`,
          body,
          payload: { listingId: l.id },
          email: {
            subject: `How was ${l.title}?`,
            text: `${body}\n\nWrite a review: ${url}`,
            html: emailLayout({ heading: `How was “${l.title}”?`, body, cta: { label: "Write a review", url }, footer: "We ask once per business. Reviews are checked before they appear." }),
          },
        });
        sent++;
      }
      asked.add(key);
      await mark();
    }
    if (sent) this.logger.log({ sent }, "Review requests sent");
    return { sent };
  }
}

@ApiTags("internal")
@Controller("internal")
export class ReviewPromptsController {
  constructor(
    private readonly prompts: ReviewPromptsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Called daily by Cloud Scheduler with the x-internal-key header. */
  @Public()
  @Post("review-prompts")
  @HttpCode(200)
  @ApiOperation({ summary: "Send due review requests (scheduler only; needs x-internal-key)" })
  run(@Headers("x-internal-key") key?: string, @Body() _body?: unknown) {
    const expected = this.config.INTERNAL_API_KEY;
    if (!expected || !key || key.length !== expected.length || !timingSafeEqual(Buffer.from(key), Buffer.from(expected))) throw forbidden();
    return this.prompts.run();
  }
}
