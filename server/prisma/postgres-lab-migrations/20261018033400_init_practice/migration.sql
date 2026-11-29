-- CreateTable
CREATE TABLE "practice_todos" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "practice_todos_pkey" PRIMARY KEY ("id")
);
