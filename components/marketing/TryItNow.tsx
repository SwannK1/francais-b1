"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button-styles";
import AudioExercise from "@/components/pedagogy/AudioExercise";
import { HOMEPAGE_PREVIEW_EXERCISE } from "@/lib/pedagogy/data/homepage-preview";
import { trackEvent } from "@/lib/analytics/client";

/** Le nouvel essai réinitialise uniquement l'exemple, sans toucher au parcours. */
export default function TryItNow() {
  const [answered, setAnswered] = useState<boolean | null>(null);
  const [attempt, setAttempt] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);

  function retry() {
    setAnswered(null);
    setAttempt((n) => n + 1);
    title.current?.focus();
  }

  return (
    <section id="essayer" className="pf-dialogue" aria-labelledby="dialogue-a1">
      <p className="pf-repere">Exercice A1 · Sans inscription</p>
      <h2 id="dialogue-a1" ref={title} tabIndex={-1}>À la boulangerie</h2>
      <p className="pf-consigne">Écoute ou lis le dialogue. Choisis le prix annoncé.</p>
      <AudioExercise
        key={attempt}
        recordedVoiceAvailable={false}
        exercise={HOMEPAGE_PREVIEW_EXERCISE}
        onExerciseAnswered={(correct) => {
          setAnswered(correct);
          trackEvent("exercise_completed", {
            exerciseId: HOMEPAGE_PREVIEW_EXERCISE.id,
            exerciseType: HOMEPAGE_PREVIEW_EXERCISE.type,
            correct,
          });
        }}
      />
      {answered !== null && (
        <div className="pf-suite">
          <p role="status">{answered
            ? "Bien joué ! Tu as reconnu le prix de la commande."
            : "Relis la dernière phrase de la vendeuse. Quel prix annonce-t-elle ?"}</p>
          <button type="button" className={buttonClasses(answered ? "secondary" : "primary")} onClick={retry}>
            Refaire l’exercice
          </button>
          <Link
            prefetch={false}
            href="/test-niveau"
            className={buttonClasses(answered ? "primary" : "secondary")}
            onClick={() => trackEvent("primary_cta_clicked", { source: "homepage_preview" })}
          >
            Tester mon niveau
          </Link>
        </div>
      )}
    </section>
  );
}
