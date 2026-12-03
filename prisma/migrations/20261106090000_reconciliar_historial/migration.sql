-- CreateEnum
CREATE TYPE "public"."DayOfWeek" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');

-- AlterEnum
BEGIN;
CREATE TYPE "public"."Frequency_new" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY');
ALTER TABLE "public"."RecurringTransaction" ALTER COLUMN "frequency" DROP DEFAULT;
ALTER TABLE "public"."RecurringTransaction" ALTER COLUMN "frequency" TYPE "public"."Frequency_new" USING ("frequency"::text::"public"."Frequency_new");
ALTER TYPE "public"."Frequency" RENAME TO "Frequency_old";
ALTER TYPE "public"."Frequency_new" RENAME TO "Frequency";
DROP TYPE "public"."Frequency_old";
ALTER TABLE "public"."RecurringTransaction" ALTER COLUMN "frequency" SET DEFAULT 'MONTHLY';
COMMIT;

-- AlterTable
ALTER TABLE "public"."RecurringTransaction" ADD COLUMN     "dayOfWeek" "public"."DayOfWeek",
ADD COLUMN     "lastRunAt" TIMESTAMP(3),
ADD COLUMN     "nextRunAt" TIMESTAMP(3),
ADD COLUMN     "time" TEXT,
ALTER COLUMN "dayOfMonth" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Account_userId_type_idx" ON "public"."Account"("userId" ASC, "type" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "Budget_userId_categoryId_year_month_key" ON "public"."Budget"("userId" ASC, "categoryId" ASC, "year" ASC, "month" ASC);

-- CreateIndex
CREATE INDEX "Category_userId_type_idx" ON "public"."Category"("userId" ASC, "type" ASC);

-- CreateIndex
CREATE INDEX "RecurringTransaction_accountId_idx" ON "public"."RecurringTransaction"("accountId" ASC);

-- CreateIndex
CREATE INDEX "RecurringTransaction_categoryId_idx" ON "public"."RecurringTransaction"("categoryId" ASC);

-- CreateIndex
CREATE INDEX "RecurringTransaction_isActive_nextRunAt_idx" ON "public"."RecurringTransaction"("isActive" ASC, "nextRunAt" ASC);

-- CreateIndex
CREATE INDEX "RecurringTransaction_userId_idx" ON "public"."RecurringTransaction"("userId" ASC);

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "public"."Session"("expiresAt" ASC);

-- CreateIndex
CREATE INDEX "Session_token_idx" ON "public"."Session"("token" ASC);

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "public"."Session"("userId" ASC);

-- CreateIndex
CREATE INDEX "Transaction_accountId_date_idx" ON "public"."Transaction"("accountId" ASC, "date" ASC);

-- CreateIndex
CREATE INDEX "Transaction_categoryId_date_idx" ON "public"."Transaction"("categoryId" ASC, "date" ASC);

-- CreateIndex
CREATE INDEX "Transaction_recurringTransactionId_idx" ON "public"."Transaction"("recurringTransactionId" ASC);

-- CreateIndex
CREATE INDEX "Transaction_userId_categoryId_date_idx" ON "public"."Transaction"("userId" ASC, "categoryId" ASC, "date" ASC);

-- CreateIndex
CREATE INDEX "Transaction_userId_date_idx" ON "public"."Transaction"("userId" ASC, "date" ASC);

-- CreateIndex
CREATE INDEX "Transaction_userId_type_date_idx" ON "public"."Transaction"("userId" ASC, "type" ASC, "date" ASC);
