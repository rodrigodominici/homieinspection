// HubSpot cleared the "Fecha Término Real" of a check-out's contract (tenant withdrew).
// Not-started check-outs are archived; started or finished ones carry a notice for the admin.
type FtrFields = {
  status?: string | null;
  archived_source?: string | null;
  ftr_cleared_at?: string | null;
  ftr_cleared_reviewed_at?: string | null;
};

/** Notice still waiting for an admin to review it. */
export function ftrNoticeOpen(insp: FtrFields): boolean {
  return !!insp.ftr_cleared_at && !insp.ftr_cleared_reviewed_at && insp.status !== 'archived';
}

/** Notice present (reviewed or not): HubSpot still has no end date for this contract. */
export function ftrNoticeActive(insp: FtrFields): boolean {
  return !!insp.ftr_cleared_at && insp.status !== 'archived';
}

export function isArchivedByFtr(insp: FtrFields): boolean {
  return insp.status === 'archived' && insp.archived_source === 'hubspot_ftr_cleared';
}
