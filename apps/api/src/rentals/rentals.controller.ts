import { Controller, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Patch, Post, Put, Query, Res, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import {
  rentalDecisionSchema,
  rentalItemSchema,
  rentalPackageSchema,
  rentalRequestSchema,
  rentalSettingsSchema,
  type RentalDecisionInput,
  type RentalItemInput,
  type RentalPackageInput,
  type RentalRequestInput,
  type RentalSettingsInput,
} from "@desiconnect/contracts";
import type { AuthUser } from "../auth/auth.types";
import { CurrentUser, Public } from "../auth/decorators";
import { ApiZodBody, ZodBody } from "../common/zod";
import { StorageModule } from "../storage/storage.service";
import { RentalsService } from "./rentals.service";

const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const photoUpload = FileInterceptor("photo", { limits: { fileSize: PHOTO_MAX_BYTES, files: 1 } });

@ApiTags("rentals")
@ApiBearerAuth()
@Controller()
export class RentalsController {
  constructor(private readonly rentals: RentalsService) {}

  // ---------------------------------------------------------------- public shop

  @Public()
  @Get("rentals")
  @ApiOperation({ summary: "Party Rentals: open shops and items in a market; pass start/end (YYYY-MM-DD) to see what's free" })
  browse(@Query("market") market?: string, @Query("category") category?: string, @Query("q") q?: string, @Query("start") start?: string, @Query("end") end?: string) {
    return this.rentals.browse({ market, category, q, start, end });
  }

  @Public()
  @Get("rentals/shops/:providerId")
  @ApiOperation({ summary: "One rental shop with its items and packages" })
  shop(@Param("providerId", ParseUUIDPipe) providerId: string, @Query("start") start?: string, @Query("end") end?: string) {
    return this.rentals.shop(providerId, { start, end });
  }

  @Public()
  @Get("rentals/items/:id/photo")
  @ApiOperation({ summary: "Item photo" })
  async photo(@Param("id", ParseUUIDPipe) id: string, @Res() res: Response) {
    const { buffer, mime } = await this.rentals.photo(id);
    res.setHeader("Content-Type", mime);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(buffer);
  }

  // ---------------------------------------------------------------- customer

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("rentals/requests")
  @ApiOperation({ summary: "Request items from one shop for your dates; the shop confirms and arranges payment" })
  @ApiZodBody(rentalRequestSchema)
  request(@CurrentUser() user: AuthUser, @ZodBody(rentalRequestSchema) body: RentalRequestInput) {
    return this.rentals.request(user, body);
  }

  @Get("me/rental-requests")
  @ApiOperation({ summary: "My rental requests" })
  mine(@CurrentUser() user: AuthUser) {
    return this.rentals.mine(user);
  }

  @Patch("rental-requests/:id")
  @ApiOperation({ summary: "Customer: cancel. Shop: confirm, decline, complete or cancel." })
  @ApiZodBody(rentalDecisionSchema)
  decide(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @ZodBody(rentalDecisionSchema) body: RentalDecisionInput) {
    return this.rentals.decide(user, id, body);
  }

  // ---------------------------------------------------------------- seller

  @Get("provider/rentals")
  @ApiOperation({ summary: "My rental shop: settings, all items and packages (including hidden ones)" })
  myShop(@CurrentUser() user: AuthUser) {
    return this.rentals.myShop(user);
  }

  @Put("provider/rentals/settings")
  @ApiOperation({ summary: "Open or close the shop; pickup, delivery fee, minimum order, notice" })
  @ApiZodBody(rentalSettingsSchema)
  saveSettings(@CurrentUser() user: AuthUser, @ZodBody(rentalSettingsSchema) body: RentalSettingsInput) {
    return this.rentals.saveSettings(user, body);
  }

  @Post("provider/rentals/items")
  @ApiOperation({ summary: "Add an item. Multipart: photo (PNG/JPG/WebP ≤ 5 MB) plus the item fields" })
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(photoUpload)
  createItem(@CurrentUser() user: AuthUser, @ZodBody(rentalItemSchema) body: RentalItemInput, @UploadedFile() file?: Express.Multer.File) {
    return this.rentals.createItem(user, body, file);
  }

  @Patch("provider/rentals/items/:id")
  @ApiOperation({ summary: "Edit an item (send a new photo to replace it)" })
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(photoUpload)
  updateItem(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @ZodBody(rentalItemSchema) body: RentalItemInput, @UploadedFile() file?: Express.Multer.File) {
    return this.rentals.updateItem(user, id, body, file);
  }

  @Delete("provider/rentals/items/:id")
  @HttpCode(200)
  @ApiOperation({ summary: "Delete an item (hidden instead when requests or packages use it)" })
  deleteItem(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.rentals.deleteItem(user, id);
  }

  @Post("provider/rentals/packages")
  @ApiOperation({ summary: "Add a package (bundle of your items at one price)" })
  @ApiZodBody(rentalPackageSchema)
  createPackage(@CurrentUser() user: AuthUser, @ZodBody(rentalPackageSchema) body: RentalPackageInput) {
    return this.rentals.createPackage(user, body);
  }

  @Put("provider/rentals/packages/:id")
  @ApiOperation({ summary: "Edit a package" })
  @ApiZodBody(rentalPackageSchema)
  updatePackage(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @ZodBody(rentalPackageSchema) body: RentalPackageInput) {
    return this.rentals.updatePackage(user, id, body);
  }

  @Delete("provider/rentals/packages/:id")
  @HttpCode(200)
  @ApiOperation({ summary: "Delete a package (hidden instead when requests use it)" })
  deletePackage(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.rentals.deletePackage(user, id);
  }

  @Get("provider/rentals/requests")
  @ApiOperation({ summary: "Rental requests for my shop" })
  sellerRequests(@CurrentUser() user: AuthUser) {
    return this.rentals.forSeller(user);
  }
}

@Module({
  imports: [StorageModule],
  controllers: [RentalsController],
  providers: [RentalsService],
})
export class RentalsModule {}
