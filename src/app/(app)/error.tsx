import { useEffect } from "react";
import { isRouteErrorResponse, useRevalidator, useRouteError } from "react-router";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { PageLoadError } from "@/lib/api";

export default function AppError() {
  const error = useRouteError();
  const revalidator = useRevalidator();

  useEffect(() => {
    console.error(error);
  }, [error]);

  // Page inconnue : c'est la page « introuvable » du site qui s'affiche.
  if (isRouteErrorResponse(error) && error.status === 404) throw error;

  // Fonctionnalité hors forfait : explication et accès à l'abonnement, pas une panne.
  if (error instanceof PageLoadError && error.code === "PLAN_FEATURE_REQUIRED") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Card className="w-full max-w-md p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200/70">
            <Icon name="lock" className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">Non inclus dans votre forfait</h2>
          <p className="mt-1 text-sm text-slate-500">{error.message}</p>
          <div className="mt-6 flex flex-col-reverse justify-center gap-2 sm:flex-row">
            <LinkButton href="/dashboard" variant="secondary">
              Tableau de bord
            </LinkButton>
            <LinkButton href="/abonnement">Voir les forfaits</LinkButton>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-md p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-inset ring-red-200/70">
          <Icon name="alertCircle" className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900">Une erreur est survenue</h2>
        <p className="mt-1 text-sm text-slate-500">
          Cette page n&apos;a pas pu s&apos;afficher correctement. Vous pouvez réessayer.
        </p>
        <div className="mt-6 flex flex-col-reverse justify-center gap-2 sm:flex-row">
          <LinkButton href="/dashboard" variant="secondary">
            Tableau de bord
          </LinkButton>
          <Button onClick={() => void revalidator.revalidate()}>Réessayer</Button>
        </div>
      </Card>
    </div>
  );
}
