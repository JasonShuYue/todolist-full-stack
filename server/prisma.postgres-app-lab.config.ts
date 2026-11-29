import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/postgres-app-lab.prisma",
  migrations: {
    path: "prisma/postgres-app-lab-migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});