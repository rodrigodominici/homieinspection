import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, LifeBuoy, Link2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { HELP_ARTICLES, type HelpBlock } from '@/content/help/articles';
import { searchHelp, normalize } from '@/lib/help-search';
import { toast } from 'sonner';

function Highlight({ text, q }: { text: string; q: string }) {
  const words = normalize(q).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return <>{text}</>;
  const norm = normalize(text);
  const marks = new Array(text.length).fill(false);
  for (const w of words) { let i = norm.indexOf(w); while (i >= 0) { for (let k = i; k < i + w.length; k++) marks[k] = true; i = norm.indexOf(w, i + 1); } }
  const out: JSX.Element[] = []; let i = 0;
  while (i < text.length) { const m = marks[i]; let j = i; while (j < text.length && marks[j] === m) j++; out.push(m ? <mark key={i} className="bg-primary/20 rounded px-0.5">{text.slice(i, j)}</mark> : <span key={i}>{text.slice(i, j)}</span>); i = j; }
  return <>{out}</>;
}

function Block({ b, q }: { b: HelpBlock; q: string }) {
  if (b.kind === 'p') return <p className="leading-relaxed"><Highlight text={b.text} q={q} /></p>;
  if (b.kind === 'note') return <p className="rounded-md border-l-4 border-primary bg-primary/5 p-3 text-sm"><Highlight text={b.text} q={q} /></p>;
  if (b.kind === 'list') return <ul className="list-disc space-y-1 pl-5">{b.items.map((t) => <li key={t}><Highlight text={t} q={q} /></li>)}</ul>;
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-sm">
        <thead className="bg-muted"><tr>{b.head.map((h) => <th key={h} className="p-2 text-left font-medium">{h}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, i) => <tr key={i} className="border-t">{r.map((c, j) => <td key={j} className="p-2 align-top"><Highlight text={c} q={q} /></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export default function HelpCenter() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const article = slug ? HELP_ARTICLES.find((a) => a.slug === slug) : undefined;
  const results = searchHelp(HELP_ARTICLES, q);
  const topics = [...new Set(results.map((a) => a.topic))];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4">
          <Button variant="ghost" size="icon" aria-label="Volver" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
          <LifeBuoy className="h-6 w-6 text-primary" />
          <Link to="/ayuda" className="text-lg font-semibold">Centro de ayuda HI</Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 pb-24">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Buscar en la ayuda" placeholder="Buscar: fecha de llaves, roles, Rent Manager…" className="pl-9" value={q}
            onChange={(e) => setParams((p) => { const n = new URLSearchParams(p); e.target.value ? n.set('q', e.target.value) : n.delete('q'); return n; }, { replace: true })}
            onFocus={() => slug && navigate(`/ayuda${q ? `?q=${encodeURIComponent(q)}` : ''}`)} />
        </div>

        {slug && !article && <p>No encontramos ese artículo. <Link className="text-primary underline" to="/ayuda">Ver todos</Link></p>}

        {article ? (
          <article className="space-y-4">
            <p className="text-sm text-muted-foreground">{article.topic}</p>
            <div className="flex items-start justify-between gap-2">
              <h1 className="text-2xl font-semibold">{article.title}</h1>
              <Button variant="outline" size="sm" onClick={() => { navigator.clipboard?.writeText(window.location.href.split('?')[0]); toast.success('Enlace copiado'); }}><Link2 className="mr-1 h-4 w-4" />Copiar enlace</Button>
            </div>
            <p className="text-muted-foreground">{article.summary}</p>
            {article.blocks.map((b, i) => <Block key={i} b={b} q={q} />)}
          </article>
        ) : !slug && (
          results.length === 0 ? <p className="text-muted-foreground">Sin resultados para «{q}».</p> :
          topics.map((t) => (
            <section key={t} className="space-y-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t}</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {results.filter((a) => a.topic === t).map((a) => (
                  <Link key={a.slug} to={`/ayuda/${a.slug}${q ? `?q=${encodeURIComponent(q)}` : ''}`} className="rounded-lg border bg-card p-4 transition-colors hover:border-primary">
                    <p className="font-medium"><Highlight text={a.title} q={q} /></p>
                    <p className="text-sm text-muted-foreground">{a.summary}</p>
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}
