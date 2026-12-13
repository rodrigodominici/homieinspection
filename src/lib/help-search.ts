import type { HelpArticle, HelpBlock } from '@/content/help/articles';

export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function blockText(b: HelpBlock): string {
  if (b.kind === 'list') return b.items.join(' ');
  if (b.kind === 'table') return [...b.head, ...b.rows.flat()].join(' ');
  return b.text;
}

/** Busca todas las palabras (sin acentos) en título, tags y contenido; título pesa más. */
export function searchHelp(articles: HelpArticle[], query: string): HelpArticle[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return articles;
  return articles
    .map((a) => {
      const title = normalize(`${a.title} ${a.tags.join(' ')}`);
      const body = normalize(`${a.topic} ${a.summary} ${a.blocks.map(blockText).join(' ')}`);
      if (!words.every((w) => title.includes(w) || body.includes(w))) return null;
      return { a, score: words.filter((w) => title.includes(w)).length };
    })
    .filter(Boolean)
    .sort((x, y) => y!.score - x!.score)
    .map((x) => x!.a);
}
