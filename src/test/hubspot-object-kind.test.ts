import { describe, expect, it } from 'vitest';
import { resolveObjectKind, usesDealObject } from '../../supabase/functions/hubspot-update-inspection/property-map';

describe('HubSpot destination object', () => {
  it('MX check-outs update the Finalizaciones ticket, not a deal', () => {
    expect(usesDealObject('check_out', 'MX')).toBe(false);
    expect(resolveObjectKind('check_out', 'MX')).toBe('ticket');
  });
  it('CL check-outs stay on lease contracts', () => {
    expect(resolveObjectKind('check_out', 'CL')).toBe('lease_contract');
  });
  it('captaciones in both markets stay on deals', () => {
    expect(resolveObjectKind('captacion', 'CL')).toBe('deal');
    expect(resolveObjectKind('captacion', 'MX')).toBe('deal');
  });
  it('CL check-ins stay on lease contracts', () => {
    expect(resolveObjectKind('check_in', 'CL')).toBe('lease_contract');
  });
});
