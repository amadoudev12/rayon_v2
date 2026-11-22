import { useState } from "react";
import { Link } from "@/lib/navigation";
import { Alert } from "@/components/ui/Alert";
import { useLegal, type LegalStatus } from "@/lib/legal";

const STORAGE_KEY = "rayon:legal-notice";

function readDismissed() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Nouvelle version qui n'exige PAS de nouvel accord : simple information,
 * sans blocage, masquable sur l'appareil.
 */
export function LegalUpdateNotice() {
  const { data } = useLegal<LegalStatus>("/status");
  const [dismissed, setDismissed] = useState(readDismissed);

  const updated = data?.documents.filter((document) => document.status === "updated") ?? [];
  const signature = updated.map((document) => `${document.kind}@${document.version}`).join(",");
  if (updated.length === 0 || dismissed === signature) return null;

  function dismiss() {
    setDismissed(signature);
    try {
      window.localStorage.setItem(STORAGE_KEY, signature);
    } catch {
      // Stockage indisponible : masqué pour cette visite seulement.
    }
  }

  return (
    <Alert tone="info" className="mb-4">
      {updated.map((document) => (
        <p key={document.kind}>
          Mise à jour :{" "}
          <Link href={document.path} target="_blank" rel="noopener" className="font-medium underline">
            {document.title}
          </Link>{" "}
          (version {document.version}). {document.changes.map((change) => change.summary).join(" ")}
        </p>
      ))}
      <p className="mt-1">
        Aucune action n&apos;est requise de votre part.{" "}
        <button type="button" onClick={dismiss} className="font-medium underline">
          Masquer
        </button>
      </p>
    </Alert>
  );
}
