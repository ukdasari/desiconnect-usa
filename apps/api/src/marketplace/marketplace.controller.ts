import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Patch, Post, Put, Query, Res, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import { MARKET_MAX_PHOTOS, marketMessageSchema, marketPostSchema, marketStatusSchema, type MarketMessageInput, type MarketPostInput } from "@desiconnect/contracts";
import type { AuthUser } from "../auth/auth.types";
import { CurrentUser, Public } from "../auth/decorators";
import { ApiZodBody, ZodBody } from "../common/zod";
import { StorageModule } from "../storage/storage.service";
import { MarketplaceService } from "./marketplace.service";

const photosUpload = FilesInterceptor("photos", MARKET_MAX_PHOTOS, { limits: { fileSize: 6 * 1024 * 1024, files: MARKET_MAX_PHOTOS } });
const removeIds = (v: unknown): string[] => (Array.isArray(v) ? v : typeof v === "string" && v ? v.split(",") : []).filter((x): x is string => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x));

@ApiTags("marketplace")
@ApiBearerAuth()
@Controller()
export class MarketplaceController {
  constructor(private readonly market: MarketplaceService) {}

  @Public()
  @Get("marketplace")
  @ApiOperation({ summary: "Browse buy, sell & free posts in a city" })
  browse(@Query() q: Record<string, string | undefined>, @CurrentUser() user?: AuthUser) {
    return this.market.browse({ market: q.market, category: q.category, q: q.q, free: q.free === "1" || q.free === "true", page: Number(q.page) || 1 }, user);
  }

  @Public()
  @Get("marketplace/posts/:id")
  get(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user?: AuthUser) {
    return this.market.get(id, user);
  }

  @Public()
  @Get("marketplace/photos/:id")
  async photo(@Param("id", ParseUUIDPipe) id: string, @Res() res: Response) {
    const { buffer, mime } = await this.market.photo(id);
    res.setHeader("Content-Type", mime);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(buffer);
  }

  @Get("me/marketplace/posts")
  mine(@CurrentUser() user: AuthUser) {
    return this.market.mine(user);
  }

  @Post("marketplace/posts")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseInterceptors(photosUpload)
  @ApiConsumes("multipart/form-data")
  create(@CurrentUser() user: AuthUser, @ZodBody(marketPostSchema) body: MarketPostInput, @UploadedFiles() files: Express.Multer.File[] = []) {
    return this.market.create(user, body, files);
  }

  @Patch("marketplace/posts/:id")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(photosUpload)
  @ApiConsumes("multipart/form-data")
  update(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @ZodBody(marketPostSchema) body: MarketPostInput, @UploadedFiles() files: Express.Multer.File[] = [], @Body("removePhotoIds") remove?: unknown) {
    return this.market.update(user, id, body, files, removeIds(remove));
  }

  @Put("marketplace/posts/:id/status")
  @ApiZodBody(marketStatusSchema)
  status(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @ZodBody(marketStatusSchema) body: { status: "ACTIVE" | "SOLD" }) {
    return this.market.setStatus(user, id, body.status);
  }

  @Delete("marketplace/posts/:id")
  @HttpCode(200)
  remove(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.market.remove(user, id);
  }

  @Post("marketplace/posts/:id/messages")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiZodBody(marketMessageSchema)
  contact(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @ZodBody(marketMessageSchema) body: MarketMessageInput) {
    return this.market.contact(user, id, body.body);
  }

  @Get("me/marketplace/threads")
  threads(@CurrentUser() user: AuthUser) {
    return this.market.threads(user);
  }

  @Get("me/marketplace/threads/:id")
  thread(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.market.thread(user, id);
  }

  @Post("me/marketplace/threads/:id/messages")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiZodBody(marketMessageSchema)
  reply(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @ZodBody(marketMessageSchema) body: MarketMessageInput) {
    return this.market.reply(user, id, body.body);
  }
}

@Module({ imports: [StorageModule], controllers: [MarketplaceController], providers: [MarketplaceService] })
export class MarketplaceModule {}
