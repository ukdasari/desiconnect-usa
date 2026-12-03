import { Controller, Get, Module, Param, ParseUUIDPipe, Patch, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { bookingSettingsSchema, createAppointmentSchema, updateAppointmentSchema, type BookingSettingsInput, type CreateAppointmentInput } from "@desiconnect/contracts";
import type { z } from "zod";
import { CurrentUser, Public } from "../auth/decorators";
import type { AuthUser } from "../auth/auth.types";
import { ApiZodBody, ZodBody } from "../common/zod";
import { BookingService } from "./booking.service";
import { ReviewPromptsController, ReviewPromptsService } from "./review-prompts";

@ApiTags("booking")
@ApiBearerAuth()
@Controller()
export class BookingController {
  constructor(private readonly booking: BookingService) {}

  @Get("provider/booking")
  @ApiOperation({ summary: "My online-booking settings" })
  settings(@CurrentUser() user: AuthUser) {
    return this.booking.settings(user);
  }

  @Put("provider/booking")
  @ApiOperation({ summary: "Turn online booking on or off and set weekly hours (in the business's local time zone)" })
  @ApiZodBody(bookingSettingsSchema)
  save(@CurrentUser() user: AuthUser, @ZodBody(bookingSettingsSchema) body: BookingSettingsInput) {
    return this.booking.saveSettings(user, body);
  }

  @Public()
  @Get("listings/:id/slots")
  @ApiOperation({ summary: "Open booking times for a listing, grouped by day" })
  slots(@Param("id", ParseUUIDPipe) id: string, @Query("days") days?: string) {
    return this.booking.slots(id, Math.max(1, Math.min(Number(days) || 14, 30)));
  }

  @Post("appointments")
  @ApiOperation({ summary: "Request a booking at one of the open times" })
  @ApiZodBody(createAppointmentSchema)
  book(@CurrentUser() user: AuthUser, @ZodBody(createAppointmentSchema) body: CreateAppointmentInput) {
    return this.booking.book(user, body);
  }

  @Get("me/appointments")
  @ApiOperation({ summary: "My bookings" })
  mine(@CurrentUser() user: AuthUser) {
    return this.booking.mine(user);
  }

  @Get("provider/appointments")
  @ApiOperation({ summary: "Bookings for my business (last 30 days and upcoming)" })
  forProvider(@CurrentUser() user: AuthUser) {
    return this.booking.forProvider(user);
  }

  @Patch("appointments/:id")
  @ApiOperation({ summary: "Confirm, complete or decline (business), or cancel (customer)" })
  @ApiZodBody(updateAppointmentSchema)
  update(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @ZodBody(updateAppointmentSchema) body: z.infer<typeof updateAppointmentSchema>) {
    return this.booking.update(user, id, body.status);
  }
}

@Module({ controllers: [BookingController, ReviewPromptsController], providers: [BookingService, ReviewPromptsService] })
export class BookingModule {}
