import { PrismaClient } from "@prisma/client";
import { parseEnv } from "@neon/env";
import neonConfig from "../../neon";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatabaseUrl(): string | undefined {
  if (!process.env.DATABASE_URL) return undefined;
  try {
    const { postgres } = parseEnv(neonConfig, ["DATABASE_URL"]);
    return postgres.databaseUrl;
  } catch {
    return process.env.DATABASE_URL;
  }
}

const datasourceUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasources: { db: { url: datasourceUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
