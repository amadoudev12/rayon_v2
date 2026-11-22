import { useCallback, useEffect, useState } from "react";
import { PageLoadError, apiFetch } from "@/lib/api";

/**
 * Documents juridiques : textes, versions et statut viennent TOUJOURS du
 * serveur. Le site renvoie les versions qu'il a affichées avec l'accord.
 */

export const TERMS_PATH = "/conditions-utilisation";
export const PRIVACY_PATH = "/politique-confidentialite";

type DocumentSummary = {
  kind: "terms" | "privacy";
  slug: string;
  title: string;
  path: string;
  version: string;
  publishedAt: string;
};

export type LegalCatalog = { terms: DocumentSummary; privacy: DocumentSummary };

export type LegalStatus = {
  required: boolean;
  documents: (DocumentSummary & {
    status: "accepted" | "updated" | "acceptance_required";
    acceptedVersion: string | null;
    changes: { version: string; summary: string }[];
  })[];
  history: {
    id: number;
    termsVersion: string;
    privacyVersion: string;
    acceptedAt: string;
    source: "REGISTRATION" | "WEB" | "MOBILE";
  }[];
};

export type LegalBlock = string | { list: string[] } | { facts: [string, string][] };

export type LegalDocument = {
  slug: string;
  title: string;
  version: string;
  publishedAt: string;
  sha256: string;
  isCurrent: boolean;
  versions: { version: string; publishedAt: string }[];
  intro: string[];
  sections: { id: string; title: string; blocks: LegalBlock[] }[];
};

export async function fetchLegal<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(`/api/legal${path}`, { signal });
  const body = (await response.json().catch(() => null)) as { data?: T; message?: string } | null;
  if (!response.ok || !body?.data) throw new PageLoadError(response.status, body?.message ?? "Une erreur est survenue.");
  return body.data;
}

/** Lecture d'une ressource juridique, avec relance possible (serveur en réveil, réseau). */
export function useLegal<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const key = `${path}#${attempt}`;
  const [result, setResult] = useState<{ key: string; data?: T; error?: PageLoadError } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchLegal<T>(path, controller.signal)
      .then((data) => setResult({ key, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          key,
          error: error instanceof PageLoadError ? error : new PageLoadError(0, "Connexion au serveur impossible."),
        });
      });
    return () => controller.abort();
  }, [path, key]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const current = result?.key === key ? result : null;
  return { data: current?.data, error: current?.error, reload };
}

/** Date de publication (AAAA-MM-JJ), sans décalage selon le fuseau du lecteur. */
export function formatPublicationDate(date: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
}
