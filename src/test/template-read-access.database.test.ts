import { afterAll, describe, expect, it } from 'vitest';
import postgres from 'postgres';

const url = process.env.SUPABASE_DB_URL;
const sql = url ? postgres(url, { max: 1 }) : undefined;
afterAll(async () => { await sql?.end(); });

describe.skipIf(!sql)('Template read access enforced by database policies', () => {
  for (const table of ['inspection_templates', 'inspection_template_sections', 'inspection_template_fields']) {
    for (const scenario of ['approved', 'pending', 'inactive', 'missing', 'other_profile'] as const) {
      it(`${table}: ${scenario} account satisfies the deployed read predicate only when authorized`, async () => {
        if (!sql) throw new Error('Database connection required');
        await sql.begin(async (tx) => {
          const policies = await tx`
            SELECT qual, roles FROM pg_policies
            WHERE schemaname = 'public' AND tablename = ${table} AND cmd = 'SELECT'`;
          expect(policies).toHaveLength(1);
          const policy = policies[0];
          expect(policy.roles).toEqual(['authenticated']);
          const uid = 'f0000000-0000-4000-8000-000000000001';
          // Execute the deployed PostgreSQL predicate against synthetic profiles.
          // No real profiles, templates or grants are modified by these tests.
          // The sandbox cannot execute auth helpers; bind the caller UUID instead.
          expect(policy.qual).toContain('auth.uid()');
          const predicate = policy.qual.replaceAll('auth.uid()', '$5::uuid');
          const profileId = scenario === 'other_profile' ? 'f0000000-0000-4000-8000-000000000002' : uid;
          const [result] = await tx.unsafe(
            `WITH profiles AS (
              SELECT $1::uuid AS id, $2::boolean AS is_active, $3::text AS approval_status
              WHERE $4::boolean
            ) SELECT ${predicate} AS allowed`,
            [profileId, scenario !== 'inactive', scenario === 'pending' ? 'pending' : 'approved', scenario !== 'missing', uid],
          );
          expect(result.allowed).toBe(scenario === 'approved');
        });
      });
    }
  }
});