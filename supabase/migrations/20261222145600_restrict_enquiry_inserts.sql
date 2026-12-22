-- Apply only after submit-enquiry and the updated frontend are deployed and verified.
-- Remove unverified direct inserts; the Edge Function inserts using the service role.
BEGIN;
DROP POLICY IF EXISTS "Allow public inserts" ON public.leads;
DROP POLICY IF EXISTS "Allow anonymous inserts" ON public.course_enquiries;
COMMIT;
