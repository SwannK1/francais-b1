import { afterEach, describe, expect, it, vi } from "vitest";

const stable = "https://francais-b1.vercel.app";
const generated = "francais-b1-deployment.example";
const alias = "francais-b1-team.example";

describe("adresse publique du référencement", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it.each([
    [generated, undefined, undefined, undefined, stable],
    [generated, "francais-b1.vercel.app", "production", undefined, stable],
    [generated, alias, "production", "https://public.example/", "https://public.example"],
    [undefined, undefined, undefined, undefined, stable],
    [generated, alias, "preview", undefined, stable],
    [undefined, alias, "production", "", stable],
  ])("déploiement %s, alias %s, contexte %s, domaine configuré %s", async (host, prod, env, configured, expected) => {
    vi.stubEnv("VERCEL_URL", host);
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", prod);
    vi.stubEnv("VERCEL_ENV", env);
    vi.stubEnv("NEXT_PUBLIC_APP_URL", configured);
    const { SITE_URL } = await import("./site");
    const { default: robots } = await import("@/app/robots");
    expect(SITE_URL).toBe(expected);
    expect(robots().sitemap).toBe(`${expected}/sitemap.xml`);
  });
});
