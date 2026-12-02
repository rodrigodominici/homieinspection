import { isAuthorizedForSource, timingSafeEqual } from './intake-source.ts';
import { readTestFlag } from './test-inspection.ts';

// Fixed 72-hour window: changing or redeploying the function never extends it.
export const RENT_MANAGER_TEST_KEY_START = '2026-12-02T17:08:36Z';
export const RENT_MANAGER_TEST_KEY_END = '2026-12-05T17:08:36Z';

export function authorizeIntake(
  body: any,
  provided: string,
  secrets: { hubspot: string; rent_manager: string },
  temporarySecret: string,
  now = Date.now(),
): boolean {
  if (isAuthorizedForSource(body?.source, provided, secrets)) return true;
  if (now < Date.parse(RENT_MANAGER_TEST_KEY_START) || now >= Date.parse(RENT_MANAGER_TEST_KEY_END)) return false;
  if (body?.source !== 'rent_manager' || body?.event_type !== 'inspection.create') return false;
  if (body?.data?.market !== 'CL' || body?.data?.inspection_type !== 'check_in') return false;
  if (!readTestFlag('rent_manager', body)) return false;
  return timingSafeEqual(provided, temporarySecret);
}