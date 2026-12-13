import { defineTool } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { HELP_ARTICLES, HUBSPOT_OUTBOUND, ROLE_MATRIX } from '../../../content/help/articles';

function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export default defineTool({
  name: 'search_help_articles',
  title: 'Consultar reglas y Centro de ayuda',
  description:
    'Busca definiciones operativas de Homie Inspection (campos que viajan a HubSpot, roles y permisos, lógica de asignación, diferencias Chile vs México, Rent Manager y preguntas frecuentes) para responder dudas de soporte.',
  inputSchema: {
    query: z.string().trim().max(120).optional().describe('Palabras clave (ej. "hubspot", "llaves", "roles", "garantía", "check-out", "rent manager").'),
    market: z.enum(['CL', 'MX']).optional().describe('Filtrar por país (CL o MX).'),
    include_hubspot_fields: z.boolean().optional().describe('Incluir la tabla completa de campos que HI escribe en HubSpot.'),
    include_role_matrix: z.boolean().optional().describe('Incluir la matriz de roles y permisos.'),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, market, include_hubspot_fields, include_role_matrix }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: 'text', text: 'No autenticado.' }], isError: true };
    }
    const terms = query ? normalize(query).split(/\s+/).filter(Boolean) : [];
    const matched = HELP_ARTICLES
      .filter((a) => !market || !a.markets || a.markets.includes(market))
      .filter((a) => {
        if (terms.length === 0) return true;
        const haystack = normalize(
          [
            a.title,
            a.summary,
            a.topic,
            ...a.tags,
            ...a.blocks.map((b) =>
              b.kind === 'list' ? b.items.join(' ') : b.kind === 'table' ? b.rows.flat().join(' ') : b.text,
            ),
          ].join(' '),
        );
        return terms.every((t) => haystack.includes(t));
      })
      .slice(0, 6)
      .map((a) => ({
        slug: a.slug,
        topic: a.topic,
        title: a.title,
        summary: a.summary,
        markets: a.markets ?? ['CL', 'MX'],
        content: a.blocks.map((b) =>
          b.kind === 'list'
            ? b.items.join(' | ')
            : b.kind === 'table'
              ? [b.head.join(' | '), ...b.rows.map((r) => r.join(' | '))].join('\n')
              : b.text,
        ),
      }));

    const result = {
      articles: matched,
      hubspot_outbound_fields: include_hubspot_fields
        ? HUBSPOT_OUTBOUND.filter((f) => !market || f.market === market).map((f) => ({
            action: f.action,
            when: f.when,
            type: f.type,
            market: f.market,
            field: f.field,
          }))
        : [],
      role_matrix: include_role_matrix ? ROLE_MATRIX : [],
    };

    return {
      content: [{ type: 'text', text: JSON.stringify(result) }],
      structuredContent: result,
    };
  },
});