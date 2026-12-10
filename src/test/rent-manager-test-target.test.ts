import { describe, it, expect } from 'vitest';
import { resolveTarget } from '../../supabase/functions/_shared/rent-manager-delivery';
const env = { prodUrl: 'https://prod.example', prodSecret: 'p', testUrl: 'https://staging.example', testSecret: 't' };
describe('Rent Manager destination by is_test', () => {
  it('sends test inspections to staging', () => expect(resolveTarget(true, env)).toEqual({ url: 'https://staging.example', secret: 't' }));
  it('sends real inspections to production', () => expect(resolveTarget(false, env)).toEqual({ url: 'https://prod.example', secret: 'p' }));
  it('never sends a test inspection to production', () => expect(resolveTarget(true, { ...env, testUrl: '' })).toBeNull());
  it('never sends a real inspection to staging', () => expect(resolveTarget(false, { ...env, prodSecret: '' })).toBeNull());
});
