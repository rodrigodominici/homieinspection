import { describe, expect, it } from 'vitest';
import { authorizeIntake, RENT_MANAGER_TEST_KEY_START, RENT_MANAGER_TEST_KEY_END } from '../../supabase/functions/_shared/temporary-intake-auth';

const secrets = { hubspot: 'fixture-hubspot', rent_manager: 'fixture-rent-manager' };
const temporary = 'fixture-temporary';
const body = { source: 'rent_manager', event_type: 'inspection.create', es_prueba: true, data: { market: 'CL', inspection_type: 'check_in' } };
const start = Date.parse('2026-12-02T17:08:36Z');
const end = Date.parse('2026-12-05T17:08:36Z');

describe('additional Rent Manager test key', () => {
  it('has an exact three-day validity window without resetting on deployment', () => {
    expect(Date.parse(RENT_MANAGER_TEST_KEY_START)).toBe(start);
    expect(Date.parse(RENT_MANAGER_TEST_KEY_END)).toBe(end);
    expect(end - start).toBe(3 * 24 * 60 * 60 * 1000);
    expect(authorizeIntake(body, temporary, secrets, temporary, start - 1)).toBe(false);
    expect(authorizeIntake(body, temporary, secrets, temporary, start)).toBe(true);
    expect(authorizeIntake(body, temporary, secrets, temporary, end - 1)).toBe(true);
    expect(authorizeIntake(body, temporary, secrets, temporary, end)).toBe(false);
    expect(authorizeIntake(body, temporary, secrets, temporary, end + 1)).toBe(false);
  });
  it('keeps both permanent source keys valid after the temporary key expires', () => {
    expect(authorizeIntake(body, secrets.rent_manager, secrets, temporary, end)).toBe(true);
    expect(authorizeIntake({ source: 'hubspot' }, secrets.hubspot, secrets, temporary, end)).toBe(true);
    expect(authorizeIntake(body, secrets.hubspot, secrets, temporary, start)).toBe(false);
  });
  it('only authorizes Chilean check-in creation marked as a test', () => {
    expect(authorizeIntake(body, temporary, secrets, temporary, start)).toBe(true);
    expect(authorizeIntake({ ...body, es_prueba: false, data: { ...body.data, es_prueba: true } }, temporary, secrets, temporary, start)).toBe(true);
    for (const changed of [
      { ...body, source: 'hubspot' },
      { ...body, event_type: 'inspection.update' },
      { ...body, data: { ...body.data, market: 'MX' } },
      { ...body, data: { ...body.data, inspection_type: 'captacion' } },
      { ...body, es_prueba: false },
      { ...body, es_prueba: 'true' },
      { ...body, es_prueba: undefined },
    ]) expect(authorizeIntake(changed, temporary, secrets, temporary, start)).toBe(false);
  });
  it('rejects unset or incorrect temporary keys and malformed bodies', () => {
    expect(authorizeIntake(body, '', secrets, '', start)).toBe(false);
    expect(authorizeIntake(body, temporary, secrets, '', start)).toBe(false);
    expect(authorizeIntake(body, 'incorrect', secrets, temporary, start)).toBe(false);
    expect(authorizeIntake(null, temporary, secrets, temporary, start)).toBe(false);
  });
});