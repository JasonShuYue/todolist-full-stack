import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/postgres-lab.prisma",
  migrations: {
    path: "prisma/postgres-lab-migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});