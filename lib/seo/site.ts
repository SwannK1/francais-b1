/**
 * Source de vérité unique pour les constantes SEO transverses (URL du site,
 * nom de marque, description par défaut) — utilisées par `app/layout.tsx`,
 * `app/sitemap.ts`, `app/robots.ts` et les `generateMetadata` des pages
 * dynamiques, pour ne jamais dupliquer ces valeurs.
 *
 * Les URL canoniques et les aperçus sociaux utilisent toujours une adresse
 * publique stable : `NEXT_PUBLIC_APP_URL` configurée explicitement, sinon
 * le domaine public actuel du projet. Les variables Vercel automatiques
 * peuvent désigner un déploiement individuel ou un alias technique et ne
 * doivent pas remplacer cette adresse canonique. Les liens d'authentification
 * restent gérés séparément par `resolveAppOrigin` dans app/actions/auth.ts.
 */

const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
export const SITE_URL = configuredUrl || "https://francais-b1.vercel.app";

export const SITE_NAME = "ParcoursFR";

export const SITE_DESCRIPTION =
  "Apprends le français pour vivre en France avec plus d'autonomie : teste ton niveau, suis un parcours guidé de A1 à B1 et entraîne-toi au français utile du quotidien, du travail et des démarches.";
