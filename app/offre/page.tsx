import type { Metadata, ResolvingMetadata } from "next";
import { SITE_NAME } from "@/lib/seo/site";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/ui/Container";
import Card from "@/components/ui/Card";
import { CheckIcon } from "@/components/ui/icons";
import CheckoutButton from "@/components/commerce/CheckoutButton";
import ManageSubscriptionButton from "@/components/commerce/ManageSubscriptionButton";
import { MAIN_PLAN, FREE_PLAN_FEATURES } from "@/lib/commerce/plans";
import { isPaymentConfigured } from "@/lib/commerce/stripe";
import { isPremiumActive } from "@/lib/commerce/access";
import { getCurrentUser } from "@/lib/auth/dal";
import ViewTracker from "@/lib/analytics/ViewTracker";

const title = "Offre de français A1 à B1";
const description =
  "Compare la découverte gratuite et l’accès complet à ParcoursFR. Entraîne-toi à l’oral et à l’écrit avec des grilles d’auto-évaluation et des examens blancs.";

export async function generateMetadata(
  _props: PageProps<"/offre">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph, twitter } = await parent;
  const socialTitle = `${title} — ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: "/offre" },
    openGraph: {
      title: socialTitle,
      description,
      url: "/offre",
      siteName: SITE_NAME,
      locale: "fr_FR",
      type: "website",
      images: openGraph?.images ?? [],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: twitter?.images ?? [],
    },
  };
}

export default async function OffrePage() {
  const paymentReady = isPaymentConfigured();
  const user = await getCurrentUser();
  const alreadyPremium = isPremiumActive(user?.premiumUntil);

  return (
    <>
      <ViewTracker
        event="premium_offer_viewed"
        properties={{ isPremium: alreadyPremium, authenticated: Boolean(user) }}
      />
      <Header />
      <main id="main-content">
        <Container className="py-16 sm:py-24">
          <Link href="/aujourdhui" className="text-sm font-medium text-primary hover:underline">
            ← Retour à Aujourd&apos;hui
          </Link>

          <div className="mx-auto mt-8 max-w-2xl text-center">
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Une formation complète de A1 à B1, une seule offre
            </h1>
            <p className="mt-4 text-muted-foreground">
              Pas d&apos;abonnements multiples à comparer. Un accès gratuit pour essayer, un accès
              complet pour progresser jusqu&apos;au niveau B1 et au DELF B1.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-4xl gap-6 sm:grid-cols-2">
            <Card>
              <h2 className="text-lg font-semibold text-foreground">Découverte gratuite</h2>
              <p className="mt-1 text-3xl font-bold text-foreground">0 €</p>
              <ul className="mt-6 space-y-3 text-left">
                {FREE_PLAN_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-foreground">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                href="/test-niveau"
                className="mt-8 inline-flex items-center text-sm font-semibold text-primary hover:underline"
              >
                Commencer gratuitement
              </Link>
            </Card>

            <Card className="border-primary/40 ring-1 ring-primary/20">
              <h2 className="text-lg font-semibold text-foreground">{MAIN_PLAN.name}</h2>
              <p className="mt-1">
                <span className="text-3xl font-bold text-foreground">{MAIN_PLAN.priceLabel}</span>
                <span className="text-muted-foreground"> / {MAIN_PLAN.interval}</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{MAIN_PLAN.tagline}</p>
              <ul className="mt-6 space-y-3 text-left">
                {MAIN_PLAN.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-foreground">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    {feature}
                  </li>
                ))}
              </ul>

              {alreadyPremium ? (
                <>
                  <p className="mt-8 rounded-lg bg-success/10 p-3 text-sm font-medium text-success">
                    Tu as déjà l&apos;accès complet
                    {user?.premiumUntil
                      ? ` — actif jusqu'au ${new Date(user.premiumUntil).toLocaleDateString("fr-FR")}.`
                      : "."}
                  </p>
                  <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                    <Link
                      href="/aujourdhui"
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      Continuer mon parcours
                    </Link>
                    <ManageSubscriptionButton size="md" />
                  </div>
                </>
              ) : paymentReady ? (
                <CheckoutButton label={MAIN_PLAN.ctaLabel} className="mt-8 w-full" source="offre_page" />
              ) : (
                <p className="mt-8 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                  Le paiement en ligne n&apos;est pas encore activé sur cet environnement. Contacte-nous
                  pour souscrire.
                </p>
              )}
            </Card>
          </div>

          <p className="mx-auto mt-8 max-w-2xl text-center text-xs text-muted-foreground">
            Prix exprimé en euros, régime de TVA applicable précisé dans les conditions générales de
            vente. Abonnement sans engagement, résiliable à tout moment. Voir les{" "}
            <Link href="/cgv" className="underline hover:text-foreground">
              conditions générales de vente
            </Link>{" "}
            et la{" "}
            <Link href="/faq" className="underline hover:text-foreground">
              FAQ
            </Link>
            .
          </p>
        </Container>
      </main>
      <Footer />
    </>
  );
}
