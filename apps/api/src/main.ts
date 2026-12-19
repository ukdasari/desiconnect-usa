import "./load-env";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule } from "@nestjs/swagger";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module";
import { buildOpenApi, configureApp } from "./bootstrap";
import { loadEnv } from "./config/env";

async function bootstrap() {
  const env = loadEnv();
  // rawBody: Stripe webhooks are verified against the exact bytes received.
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
  app.useLogger(app.get(Logger));
  configureApp(app, env);
  const docs = env.NODE_ENV !== "production" || env.API_DOCS;
  if (docs) SwaggerModule.setup("api/docs", app, buildOpenApi(app), { jsonDocumentUrl: "api/docs/openapi.json" });
  await app.listen(env.API_PORT, "0.0.0.0");
  app.get(Logger).log(`1StopDesi API listening on :${env.API_PORT}${docs ? " (docs at /api/docs)" : ""}`);
}

void bootstrap();
