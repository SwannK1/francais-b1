import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import PrimaryCta from "@/components/marketing/PrimaryCta";
import HeroSessionPreview from "@/components/marketing/HeroSessionPreview";
import TryItNow from "@/components/marketing/TryItNow";

export default function Hero() {
  return (
    <section className="pf-intro" aria-labelledby="titre-parcours">
      <Container className="pf-colonnes">
        <div className="pf-accueil">
          <p className="pf-repere">Français du quotidien · A1 à B1</p>
          <h1 id="titre-parcours">Apprends le français pour vivre en France.</h1>
          <p className="pf-accroche">
            Faire ses courses, parler au travail, prendre rendez-vous. Entraîne-toi avec des dialogues et des exercices corrigés.
          </p>
          <div className="pf-entrees">
            <PrimaryCta size="lg" startLabel="Tester mon niveau" source="hero" />
            <Button href="#niveaux" prefetch={false} variant="secondary" size="lg">Voir le parcours</Button>
          </div>
          <HeroSessionPreview className="mt-6" />
        </div>
        <TryItNow />
      </Container>
    </section>
  );
}
