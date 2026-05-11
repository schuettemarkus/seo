-- Row Level Security Policies
-- All tables use agency_id for tenant isolation.
-- Users can only access data belonging to their agency.

-- Helper function: get current user's agency_id from the users table
CREATE OR REPLACE FUNCTION public.get_user_agency_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
AS $$
  SELECT agency_id FROM public.users WHERE auth_id = auth.uid() LIMIT 1;
$$;

-- Helper function: check if current user is a super_admin
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (SELECT 1 FROM public.super_admins WHERE auth_id = auth.uid());
$$;

-- ═══════ AGENCIES ═══════
ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own agency"
  ON public.agencies FOR SELECT
  USING (id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "Only super admins can insert agencies"
  ON public.agencies FOR INSERT
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Agency owners can update their agency"
  ON public.agencies FOR UPDATE
  USING (id = public.get_user_agency_id())
  WITH CHECK (id = public.get_user_agency_id());

-- ═══════ USERS ═══════
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view users in their agency"
  ON public.users FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "Users can update their own profile"
  ON public.users FOR UPDATE
  USING (auth_id = auth.uid())
  WITH CHECK (auth_id = auth.uid());

CREATE POLICY "Agency admins can insert users"
  ON public.users FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

-- ═══════ CLIENTS ═══════
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view clients in their agency"
  ON public.clients FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "Users can insert clients in their agency"
  ON public.clients FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

CREATE POLICY "Users can update clients in their agency"
  ON public.clients FOR UPDATE
  USING (agency_id = public.get_user_agency_id())
  WITH CHECK (agency_id = public.get_user_agency_id());

CREATE POLICY "Users can soft-delete clients in their agency"
  ON public.clients FOR DELETE
  USING (agency_id = public.get_user_agency_id());

-- ═══════ DATA_SOURCES ═══════
ALTER TABLE public.data_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view data sources in their agency"
  ON public.data_sources FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "Users can manage data sources in their agency"
  ON public.data_sources FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

CREATE POLICY "Users can update data sources in their agency"
  ON public.data_sources FOR UPDATE
  USING (agency_id = public.get_user_agency_id());

-- ═══════ DATA_PULLS ═══════
ALTER TABLE public.data_pulls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view data pulls in their agency"
  ON public.data_pulls FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "System can insert data pulls"
  ON public.data_pulls FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

-- ═══════ DATA_SNAPSHOTS ═══════
ALTER TABLE public.data_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view snapshots in their agency"
  ON public.data_snapshots FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "System can insert snapshots"
  ON public.data_snapshots FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

-- ═══════ INSIGHTS ═══════
ALTER TABLE public.insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view insights in their agency"
  ON public.insights FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "Users can insert insights in their agency"
  ON public.insights FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

CREATE POLICY "Users can update insights in their agency"
  ON public.insights FOR UPDATE
  USING (agency_id = public.get_user_agency_id());

-- ═══════ AI_REFERRER_HITS ═══════
ALTER TABLE public.ai_referrer_hits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view AI referrer hits in their agency"
  ON public.ai_referrer_hits FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "System can insert AI referrer hits"
  ON public.ai_referrer_hits FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

-- ═══════ AI_BOT_HITS ═══════
ALTER TABLE public.ai_bot_hits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view AI bot hits in their agency"
  ON public.ai_bot_hits FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "System can insert AI bot hits"
  ON public.ai_bot_hits FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

-- ═══════ GEO_SCORES ═══════
ALTER TABLE public.geo_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view geo scores in their agency"
  ON public.geo_scores FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "System can insert geo scores"
  ON public.geo_scores FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

-- ═══════ AI_SIMULATIONS ═══════
ALTER TABLE public.ai_simulations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view AI simulations in their agency"
  ON public.ai_simulations FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "System can insert AI simulations"
  ON public.ai_simulations FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

-- ═══════ ALGO_UPDATES ═══════
-- Global table — readable by all authenticated users, writable by super admins only
ALTER TABLE public.algo_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated users can view algo updates"
  ON public.algo_updates FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Only super admins can manage algo updates"
  ON public.algo_updates FOR INSERT
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Only super admins can update algo updates"
  ON public.algo_updates FOR UPDATE
  USING (public.is_super_admin());

-- ═══════ DIGESTS ═══════
ALTER TABLE public.digests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view digests in their agency"
  ON public.digests FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "System can insert digests"
  ON public.digests FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

-- ═══════ AUDIT_LOG ═══════
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view audit log in their agency"
  ON public.audit_log FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "System can insert audit log entries"
  ON public.audit_log FOR INSERT
  WITH CHECK (true);

-- ═══════ BUDGET_STATE ═══════
ALTER TABLE public.budget_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only super admins can view budget state"
  ON public.budget_state FOR SELECT
  USING (public.is_super_admin());

CREATE POLICY "System can manage budget state"
  ON public.budget_state FOR ALL
  USING (true);

-- ═══════ SUPER_ADMINS ═══════
-- No RLS needed — set via direct DB only, queried server-side via service_role
ALTER TABLE public.super_admins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins can view themselves"
  ON public.super_admins FOR SELECT
  USING (auth_id = auth.uid());

-- ═══════ SUPER_ADMIN_LOG ═══════
ALTER TABLE public.super_admin_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only super admins can view super admin log"
  ON public.super_admin_log FOR SELECT
  USING (public.is_super_admin());

CREATE POLICY "System can insert super admin log entries"
  ON public.super_admin_log FOR INSERT
  WITH CHECK (true);

-- ═══════ INVITATIONS ═══════
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view invitations in their agency"
  ON public.invitations FOR SELECT
  USING (agency_id = public.get_user_agency_id() OR public.is_super_admin());

CREATE POLICY "Users can create invitations in their agency"
  ON public.invitations FOR INSERT
  WITH CHECK (agency_id = public.get_user_agency_id());

CREATE POLICY "Users can update invitations in their agency"
  ON public.invitations FOR UPDATE
  USING (agency_id = public.get_user_agency_id());
