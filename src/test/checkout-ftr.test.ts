import { describe, expect, it } from 'vitest';
import { contractReferenceCandidates, isUpdatableStatus, parseSyncBody, NOT_STARTED_STATUSES } from '../../supabase/functions/_shared/checkout-ftr';
import { ftrNoticeOpen, ftrNoticeActive } from '@/lib/checkout-ftr-notice';
import { stageOf } from '@/lib/inspection-buckets';
import type { Inspection } from '@/lib/types';

describe('HubSpot contract end date sync for Chilean check-outs', () => {
  it('an empty date without the explicit action is still an error', () => {
    expect(parseSyncBody({ property_id: 'p1', external_object_id: 'hs_contrato_1', market: 'CL' })).toEqual({ ok: false, error: 'missing_new_date' });
    expect(parseSyncBody({ property_id: 'p1', new_date: '', external_object_id: 'hs_contrato_1' })).toEqual({ ok: false, error: 'missing_new_date' });
  });
  it('clear_date is accepted only with the contract reference', () => {
    expect(parseSyncBody({ action: 'clear_date', property_id: 'p1', external_object_id: 'hs_contrato_1', market: 'CL' }))
      .toEqual({ ok: true, kind: 'clear_date', property_id: 'p1', external_object_id: 'hs_contrato_1', market: 'CL' });
    expect(parseSyncBody({ action: 'clear_date', property_id: 'p1' })).toEqual({ ok: false, error: 'missing_external_object_id' });
    expect(parseSyncBody({ action: 'delete', property_id: 'p1' })).toMatchObject({ ok: false, error: 'invalid_action' });
  });
  it('a normal date keeps the calendar day', () => {
    expect(parseSyncBody({ property_id: 'p1', new_date: '2027-01-15' })).toMatchObject({ ok: true, kind: 'set_date', contractEndDate: '2027-01-15' });
  });
  it('looks the contract up with and without the stored prefix', () => {
    expect(contractReferenceCandidates('hs_contrato_123')).toEqual(['hs_contrato_123', '123']);
    expect(contractReferenceCandidates('123')).toEqual(['hs_contrato_123', '123']);
    expect(contractReferenceCandidates('')).toEqual([]);
  });
  it('unassigned check-outs also receive date changes; sent or finished ones do not', () => {
    expect(isUpdatableStatus('pending_assignment')).toBe(true);
    expect(isUpdatableStatus('assigned')).toBe(true);
    expect(isUpdatableStatus('in_progress')).toBe(true);
    for (const s of ['submitted', 'in_review', 'needs_changes', 'approved', 'published', 'sent', 'archived']) expect(isUpdatableStatus(s)).toBe(false);
  });
  it('only check-outs that have not started are archived', () => {
    expect([...NOT_STARTED_STATUSES].sort()).toEqual(['assigned', 'pending', 'pending_assignment']);
  });
  it('the admin notice stays visible until reviewed and never shows on archived check-outs', () => {
    expect(ftrNoticeOpen({ status: 'published', ftr_cleared_at: '2026-12-17T10:00:00Z', ftr_cleared_reviewed_at: null })).toBe(true);
    expect(ftrNoticeOpen({ status: 'published', ftr_cleared_at: '2026-12-17T10:00:00Z', ftr_cleared_reviewed_at: '2026-12-17T11:00:00Z' })).toBe(false);
    expect(ftrNoticeActive({ status: 'published', ftr_cleared_at: '2026-12-17T10:00:00Z', ftr_cleared_reviewed_at: '2026-12-17T11:00:00Z' })).toBe(true);
    expect(ftrNoticeOpen({ status: 'archived', ftr_cleared_at: '2026-12-17T10:00:00Z' })).toBe(false);
    expect(ftrNoticeOpen({ status: 'published', ftr_cleared_at: null })).toBe(false);
  });
  it('archived check-outs leave every operational stage, even without assignees', () => {
    expect(stageOf({ status: 'archived', inspection_type: 'check_out', inspector_id: null, executive_id: null } as unknown as Inspection)).toBeNull();
  });
});
