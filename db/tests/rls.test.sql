-- RLS Test Suite
-- Tests cross-agency isolation and super-admin access.
-- Run with: psql $SUPABASE_DB_URL -f db/tests/rls.test.sql

-- Setup: Create test data
BEGIN;

-- Create two test agencies
INSERT INTO public.agencies (id, name, plan) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Test Agency A', 'starter'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Test Agency B', 'starter')
ON CONFLICT (id) DO NOTHING;

-- Create test auth users (simulated)
-- Agency A user
INSERT INTO public.users (id, auth_id, agency_id, email, name, role) VALUES
  ('11111111-0000-0000-0000-000000000001', '00000000-aaaa-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'usera@testa.com', 'User A', 'owner')
ON CONFLICT (id) DO NOTHING;

-- Agency B user
INSERT INTO public.users (id, auth_id, agency_id, email, name, role) VALUES
  ('22222222-0000-0000-0000-000000000002', '00000000-bbbb-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000002', 'userb@testb.com', 'User B', 'owner')
ON CONFLICT (id) DO NOTHING;

-- Super admin
INSERT INTO public.super_admins (id, auth_id, email) VALUES
  ('33333333-0000-0000-0000-000000000003', '00000000-cccc-0000-0000-000000000003', 'admin@platform.com')
ON CONFLICT (id) DO NOTHING;

-- Create clients for each agency
INSERT INTO public.clients (id, agency_id, name, domain) VALUES
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Client A1', 'a1.com'),
  ('cccccccc-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'Client A2', 'a2.com'),
  ('dddddddd-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'Client B1', 'b1.com'),
  ('dddddddd-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000002', 'Client B2', 'b2.com')
ON CONFLICT (id) DO NOTHING;

-- Create data sources
INSERT INTO public.data_sources (id, client_id, agency_id, type, status) VALUES
  ('eeeeeeee-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'ga4', 'active'),
  ('eeeeeeee-0000-0000-0000-000000000002', 'dddddddd-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'ga4', 'active')
ON CONFLICT (id) DO NOTHING;

-- Create insights
INSERT INTO public.insights (id, client_id, agency_id, title, source_analyzer) VALUES
  ('ffffffff-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Test Insight A', 'test'),
  ('ffffffff-0000-0000-0000-000000000002', 'dddddddd-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'Test Insight B', 'test')
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- ═══════ TEST: Cross-agency client read (Agency A user should NOT see Agency B clients) ═══════
-- Simulate Agency A user context
SET LOCAL role TO 'authenticated';
SET LOCAL request.jwt.claims TO '{"sub": "00000000-aaaa-0000-0000-000000000001"}';

DO $$
DECLARE
  cross_agency_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO cross_agency_count
  FROM public.clients
  WHERE agency_id = 'bbbbbbbb-0000-0000-0000-000000000002';

  IF cross_agency_count > 0 THEN
    RAISE EXCEPTION 'FAIL: Agency A user can see Agency B clients (found %)', cross_agency_count;
  ELSE
    RAISE NOTICE 'PASS: Cross-agency client read returns 0 rows';
  END IF;
END $$;

-- ═══════ TEST: Cross-agency data_source read ═══════
DO $$
DECLARE
  cross_agency_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO cross_agency_count
  FROM public.data_sources
  WHERE agency_id = 'bbbbbbbb-0000-0000-0000-000000000002';

  IF cross_agency_count > 0 THEN
    RAISE EXCEPTION 'FAIL: Agency A user can see Agency B data sources (found %)', cross_agency_count;
  ELSE
    RAISE NOTICE 'PASS: Cross-agency data_source read returns 0 rows';
  END IF;
END $$;

-- ═══════ TEST: Cross-agency insight read ═══════
DO $$
DECLARE
  cross_agency_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO cross_agency_count
  FROM public.insights
  WHERE agency_id = 'bbbbbbbb-0000-0000-0000-000000000002';

  IF cross_agency_count > 0 THEN
    RAISE EXCEPTION 'FAIL: Agency A user can see Agency B insights (found %)', cross_agency_count;
  ELSE
    RAISE NOTICE 'PASS: Cross-agency insight read returns 0 rows';
  END IF;
END $$;

-- ═══════ TEST: Agency A user CAN see their own clients ═══════
DO $$
DECLARE
  own_client_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO own_client_count
  FROM public.clients
  WHERE agency_id = 'aaaaaaaa-0000-0000-0000-000000000001';

  IF own_client_count = 0 THEN
    RAISE EXCEPTION 'FAIL: Agency A user cannot see their own clients';
  ELSE
    RAISE NOTICE 'PASS: Agency A user can see their own clients (found %)', own_client_count;
  END IF;
END $$;

-- ═══════ TEST: Super-admin can read all agencies ═══════
RESET role;
SET LOCAL role TO 'authenticated';
SET LOCAL request.jwt.claims TO '{"sub": "00000000-cccc-0000-0000-000000000003"}';

DO $$
DECLARE
  all_agency_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO all_agency_count
  FROM public.agencies;

  IF all_agency_count < 2 THEN
    RAISE EXCEPTION 'FAIL: Super admin cannot see all agencies (found %)', all_agency_count;
  ELSE
    RAISE NOTICE 'PASS: Super admin can read all agencies (found %)', all_agency_count;
  END IF;
END $$;

-- ═══════ TEST: Super-admin can read all clients ═══════
DO $$
DECLARE
  all_client_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO all_client_count
  FROM public.clients;

  IF all_client_count < 4 THEN
    RAISE EXCEPTION 'FAIL: Super admin cannot see all clients (found %)', all_client_count;
  ELSE
    RAISE NOTICE 'PASS: Super admin can read all clients (found %)', all_client_count;
  END IF;
END $$;

RESET role;

-- Summary
DO $$
BEGIN
  RAISE NOTICE '════════════════════════════════════';
  RAISE NOTICE 'RLS Test Suite Complete';
  RAISE NOTICE '════════════════════════════════════';
END $$;
