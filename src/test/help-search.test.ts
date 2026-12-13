import { describe, it, expect } from 'vitest';
import { HELP_ARTICLES, HUBSPOT_OUTBOUND } from '@/content/help/articles';
import { searchHelp } from '@/lib/help-search';
import { resolveHubSpotProperty, type HubSpotAction } from '../../supabase/functions/hubspot-update-inspection/property-map';

describe('ayuda', () => {
  it('encuentra sin acentos', () => {
    expect(searchHelp(HELP_ARTICLES, 'mexico').some((a) => a.slug === 'chile-vs-mexico')).toBe(true);
  });
  it('exige todas las palabras', () => {
    expect(searchHelp(HELP_ARTICLES, 'rent manager zzzz')).toHaveLength(0);
  });
  it('la tabla de HubSpot coincide con lo que HI envía', () => {
    for (const r of HUBSPOT_OUTBOUND) {
      expect(resolveHubSpotProperty(r.action as HubSpotAction, r.type, r.market)).toBe(r.field);
    }
  });
});
