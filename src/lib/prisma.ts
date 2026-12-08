import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatabaseUrl(): string | undefined {
  const envUrl = process.env.DATABASE_URL;

  // Use external Postgres / MySQL / remote DB directly when configured
  if (
    envUrl &&
    (envUrl.startsWith("postgres://") || envUrl.startsWith("postgresql://"))
  ) {
    return envUrl;
  }

  const bundledDbPath = path.join(process.cwd(), "prisma", "dev.db");

  // Vercel serverless filesystem is read-only; copy SQLite DB to writable /tmp once per instance
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const tmpDbPath = "/tmp/dev.db";
    if (!fs.existsSync(tmpDbPath) && fs.existsSync(bundledDbPath)) {
      fs.copyFileSync(bundledDbPath, tmpDbPath);
    }
    return `file:${tmpDbPath}`;
  }

  // Local dev/start: ensure SQLite always resolves cleanly even if .env wasn't loaded yet
  if (fs.existsSync(bundledDbPath)) {
    return `file:${bundledDbPath.replace(/\\/g, "/")}`;
  }

  return envUrl || "file:./dev.db";
}

const resolvedUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
