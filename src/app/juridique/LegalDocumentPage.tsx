import { Link, useRouter, useSearchParams } from "@/lib/navigation";
import { useDocumentTitle } from "@/lib/document";
import { BrandMark } from "@/components/layout/BrandMark";
import { ThemeMenu } from "@/components/layout/HeaderMenus";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { selectClass } from "@/components/ui/FormField";
import {
  PRIVACY_PATH,
  TERMS_PATH,
  formatPublicationDate,
  useLegal,
  type LegalBlock,
  type LegalDocument,
} from "@/lib/legal";

const DOCUMENTS = {
  terms: {
    path: TERMS_PATH,
    title: "Conditions Générales d'Utilisation",
    other: { path: PRIVACY_PATH, title: "Politique de confidentialité" },
  },
  privacy: {
    path: PRIVACY_PATH,
    title: "Politique de confidentialité",
    other: { path: TERMS_PATH, title: "Conditions Générales d'Utilisation" },
  },
} as const;

/** Texte dont les champs « [À COMPLÉTER : …] » sont mis en évidence. */
function Text({ children }: { children: string }) {
  return children.split(/(\[À COMPLÉTER[^\]]*\])/).map((part, index) =>
    index % 2 ? (
      <mark key={index} className="rounded bg-amber-50 px-1 py-0.5 text-amber-800 ring-1 ring-inset ring-amber-200/80">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") {
    return (
      <p>
        <Text>{block}</Text>
      </p>
    );
  }
  if ("list" in block) {
    return (
      <ul className="list-disc space-y-1.5 pl-5 marker:text-slate-400">
        {block.list.map((item) => (
          <li key={item}>
            <Text>{item}</Text>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200/80">
      {block.facts.map(([label, value]) => (
        <div key={label} className="grid gap-1 px-3.5 py-2.5 sm:grid-cols-5 sm:gap-4">
          <dt className="font-medium text-slate-900 sm:col-span-2">{label}</dt>
          <dd className="min-w-0 break-words sm:col-span-3">
            <Text>{value}</Text>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Document juridique public : consultable connecté ou non, y compris avant
 * d'accepter. Imprimable, et chaque ancienne version reste accessible
 * (`?version=`).
 */
export function LegalDocumentPage({ kind }: { kind: keyof typeof DOCUMENTS }) {
  const config = DOCUMENTS[kind];
  const router = useRouter();
  const version = useSearchParams().get("version");
  const query = version ? `?version=${encodeURIComponent(version)}` : "";
  const { data, error, reload } = useLegal<LegalDocument>(`/documents${config.path}${query}`);
  useDocumentTitle(`${config.title} · Rayon`, `${config.title} de Rayon, logiciel de gestion de magasin.`);

  return (
    <div className="legal-document min-h-screen bg-canvas print:bg-white">
      <header className="border-b border-slate-200/80 bg-surface print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Retour à Rayon">
            <BrandMark className="h-8 w-8" />
            <span className="text-[15px] font-semibold tracking-tight text-slate-900">Rayon</span>
          </Link>
          <ThemeMenu />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-brand-600">Informations juridiques</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{config.title}</h1>
            {data && (
              <p className="mt-2 text-sm text-slate-500">
                Version {data.version}, publiée le {formatPublicationDate(data.publishedAt)}
              </p>
            )}
          </div>

          {data && (
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              {data.versions.length > 1 && (
                <select
                  aria-label="Version du document"
                  value={data.version}
                  onChange={(event) => router.push(`${config.path}?version=${encodeURIComponent(event.target.value)}`)}
                  className={`${selectClass} w-auto!`}
                >
                  {data.versions.map((item) => (
                    <option key={item.version} value={item.version}>
                      Version {item.version}
                    </option>
                  ))}
                </select>
              )}
              <Button variant="secondary" onClick={() => window.print()}>
                <Icon name="printer" className="h-4 w-4" />
                Imprimer ou enregistrer en PDF
              </Button>
            </div>
          )}
        </div>

        {error && (
          <Alert className="mt-6">
            {error.status === 404
              ? "Cette version du document n'existe pas."
              : "Le document n'a pas pu être chargé. Le serveur est peut-être en cours de démarrage."}{" "}
            {error.status === 404 ? (
              <Link href={config.path} className="font-medium underline">
                Voir la version en vigueur
              </Link>
            ) : (
              <button type="button" onClick={reload} className="font-medium underline">
                Réessayer
              </button>
            )}
          </Alert>
        )}

        {!data && !error && (
          <div className="mt-8 space-y-3" role="status" aria-label="Chargement du document">
            {[0, 1, 2, 3, 4, 5].map((line) => (
              <Skeleton key={line} className="h-5 w-full" />
            ))}
          </div>
        )}

        {data && (
          <>
            {!data.isCurrent && (
              <Alert tone="warning" className="mt-6">
                Vous consultez une version archivée.{" "}
                <Link href={config.path} className="font-medium underline">
                  Voir la version en vigueur
                </Link>
              </Alert>
            )}

            <div className="mt-8 grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12 print:block">
              <nav aria-label="Sommaire" className="print:hidden lg:sticky lg:top-6 lg:self-start">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sommaire</p>
                <ol className="mt-3 space-y-1.5 text-[13px]">
                  {data.sections.map((section, index) => (
                    <li key={section.id}>
                      <a href={`#${section.id}`} className="text-slate-600 hover:text-brand-600 hover:underline">
                        {index + 1}. {section.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>

              <article className="min-w-0 rounded-xl border border-slate-200/70 bg-surface p-5 text-[15px] leading-7 text-slate-700 shadow-card sm:p-8 print:border-0 print:p-0 print:shadow-none">
                <div className="space-y-3">
                  {data.intro.map((paragraph) => (
                    <p key={paragraph}>
                      <Text>{paragraph}</Text>
                    </p>
                  ))}
                </div>

                {data.sections.map((section, index) => (
                  <section key={section.id} id={section.id} className="mt-9 scroll-mt-6">
                    <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                      {index + 1}. {section.title}
                    </h2>
                    <div className="mt-3 space-y-3">
                      {section.blocks.map((block, position) => (
                        <Block key={position} block={block} />
                      ))}
                    </div>
                  </section>
                ))}

                <p className="mt-10 break-all border-t border-slate-100 pt-4 text-xs text-slate-500">
                  Version {data.version} · empreinte SHA-256 : {data.sha256}
                </p>
              </article>
            </div>
          </>
        )}

        <p className="mt-8 text-sm text-slate-500 print:hidden">
          À lire aussi :{" "}
          <Link href={config.other.path} className="font-medium text-brand-600 hover:underline">
            {config.other.title}
          </Link>
        </p>
      </main>
    </div>
  );
}
