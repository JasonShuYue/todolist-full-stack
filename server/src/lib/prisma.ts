import "dotenv/config";
import { Prisma } from "@prisma/client";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const databaseUrl = process.env.DATABASE_URL || "file:./dev.db";
const isPostgres = /^postgres(ql)?:\/\//.test(databaseUrl);

async function createPrismaClient(): Promise<PrismaClient> {
  if (isPostgres) {
    // 演练期间两份 schema 的模型一致，共用 SQLite Client 的查询类型。
    // 按需加载独立 Client，让现有 SQLite 构建和部署无需生成 PostgreSQL Client。
    const clientPath = "../../node_modules/.prisma/postgres-app-client/index.js";
    const { PrismaClient: PostgresPrismaClient } = await import(clientPath) as
      typeof import("@prisma/client");
    const { PrismaPg } = await import("@prisma/adapter-pg");
    return new PostgresPrismaClient({
      adapter: new PrismaPg({ connectionString: databaseUrl }),
    });
  }

  return new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: databaseUrl }),
  });
}

export const prisma = await createPrismaClient();

export function isRecordNotFoundError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}
