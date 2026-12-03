import { Body, Controller, Get, Headers, HttpCode, Module, Param, ParseUUIDPipe, Patch, Post, Req, Res, UploadedFile, UseInterceptors, Query } from "@nestjs/common";
import type { RawBodyRequest } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiExcludeEndpoint, ApiOperation, ApiTags } from "@nestjs/swagger";
import { buyTicketsSchema, featureListingSchema, partnerAdSchema, reviewPartnerAdSchema, type PartnerAdInput } from "@desiconnect/contracts";
import type { Request, Response } from "express";
import { z } from "zod";
import { CurrentUser, Public, Roles } from "../auth/decorators";
import type { AuthUser } from "../auth/auth.types";
import { ApiZodBody, ZodBody } from "../common/zod";
import { PARTNER_LOGO_MAX_BYTES, PartnerAdsService } from "./partner-ads.service";
import { PaymentsService } from "./payments.service";

const testCompleteSchema = z.object({ result: z.enum(["paid", "cancelled"]) });

@ApiTags("payments")
@ApiBearerAuth()
@Controller()
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly partnerAds: PartnerAdsService,
  ) {}

  @Public()
  @Get("payments/prices")
  @ApiOperation({ summary: "Prices, and whether card payments are switched on" })
  prices() {
    return this.payments.prices();
  }

  @Post("payments/featured")
  @ApiOperation({ summary: "Start checkout to feature one of my listings for 30 or 90 days" })
  @ApiZodBody(featureListingSchema)
  feature(@CurrentUser() user: AuthUser, @ZodBody(featureListingSchema) body: z.infer<typeof featureListingSchema>) {
    return this.payments.featureListing(user, body.listingId, body.days);
  }

  @Post("payments/tickets")
  @ApiOperation({ summary: "Start checkout for event tickets" })
  @ApiZodBody(buyTicketsSchema)
  tickets(@CurrentUser() user: AuthUser, @ZodBody(buyTicketsSchema) body: z.infer<typeof buyTicketsSchema>) {
    return this.payments.buyTickets(user, body.listingId, body.quantity);
  }

  @Get("me/payments")
  @ApiOperation({ summary: "My payments" })
  mine(@CurrentUser() user: AuthUser) {
    return this.payments.mine(user);
  }

  @Get("payments/:id")
  @ApiOperation({ summary: "One of my payments (to show the result after checkout)" })
  get(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.payments.get(user, id);
  }

  @Post("payments/:id/test-complete")
  @HttpCode(200)
  @ApiOperation({ summary: "Development only: finish a test checkout" })
  testComplete(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @ZodBody(testCompleteSchema) body: z.infer<typeof testCompleteSchema>) {
    return this.payments.testComplete(user, id, body.result);
  }

  @Public()
  @Post("payments/stripe/webhook")
  @HttpCode(200)
  @ApiExcludeEndpoint()
  webhook(@Req() req: RawBodyRequest<Request>, @Headers("stripe-signature") signature?: string, @Body() _body?: unknown) {
    return this.payments.webhook(req.rawBody, signature);
  }

  // ---------------------------------------------------------------- partner ads

  @Post("partner-ads")
  @ApiOperation({ summary: "Submit a partner ad. Multipart form: logo (PNG/JPG/WebP ≤ 2 MB), name, url, tileColor, months" })
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("logo", { limits: { fileSize: PARTNER_LOGO_MAX_BYTES, files: 1 } }))
  createAd(@CurrentUser() user: AuthUser, @ZodBody(partnerAdSchema) body: PartnerAdInput, @UploadedFile() file?: Express.Multer.File) {
    return this.partnerAds.create(user, body, file);
  }

  @Post("partner-ads/:id/checkout")
  @ApiOperation({ summary: "Pay for my partner ad" })
  payAd(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.payments.payForPartnerAd(user, id);
  }

  @Get("me/partner-ads")
  @ApiOperation({ summary: "My partner ads" })
  myAds(@CurrentUser() user: AuthUser) {
    return this.partnerAds.mine(user);
  }

  @Public()
  @Get("partner-ads")
  @ApiOperation({ summary: "Live partner ads for the panel, optionally for one city (?market=nj)" })
  activeAds(@Query("market") market?: string) {
    return this.partnerAds.active(market || undefined);
  }

  @Public()
  @Get("partner-ads/:id/logo")
  @ApiOperation({ summary: "A partner ad's logo image" })
  async logo(@Param("id", ParseUUIDPipe) id: string, @Res() res: Response) {
    const { buffer, mime } = await this.partnerAds.logo(id);
    res.setHeader("content-type", mime);
    res.setHeader("cache-control", "public, max-age=3600");
    res.setHeader("x-content-type-options", "nosniff");
    res.send(buffer);
  }

  @Roles("ADMIN")
  @Get("admin/partner-ads")
  @ApiOperation({ summary: "Paid partner ads (to review, live, expired)" })
  adminAds() {
    return this.partnerAds.forAdmin();
  }

  @Roles("ADMIN")
  @Patch("admin/partner-ads/:id")
  @ApiOperation({ summary: "Approve or reject a paid partner ad" })
  @ApiZodBody(reviewPartnerAdSchema)
  reviewAd(@Param("id", ParseUUIDPipe) id: string, @ZodBody(reviewPartnerAdSchema) body: z.infer<typeof reviewPartnerAdSchema>) {
    return this.partnerAds.review(id, body.decision, body.note);
  }
}

@Module({ controllers: [PaymentsController], providers: [PaymentsService, PartnerAdsService] })
export class PaymentsModule {}
