import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldCheck } from 'lucide-react';

interface OAuthClientInfo {
  name?: string | null;
  uri?: string | null;
  redirect_uri?: string | null;
}

interface OAuthAuthorizationDetails {
  client?: OAuthClientInfo | null;
  redirect_uri?: string | null;
  redirect_url?: string | null;
  redirect_to?: string | null;
  scope?: string | null;
  scopes?: string[] | null;
}

interface OAuthResult {
  data: OAuthAuthorizationDetails | null;
  error: { message: string } | null;
}

interface SupabaseOAuthNamespace {
  getAuthorizationDetails: (authorizationId: string) => Promise<OAuthResult>;
  approveAuthorization: (authorizationId: string) => Promise<OAuthResult>;
  denyAuthorization: (authorizationId: string) => Promise<OAuthResult>;
}

function getOAuthClient(): SupabaseOAuthNamespace {
  const auth = supabase.auth as unknown as { oauth?: SupabaseOAuthNamespace };
  if (!auth.oauth) {
    throw new Error('El servidor de autorización OAuth no está disponible en este cliente.');
  }
  return auth.oauth;
}

function scopeLabel(scope: string): string {
  switch (scope) {
    case 'openid':
      return 'Verificar tu identidad en Homie Inspection';
    case 'profile':
      return 'Compartir tu perfil básico';
    case 'email':
      return 'Compartir tu dirección de correo';
    default:
      return `Permiso adicional solicitado: ${scope}`;
  }
}

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const authorizationId = params.get('authorization_id') ?? '';
  const [details, setDetails] = useState<OAuthAuthorizationDetails | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'approve' | 'deny' | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!authorizationId) {
        setError('Falta el identificador de autorización (authorization_id).');
        return;
      }
      const { data: sess, error: sessErr } = await supabase.auth.getSession();
      if (!active) return;
      if (sessErr) {
        setError(sessErr.message);
        return;
      }
      if (!sess.session) {
        const next = window.location.pathname + window.location.search + window.location.hash;
        window.location.href = `/auth?next=${encodeURIComponent(next)}`;
        return;
      }
      setUserEmail(sess.session.user.email ?? null);
      try {
        const { data, error: detailsErr } = await getOAuthClient().getAuthorizationDetails(authorizationId);
        if (!active) return;
        if (detailsErr) {
          setError(detailsErr.message);
          return;
        }
        const immediate = data?.redirect_url ?? data?.redirect_to;
        if (immediate && !data?.client) {
          window.location.href = immediate;
          return;
        }
        setDetails(data ?? {});
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'No se pudo cargar la solicitud.');
      }
    })();
    return () => { active = false; };
  }, [authorizationId]);

  const decide = async (approve: boolean) => {
    setBusy(approve ? 'approve' : 'deny');
    setError(null);
    try {
      const oauth = getOAuthClient();
      const { data, error: decideErr } = approve
        ? await oauth.approveAuthorization(authorizationId)
        : await oauth.denyAuthorization(authorizationId);
      if (decideErr) {
        setBusy(null);
        setError(decideErr.message);
        return;
      }
      const target = data?.redirect_url ?? data?.redirect_to;
      if (!target) {
        setBusy(null);
        setError('El servidor de autorización no devolvió una dirección de retorno.');
        return;
      }
      window.location.href = target;
    } catch (e) {
      setBusy(null);
      setError(e instanceof Error ? e.message : 'No se pudo completar la autorización.');
    }
  };

  const switchAccount = async () => {
    const next = window.location.pathname + window.location.search + window.location.hash;
    await supabase.auth.signOut();
    window.location.href = `/auth?next=${encodeURIComponent(next)}`;
  };

  const clientName = details?.client?.name?.trim() || 'un cliente externo';
  const redirectUri = details?.redirect_uri ?? details?.client?.redirect_uri ?? null;
  const scopes = details?.scopes?.length
    ? details.scopes
    : (details?.scope ?? '').split(/\s+/).filter(Boolean);

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 space-y-5">
          {error ? (
            <div className="space-y-3">
              <h1 className="text-lg font-semibold">No se pudo completar la conexión</h1>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button variant="outline" className="w-full" onClick={() => { window.location.href = '/'; }}>
                Volver a Homie Inspection
              </Button>
            </div>
          ) : !details ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando solicitud de autorización…
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-primary">
                  <ShieldCheck className="h-5 w-5 shrink-0" />
                  <span className="text-xs font-medium uppercase tracking-wide">Autorización de acceso</span>
                </div>
                <h1 className="text-lg font-semibold leading-snug">
                  Conectar {clientName} con Homie Inspection
                </h1>
                <p className="text-sm text-muted-foreground">
                  Esto permite que {clientName} consulte Homie Inspection usando tu cuenta mientras estés autenticado.
                </p>
              </div>

              {userEmail && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs">
                  <span className="truncate text-foreground">Cuenta: <strong>{userEmail}</strong></span>
                  <button type="button" onClick={switchAccount} className="shrink-0 text-primary hover:underline">
                    Cambiar cuenta
                  </button>
                </div>
              )}

              {redirectUri && (
                <p className="text-xs text-muted-foreground break-all">
                  Destino de retorno: <span className="font-mono">{redirectUri}</span>
                </p>
              )}

              <div className="space-y-2 text-xs">
                <p className="font-medium text-foreground">Qué podrá hacer {clientName}:</p>
                <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                  <li>Consultar inspecciones, cotizaciones, órdenes de trabajo y garantías en solo lectura.</li>
                  <li>Revisar diagnósticos de soporte (eventos de entrada, sincronización con HubSpot y Rent Manager) y artículos del Centro de ayuda.</li>
                  {scopes.map((s) => <li key={s}>{scopeLabel(s)}</li>)}
                </ul>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Esto no omite los permisos ni las políticas de acceso de tu rol y país en Homie Inspection.
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <Button className="w-full h-11" disabled={busy !== null} onClick={() => void decide(true)}>
                  {busy === 'approve' && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Autorizar acceso
                </Button>
                <Button variant="outline" className="w-full h-11" disabled={busy !== null} onClick={() => void decide(false)}>
                  {busy === 'deny' && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Cancelar conexión
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}