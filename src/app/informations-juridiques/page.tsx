import { useLoaderData } from "react-router";
import { Link } from "@/lib/navigation";
import { fetchLegal, formatPublicationDate, type LegalStatus } from "@/lib/legal";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";

const STATUS_LABELS = {
  accepted: "Acceptée",
  updated: "Mise à jour, aucun accord requis",
  acceptance_required: "Accord requis",
} as const;

const SOURCE_LABELS = { REGISTRATION: "Inscription", WEB: "Site web", MOBILE: "Application mobile" } as const;

export function loader({ request }: { request: Request }) {
  return fetchLegal<LegalStatus>("/status", request.signal);
}

/** Rubrique juridique du compte : documents en vigueur et historique de SES accords. */
export default function LegalInformationPage() {
  const { documents, history } = useLoaderData<LegalStatus>();

  return (
    <div>
      <PageHeader title="Informations juridiques" description="Documents en vigueur et historique de vos accords." />

      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          {documents.map((document) => (
            <Card key={document.kind} className="flex flex-col p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Icon name="file" className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold text-slate-900">{document.title}</h2>
                  <p className="mt-0.5 text-[13px] text-slate-500">
                    Version {document.version} du {formatPublicationDate(document.publishedAt)}
                  </p>
                  <p className="text-[13px] text-slate-500">{STATUS_LABELS[document.status]}</p>
                </div>
              </div>
              <Link href={document.path} target="_blank" rel="noopener" className="mt-4 self-start text-sm font-medium text-brand-600 hover:underline">
                Consulter le document
              </Link>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader title="Historique de vos accords" description="Chaque accord est conservé avec les versions acceptées." />
          <ul className="divide-y divide-slate-100">
            {history.map((item) => (
              <li key={item.id} className="flex flex-col gap-1 px-5 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span className="font-medium text-slate-900">
                  {formatDateTime(item.acceptedAt)}
                  <span className="ml-2 font-normal text-slate-500">{SOURCE_LABELS[item.source]}</span>
                </span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                  {documents.map((document) => {
                    const version = document.kind === "terms" ? item.termsVersion : item.privacyVersion;
                    return (
                      <Link
                        key={document.kind}
                        href={`${document.path}?version=${encodeURIComponent(version)}`}
                        target="_blank"
                        rel="noopener"
                        className="text-brand-600 hover:underline"
                      >
                        {document.kind === "terms" ? "CGU" : "Confidentialité"} {version}
                      </Link>
                    );
                  })}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
