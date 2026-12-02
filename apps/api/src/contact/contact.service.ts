import { Inject, Injectable, Logger } from "@nestjs/common";
import { CONTACT_TOPICS, type ContactMessageDto, type ContactMessageInput, type ContactTopic } from "@desiconnect/contracts";
import { APP_CONFIG, type AppConfig } from "../config/config.module";
import { PrismaService } from "../common/prisma.service";
import { notFound } from "../common/errors";
import { EmailService } from "../notifications/email.service";
import { emailLayout } from "../notifications/email-layout";

/** Short reference people can quote back, e.g. "C-7F3A2C1B". */
export const contactRef = (id: string) => `C-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Saves the message, emails the team and sends the sender a confirmation with a reference number. */
  async submit(input: ContactMessageInput, userId: string | null): Promise<{ reference: string }> {
    // Honeypot filled in: a bot. Answer like a success so it learns nothing.
    if (input.website) return { reference: contactRef("00000000") };
    const msg = await this.prisma.contactMessage.create({
      data: { userId, name: input.name, email: input.email, phone: input.phone ?? null, topic: input.topic, message: input.message },
    });
    const reference = contactRef(msg.id);
    const topic = CONTACT_TOPICS[input.topic as ContactTopic];
    const web = this.config.WEB_URL.replace(/\/$/, "");

    const staff = await this.staffInboxes();
    const staffText = `${topic}\n\nFrom: ${input.name} <${input.email}>${input.phone ? `\nPhone: ${input.phone}` : ""}\nReference: ${reference}\n\n${input.message}`;
    await Promise.all(
      staff.map((to) =>
        this.email
          .send({
            to,
            subject: `[1StopDesi contact] ${topic}: ${input.name}`,
            text: `${staffText}\n\nAll messages: ${web}/admin`,
            html: emailLayout({ heading: `New message: ${topic}`, reference: `Ref. ${reference}`, body: staffText, cta: { label: "Open the admin dashboard", url: `${web}/admin` } }),
          })
          .catch((err: unknown) => this.logger.warn({ err }, "Staff contact email failed")),
      ),
    );
    await this.email
      .send({
        to: input.email,
        subject: `We got your message (${reference})`,
        text: `Namaste ${input.name.split(" ")[0]},\n\nThanks for writing to 1StopDesi. We usually reply within 2 business days.\n\nYour reference: ${reference}\nTopic: ${topic}\n\nYour message:\n${input.message}`,
        html: emailLayout({
          heading: "Thanks, we got your message",
          reference: `Ref. ${reference}`,
          body: `Namaste ${input.name.split(" ")[0]},\n\nThanks for writing to 1StopDesi. We usually reply within 2 business days. Quote ${reference} if you write again.\n\nTopic: ${topic}\n\nYour message:\n${input.message}`,
          cta: { label: "Browse 1StopDesi", url: web },
        }),
      })
      .catch((err: unknown) => this.logger.warn({ err }, "Contact confirmation email failed"));
    return { reference };
  }

  private async staffInboxes(): Promise<string[]> {
    const configured = this.config.CONTACT_EMAIL.split(",").map((e) => e.trim()).filter(Boolean);
    if (configured.length) return configured;
    const admins = await this.prisma.user.findMany({ where: { roles: { some: { role: "ADMIN" } }, deletedAt: null, isDemo: false }, select: { email: true }, take: 10 });
    return admins.map((a) => a.email);
  }

  async list(status: "NEW" | "RESOLVED" | "ALL"): Promise<ContactMessageDto[]> {
    const rows = await this.prisma.contactMessage.findMany({
      where: status === "ALL" ? {} : { status },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return rows.map((r) => ({ id: r.id, name: r.name, email: r.email, phone: r.phone, topic: r.topic, message: r.message, status: r.status, createdAt: r.createdAt.toISOString() }));
  }

  async setStatus(id: string, status: "NEW" | "RESOLVED"): Promise<{ id: string; status: string }> {
    const found = await this.prisma.contactMessage.findUnique({ where: { id } });
    if (!found) throw notFound("Message");
    await this.prisma.contactMessage.update({ where: { id }, data: { status, handledAt: status === "RESOLVED" ? new Date() : null } });
    return { id, status };
  }
}
