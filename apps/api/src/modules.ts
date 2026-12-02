// Domain modules of the modular monolith. Each owns its controllers and services.
import { Module } from "@nestjs/common";
import { AdminController, ReportsController } from "./admin/admin.controller";
import { AdminService } from "./admin/admin.service";
import {
  EventRegistrationsController,
  FavoritesController,
  InquiriesController,
  JobApplicationsController,
} from "./engagement/engagement.controller";
import { EngagementService } from "./engagement/engagement.service";
import { ListingsController } from "./listings/listings.controller";
import { ListingsService } from "./listings/listings.service";
import { ProvidersController } from "./providers/providers.controller";
import { ProvidersService } from "./providers/providers.service";
import { AlertsController } from "./alerts/alerts.controller";
import { AlertsService } from "./alerts/alerts.service";
import { ClaimsController } from "./claims/claims.controller";
import { ClaimsService } from "./claims/claims.service";
import { AccountService } from "./users/account.service";
import { MeController } from "./users/me.controller";
import { DashboardService } from "./users/dashboard.service";
import { ContactController } from "./contact/contact.controller";
import { ContactService } from "./contact/contact.service";

@Module({ controllers: [ListingsController], providers: [ListingsService], exports: [ListingsService] })
export class ListingsModule {}

@Module({
  controllers: [InquiriesController, EventRegistrationsController, JobApplicationsController, FavoritesController],
  providers: [EngagementService],
  exports: [EngagementService],
})
export class EngagementModule {}

@Module({ imports: [ListingsModule, EngagementModule], controllers: [MeController], providers: [AccountService, DashboardService] })
export class UsersModule {}

@Module({ imports: [ListingsModule], controllers: [ProvidersController], providers: [ProvidersService] })
export class ProvidersModule {}

@Module({ controllers: [ClaimsController], providers: [ClaimsService], exports: [ClaimsService] })
export class ClaimsModule {}

@Module({ controllers: [AlertsController], providers: [AlertsService], exports: [AlertsService] })
export class AlertsModule {}

@Module({ controllers: [ContactController], providers: [ContactService], exports: [ContactService] })
export class ContactModule {}

@Module({ imports: [ClaimsModule, AlertsModule, ContactModule], controllers: [AdminController, ReportsController], providers: [AdminService] })
export class AdminModule {}
