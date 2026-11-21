import { useLayoutEffect, useSyncExternalStore } from "react";

/**
 * Thème de l'interface : clair, sombre ou automatique (réglage du système).
 *
 * - La préférence est mémorisée PAR UTILISATEUR sur l'appareil
 *   (`rayon:theme:<compte>`) : deux vendeurs d'une même boutique qui partagent
 *   un poste gardent chacun leur choix, y compris après déconnexion.
 * - `rayon:theme` garde la préférence active, lue par le script de
 *   index.html avant le premier affichage (aucun flash du mauvais thème).
 * - Le thème résolu est posé sur `<html data-theme="light|dark">` ; tous les
 *   design tokens de globals.css en dépendent.
 */

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_OPTIONS: { value: ThemePreference; label: string; icon: "sun" | "moon" | "monitor" }[] = [
  { value: "light", label: "Clair", icon: "sun" },
  { value: "dark", label: "Sombre", icon: "moon" },
  { value: "system", label: "Automatique", icon: "monitor" },
];

const ACTIVE_KEY = "rayon:theme";
const userThemeKey = (userKey: string) => `rayon:theme:${userKey}`;

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Stockage indisponible (navigation privée stricte) : le choix vaut pour la session.
  }
}

function isPreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

function systemPrefersDark() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

type Snapshot = { preference: ThemePreference; resolved: ResolvedTheme };

let currentUserKey: string | null = null;
/** Nombre de pages montées qui imposent le thème clair (page d'accueil, démo). */
let forcedLightCount = 0;
let snapshot: Snapshot = computeSnapshot(readInitialPreference());
const listeners = new Set<() => void>();

function readInitialPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  const stored = readStorage(ACTIVE_KEY);
  return isPreference(stored) ? stored : "system";
}

function computeSnapshot(preference: ThemePreference): Snapshot {
  const resolved: ResolvedTheme = preference === "system" ? (systemPrefersDark() ? "dark" : "light") : preference;
  return { preference, resolved };
}

function applyToDocument(animate: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const theme = forcedLightCount > 0 ? "light" : snapshot.resolved;
  if (root.dataset.theme === theme) return;

  // Transition des couleurs uniquement lors d'un changement volontaire.
  if (animate) {
    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 220);
  }
  root.dataset.theme = theme;
}

function update(preference: ThemePreference, animate: boolean) {
  const next = computeSnapshot(preference);
  if (next.preference !== snapshot.preference || next.resolved !== snapshot.resolved) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }
  applyToDocument(animate);
}

if (typeof window !== "undefined") {
  // Mode automatique : suit le système en direct.
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (snapshot.preference === "system") update("system", true);
  });
  // Un autre onglet du même utilisateur a changé le thème.
  window.addEventListener("storage", (event) => {
    if (event.key === ACTIVE_KEY && isPreference(event.newValue)) update(event.newValue, true);
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Change la préférence (instantané, sans rechargement) et la mémorise pour l'utilisateur connecté. */
export function setThemePreference(preference: ThemePreference) {
  writeStorage(ACTIVE_KEY, preference);
  if (currentUserKey) writeStorage(userThemeKey(currentUserKey), preference);
  update(preference, true);
}

/** Préférence et thème effectivement appliqué, mis à jour à chaque changement. */
export function useTheme() {
  const state = useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => snapshot,
  );
  return { ...state, setPreference: setThemePreference };
}

/**
 * Charge la préférence de l'utilisateur connecté (à appeler dans le cadre de
 * l'application). Un utilisateur sans préférence enregistrée adopte celle
 * active sur l'appareil, qui devient la sienne.
 */
export function useUserTheme(userKey: string) {
  useLayoutEffect(() => {
    currentUserKey = userKey;
    const stored = readStorage(userThemeKey(userKey));
    if (isPreference(stored)) {
      writeStorage(ACTIVE_KEY, stored);
      update(stored, false);
    } else {
      writeStorage(userThemeKey(userKey), snapshot.preference);
    }
    return () => {
      if (currentUserKey === userKey) currentUserKey = null;
    };
  }, [userKey]);
}

/** Impose le thème clair tant que la page est affichée (pages marketing au visuel figé). */
export function useForceLightTheme() {
  useLayoutEffect(() => {
    forcedLightCount += 1;
    applyToDocument(false);
    return () => {
      forcedLightCount -= 1;
      applyToDocument(false);
    };
  }, []);
}

/**
 * Clé de stockage propre à un compte, sans exposer l'identifiant en clair
 * (empreinte FNV-1a de l'e-mail ou du téléphone).
 */
export function userStorageKey(user: { email: string | null; telephone: string | null; prenom: string; nom: string }) {
  const source = (user.email ?? user.telephone ?? `${user.prenom} ${user.nom}`).trim().toLowerCase();
  let hash = 0x811c9dc5;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
