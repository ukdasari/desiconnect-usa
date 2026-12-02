import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { contactMessageSchema, type ContactMessageInput } from "@desiconnect/contracts";
import { z } from "zod";
import { CurrentUser, Public, Roles } from "../auth/decorators";
import type { AuthUser } from "../auth/auth.types";
import { ApiZodBody, ZodBody } from "../common/zod";
import { ContactService } from "./contact.service";

const statusSchema = z.object({ status: z.enum(["NEW", "RESOLVED"]) });

@ApiTags("contact")
@Controller()
export class ContactController {
  constructor(private readonly contact: ContactService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("contact")
  @HttpCode(201)
  @ApiOperation({ summary: "Send a message to the 1StopDesi team (Contact us form)" })
  @ApiZodBody(contactMessageSchema)
  submit(@ZodBody(contactMessageSchema) body: ContactMessageInput, @CurrentUser() user: AuthUser | null) {
    return this.contact.submit(body, user?.id ?? null);
  }

  @ApiBearerAuth()
  @Roles("ADMIN")
  @Get("admin/contact-messages")
  @ApiOperation({ summary: "Contact us messages (newest first, 100 max)" })
  list(@Query("status") status?: string) {
    return this.contact.list(status === "RESOLVED" || status === "ALL" ? status : "NEW");
  }

  @ApiBearerAuth()
  @Roles("ADMIN")
  @Patch("admin/contact-messages/:id")
  @ApiOperation({ summary: "Mark a contact message resolved (or reopen it)" })
  @ApiZodBody(statusSchema)
  setStatus(@Param("id", ParseUUIDPipe) id: string, @ZodBody(statusSchema) body: z.infer<typeof statusSchema>) {
    return this.contact.setStatus(id, body.status);
  }
}
