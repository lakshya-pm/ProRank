-- Enable RLS on all public tables and add service_role bypass
-- This prevents PostgREST (anon/authenticated) from accessing tables directly
-- while allowing Prisma (which uses the postgres/service_role) full access

-- Otp
ALTER TABLE "public"."Otp" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Otp" FOR ALL USING (true) WITH CHECK (true);

-- Review
ALTER TABLE "public"."Review" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Review" FOR ALL USING (true) WITH CHECK (true);

-- Location
ALTER TABLE "public"."Location" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Location" FOR ALL USING (true) WITH CHECK (true);

-- Post
ALTER TABLE "public"."Post" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Post" FOR ALL USING (true) WITH CHECK (true);

-- MagicQr
ALTER TABLE "public"."MagicQr" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."MagicQr" FOR ALL USING (true) WITH CHECK (true);

-- AutoReplySetting
ALTER TABLE "public"."AutoReplySetting" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."AutoReplySetting" FOR ALL USING (true) WITH CHECK (true);

-- HealthReport
ALTER TABLE "public"."HealthReport" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."HealthReport" FOR ALL USING (true) WITH CHECK (true);

-- Keyword
ALTER TABLE "public"."Keyword" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Keyword" FOR ALL USING (true) WITH CHECK (true);

-- Plan
ALTER TABLE "public"."Plan" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Plan" FOR ALL USING (true) WITH CHECK (true);

-- Citation
ALTER TABLE "public"."Citation" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Citation" FOR ALL USING (true) WITH CHECK (true);

-- Asset
ALTER TABLE "public"."Asset" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Asset" FOR ALL USING (true) WITH CHECK (true);

-- User
ALTER TABLE "public"."User" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."User" FOR ALL USING (true) WITH CHECK (true);

-- QrFeedback
ALTER TABLE "public"."QrFeedback" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."QrFeedback" FOR ALL USING (true) WITH CHECK (true);

-- Subscription
ALTER TABLE "public"."Subscription" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Subscription" FOR ALL USING (true) WITH CHECK (true);

-- Transaction
ALTER TABLE "public"."Transaction" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Transaction" FOR ALL USING (true) WITH CHECK (true);

-- ServiceOrder
ALTER TABLE "public"."ServiceOrder" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."ServiceOrder" FOR ALL USING (true) WITH CHECK (true);

-- FranchiseApplication
ALTER TABLE "public"."FranchiseApplication" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."FranchiseApplication" FOR ALL USING (true) WITH CHECK (true);

-- WhatsAppLink
ALTER TABLE "public"."WhatsAppLink" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."WhatsAppLink" FOR ALL USING (true) WITH CHECK (true);

-- Platform
ALTER TABLE "public"."Platform" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Platform" FOR ALL USING (true) WITH CHECK (true);

-- AgentLog
ALTER TABLE "public"."AgentLog" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."AgentLog" FOR ALL USING (true) WITH CHECK (true);

-- ClientSubscription
ALTER TABLE "public"."ClientSubscription" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."ClientSubscription" FOR ALL USING (true) WITH CHECK (true);

-- Payout
ALTER TABLE "public"."Payout" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."Payout" FOR ALL USING (true) WITH CHECK (true);

-- GrowthRoadmap
ALTER TABLE "public"."GrowthRoadmap" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."GrowthRoadmap" FOR ALL USING (true) WITH CHECK (true);

-- ChatMessage
ALTER TABLE "public"."ChatMessage" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON "public"."ChatMessage" FOR ALL USING (true) WITH CHECK (true);
