import { useState } from "react";
import { redirect, useLoaderData, useRevalidator } from "react-router";
import { Link, useRouter } from "@/lib/navigation";
import { PageLoadError } from "@/lib/api";
import { signOut } from "@/lib/auth/client";
import { useDocumentTitle } from "@/lib/document";
import { fetchLegal, formatPublicationDate, type LegalStatus } from "@/lib/legal";
import { sendJson } from "@/lib/mutation";
import { AuthShell } from "@/components/layout/AuthShell";
import { LegalConsent } from "@/components/legal/LegalConsent";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";

/** Le serveur décide : sans session, connexion ; rien à accepter, espace du compte. */
export async function loader({ request }: { request: Request }) {
  try {
    const status = await fetchLegal<LegalStatus>("/status", request.signal);
    return status.required ? status : redirect("/");
  } catch (error) {
    if (error instanceof PageLoadError && error.status === 401) return redirect("/login");
    throw error;
  }
}

export default function LegalAcceptancePage() {
  const { documents, history } = useLoaderData<LegalStatus>();
  const router = useRouter();
  const revalidator = useRevalidator();
  const [accepted, setAccepted] = useState(false);
  const [refusing, setRefusing] = useState(false);
  const [pending, setPending] = useState<"accept" | "signout" | null>(null);
  const [error, setError] = useState<string | null>(null);
  useDocumentTitle("Acceptation des conditions · Rayon");

  const renewal = history.length > 0;

  async function accept(event: React.FormEvent) {
    event.preventDefault();
    if (!accepted) {
      setError("Vous devez cocher la case pour accepter et continuer.");
      return;
    }
    setError(null);
    setPending("accept");
    const result = await sendJson<LegalStatus>("/api/legal/acceptance", {
      accepteDocuments: true,
      termsVersion: documents.find((document) => document.kind === "terms")?.version,
      privacyVersion: documents.find((document) => document.kind === "privacy")?.version,
    });
    if (result.ok) {
      // L'accueil oriente vers l'espace du compte : boutique, administration, création de boutique…
      router.replace("/");
      return;
    }
    setPending(null);
    setError(result.message);
    // Une version a pu être publiée entre-temps : relire, et redemander l'accord.
    setAccepted(false);
    void revalidator.revalidate();
  }

  async function leave() {
    setPending("signout");
    await signOut();
    router.replace("/login");
  }

  return (
    <AuthShell
      width="lg"
      title={renewal ? "Nos documents ont évolué" : "Conditions d'utilisation de Rayon"}
      subtitle={
        renewal
          ? "Votre accord est nécessaire pour continuer. Vos accords précédents sont conservés."
          : "Avant de continuer, prenez connaissance des documents qui encadrent l'utilisation de Rayon et donnez votre accord."
      }
    >
      <Card className="p-5 sm:p-7">
        <ul className="divide-y divide-slate-100">
          {documents.map((document) => (
            <li key={document.kind} className="flex items-start gap-3 py-3.5 first:pt-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon name="file" className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <Link href={document.path} target="_blank" rel="noopener" className="text-sm font-semibold text-slate-900 underline-offset-2 hover:underline">
                  {document.title}
                </Link>
                <p className="text-xs text-slate-500">
                  Version {document.version} du {formatPublicationDate(document.publishedAt)}
                  {document.status === "accepted" && " · déjà acceptée"}
                </p>
                {document.acceptedVersion &&
                  document.changes.map((change) => (
                    <p key={change.version} className="mt-1 text-[13px] text-slate-600">
                      {change.summary}
                    </p>
                  ))}
              </div>
              <Link href={document.path} target="_blank" rel="noopener" className="shrink-0 pt-0.5 text-[13px] font-medium text-brand-600 hover:underline">
                Lire
              </Link>
            </li>
          ))}
        </ul>

        <form onSubmit={accept} className="mt-4 space-y-4 border-t border-slate-100 pt-5">
          <LegalConsent
            id="accepteDocuments"
            checked={accepted}
            disabled={pending !== null}
            onChange={(event) => {
              setAccepted(event.target.checked);
              setRefusing(false);
              setError(null);
            }}
          />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" size="lg" className="w-full" loading={pending === "accept"} disabled={pending !== null}>
            Accepter et continuer
          </Button>
        </form>

        {refusing ? (
          <Alert tone="warning" className="mt-4">
            <p>
              Sans votre accord, vous ne pouvez pas utiliser Rayon. Votre compte et vos données ne sont ni supprimés ni
              modifiés, et vous pourrez accepter lors d&apos;une prochaine connexion.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" loading={pending === "signout"} onClick={() => void leave()}>
                Confirmer le refus et me déconnecter
              </Button>
              <Button variant="ghost" onClick={() => setRefusing(false)}>
                Annuler
              </Button>
            </div>
          </Alert>
        ) : (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button variant="ghost" disabled={pending !== null} onClick={() => setRefusing(true)}>
              Je refuse
            </Button>
            <Button variant="ghost" disabled={pending !== null} onClick={() => void leave()}>
              <Icon name="logout" className="h-4 w-4" />
              Se déconnecter
            </Button>
          </div>
        )}
      </Card>
    </AuthShell>
  );
}
