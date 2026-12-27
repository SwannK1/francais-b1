"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/button-styles";
import { CheckIcon, FlagIcon } from "@/components/ui/icons";
import LevelBadge from "@/components/pedagogy/LevelBadge";
import ExerciseCard from "@/components/pedagogy/ExerciseCard";
import ProgressBar from "@/components/pedagogy/ProgressBar";
import Breadcrumbs from "@/components/pedagogy/Breadcrumbs";
import { cn } from "@/lib/cn";
import { getStageById } from "@/lib/pedagogy/data/parcours-stages";
import { PUBLIC_MODULES } from "@/lib/pedagogy/data/modules-public";
import { countModuleExercises, findExerciseInModule } from "@/lib/pedagogy/logic/module-structure";
import { getModuleCompletionRate, getModuleProgress, isModuleReviewed } from "@/lib/pedagogy/logic/progress";
import { getNextModule } from "@/lib/pedagogy/logic/recommendation";
import { resumePoint } from "@/lib/pedagogy/logic/resume-point";
import { useProgress } from "@/lib/pedagogy/useProgress";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canAccess } from "@/lib/commerce/access";
import { trackEvent } from "@/lib/analytics/client";
import type { Lesson, LessonStepType, Module, VocabularyCategory } from "@/lib/pedagogy/types";

const VOCAB_CATEGORY_LABELS: Record<VocabularyCategory, string> = {
  principal: "Vocabulaire principal",
  expression: "Expressions utiles",
  verbe: "Verbes utiles",
  connecteur: "Connecteurs utiles",
};

const VOCAB_CATEGORY_ORDER: VocabularyCategory[] = ["principal", "expression", "verbe", "connecteur"];

const LESSON_STEP_LABELS: Record<LessonStepType, string> = {
  decouvrir: "Découvrir",
  comprendre: "Comprendre",
  ecoute: "Écouter",
  entrainement: "S'entraîner",
  ecriture: "Produire",
  evaluation: "Valider",
};

type Step =
  | { kind: "situation" }
  | { kind: "vocabulary" }
  | { kind: "lesson"; lesson: Lesson };

/** Référence stable pour éviter de recréer un tableau vide à chaque rendu (dépendance de useEffect). */
const EMPTY_LESSON_IDS: string[] = [];

function buildSteps(mod: Module): Step[] {
  const steps: Step[] = [];
  if (mod.situation) steps.push({ kind: "situation" });
  if (mod.vocabulary && mod.vocabulary.length > 0) steps.push({ kind: "vocabulary" });
  for (const lesson of mod.lessons) steps.push({ kind: "lesson", lesson });
  return steps;
}

function stepTitle(step: Step): string {
  if (step.kind === "situation") return "Découvrir";
  if (step.kind === "vocabulary") return "Vocabulaire";
  return LESSON_STEP_LABELS[step.lesson.type];
}

/** Reprend au premier pas non terminé si l'apprenant a déjà commencé, sinon débute au début. */
function getInitialStepIndex(steps: Step[], completedLessonIds: string[]): number {
  if (completedLessonIds.length === 0) return 0;
  const index = steps.findIndex(
    (step) => step.kind === "lesson" && !completedLessonIds.includes(step.lesson.id)
  );
  return index === -1 ? steps.length - 1 : index;
}

export default function ModuleExperience({ mod }: { mod: Module }) {
  const { progress, recordResult, toggleReview } = useProgress();
  const { user } = useAuth();

  const moduleProgress = getModuleProgress(progress, mod.id);
  const completionRate = getModuleCompletionRate(progress, mod.id, countModuleExercises(mod));
  const completedLessonIds = moduleProgress?.completedLessonIds ?? EMPTY_LESSON_IDS;
  const stage = getStageById(mod.stageId);

  /**
   * Après le dernier pas du module, on propose directement le module suivant
   * du parcours (`getNextModule`) plutôt qu'un renvoi générique vers le bilan :
   * l'apprenant vient de terminer une ressource, il doit pouvoir enchaîner sur
   * la suivante en un clic. Si ce module est verrouillé (offre complète), on
   * l'annonce plutôt que de faire découvrir un `PremiumLock` sans contexte.
   * S'il n'y a plus de module suivant, direction le bilan de progression.
   */
  const next = getNextModule(progress, PUBLIC_MODULES);
  const nextIsLocked = next
    ? !canAccess({ kind: "module", slug: next.module.slug }, user?.premiumUntil)
    : false;
  const nextHref = !next || next.module.id === mod.id ? "/progression" : nextIsLocked ? "/offre" : `/parcours/module/${next.module.slug}`;
  const nextLabel = !next || next.module.id === mod.id
    ? "Voir ma progression"
    : nextIsLocked
      ? "Débloquer la suite du parcours"
      : `Module suivant : ${next.module.title} →`;

  // Mini-bilan de fin de module (voir plus bas) : suggestion de prochaine
  // étape, jamais un module verrouillé — même garde-fou que `/parcours`.
  const nextTarget = getNextModule(progress, PUBLIC_MODULES, {
    isAccessible: (m) => canAccess({ kind: "module", slug: m.slug }, user?.premiumUntil),
  });

  const steps = useMemo(() => buildSteps(mod), [mod]);

  const completedExercises = moduleProgress?.completedExerciseIds ?? EMPTY_LESSON_IDS;
  const { attempted, next: pending } = resumePoint(mod.lessons, completedExercises);
  const pendingStep = steps.findIndex((s) => s.kind === "lesson" && s.lesson.id === pending?.lessonId);
  const initialStep = attempted > 0 && pendingStep >= 0
    ? pendingStep
    : getInitialStepIndex(steps, completedLessonIds);
  // Follow restored progress until the learner has navigated or answered.
  const [selectedStep, setStepIndex] = useState<number | null>(null);
  const stepIndex = selectedStep ?? initialStep;
  const step = steps[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === steps.length - 1;
  const currentExercises = step.kind === "lesson"
    ? step.lesson.activities.flatMap((a) => a.exercises)
    : [];
  const pendingRef = useRef<HTMLDivElement>(null);
  const [focusRequest, requestFocus] = useState(0);
  const previousRequest = useRef(0);

  function jumpToPending() {
    if (pendingStep < 0) return;
    setStepIndex(pendingStep);
    requestFocus((count) => count + 1);
  }

  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const jump = previousRequest.current !== focusRequest;
    previousRequest.current = focusRequest;
    const target = jump ? pendingRef.current ?? headingRef.current : headingRef.current;
    target?.scrollIntoView({ block: "start", behavior: "instant" });
    target?.focus({ preventScroll: true });
  }, [stepIndex, focusRequest]);

  // `module_started` : une fois par module réellement ouvert (pas à chaque
  // rerender). `trackedLessonIdsRef` est réinitialisé quand le module change,
  // pour que `lesson_started` puisse à nouveau se déclencher sur un nouveau module.
  const trackedModuleIdRef = useRef<string | null>(null);
  const trackedLessonIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (trackedModuleIdRef.current === mod.id) return;
    trackedModuleIdRef.current = mod.id;
    trackedLessonIdsRef.current = new Set();
    trackEvent("module_started", { moduleId: mod.id });
  }, [mod.id]);

  // `lesson_started` : une fois par leçon réellement atteinte dans cette visite du module.
  useEffect(() => {
    if (step.kind !== "lesson") return;
    if (trackedLessonIdsRef.current.has(step.lesson.id)) return;
    trackedLessonIdsRef.current.add(step.lesson.id);
    trackEvent("lesson_started", { moduleId: mod.id, lessonId: step.lesson.id });
  }, [step, mod.id]);

  // `module_completed` : uniquement sur la transition réelle vers "terminé"
  // (dérivée de la vraie logique métier dans `logic/progress.ts`), jamais au
  // premier rendu d'un module déjà terminé lors d'une session précédente.
  const prevModuleCompletionRef = useRef<{ moduleId: string; completed: boolean } | null>(null);
  useEffect(() => {
    const isCompleted = moduleProgress?.completed ?? false;
    const prev = prevModuleCompletionRef.current;
    if (prev && prev.moduleId === mod.id && isCompleted && !prev.completed) {
      trackEvent("module_completed", { moduleId: mod.id });
    }
    prevModuleCompletionRef.current = { moduleId: mod.id, completed: isCompleted };
  }, [mod.id, moduleProgress?.completed]);

  function handleExerciseCompleted(exerciseId: string, correct: boolean) {
    const exercise = findExerciseInModule(mod, exerciseId);
    if (!exercise) return;
    setStepIndex(stepIndex);
    recordResult(mod, exercise, correct);
    trackEvent("exercise_completed", {
      moduleId: mod.id,
      exerciseId: exercise.id,
      exerciseType: exercise.type,
      correct,
    });
  }

  function goTo(index: number) {
    setStepIndex(Math.min(Math.max(index, 0), steps.length - 1));
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Parcours", href: "/parcours" },
          ...(stage ? [{ label: stage.title, href: `/parcours/${stage.slug}` }] : []),
          { label: mod.title },
        ]}
      />

      <header>
        <LevelBadge level={mod.level} />
        <h1 className="mt-3 text-2xl font-bold text-foreground">{mod.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{mod.description}</p>
        <ProgressBar value={completionRate} label="Progression du module" className="mt-4" />
      </header>

      <nav aria-label="Étapes du module">
        <ol className="flex flex-wrap gap-2">
          {steps.map((s, index) => {
            const isCurrent = index === stepIndex;
            const isDone =
              s.kind === "lesson" ? completedLessonIds.includes(s.lesson.id) : index < stepIndex;

            return (
              <li key={index}>
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-medium transition-colors",
                    isCurrent
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold",
                      isDone ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {isDone ? <CheckIcon className="h-3 w-3" /> : index + 1}
                  </span>
                  {stepTitle(s)}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <section aria-labelledby="current-step-title">
        <h2
          id="current-step-title"
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-24 text-lg font-semibold text-foreground outline-none"
        >
          {stepIndex + 1}. {stepTitle(step)}
        </h2>

        {attempted > 0 && pending && pendingStep >= 0 ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted p-4">
            <p className="text-sm text-foreground" role="status">
              {attempted} {attempted === 1 ? "exercice fait" : "exercices faits"} sur {countModuleExercises(mod)}.
              {" "}{stepTitle(steps[pendingStep])} · exercice {pending.number} sur {pending.total}.
            </p>
            <button type="button" className={cn(buttonClasses("secondary", "md"), "bg-background")}
              onClick={jumpToPending}>
              Aller à cet exercice
            </button>
          </div>
        ) : null}
        <div className="mt-4 space-y-4">
          {step.kind === "situation" ? (
            <Card>
              <p className="text-sm text-muted-foreground">{mod.situation}</p>
              {mod.examLinks && mod.examLinks.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {mod.examLinks.map((link) => (
                    <Badge key={link} variant="secondary">
                      {link}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </Card>
          ) : null}

          {step.kind === "vocabulary" ? (
            <Card>
              {VOCAB_CATEGORY_ORDER.map((category) => {
                const entries = mod.vocabulary?.filter((entry) => entry.category === category) ?? [];
                if (entries.length === 0) return null;
                return (
                  <div key={category} className="mb-4 last:mb-0">
                    <h3 className="text-sm font-semibold text-foreground">
                      {VOCAB_CATEGORY_LABELS[category]}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {entries.map((entry) => (
                        <Badge key={entry.term} variant="neutral">
                          {entry.term}
                        </Badge>
                      ))}
                    </div>
                  </div>
                );
              })}
            </Card>
          ) : null}

          {step.kind === "lesson" ? (
            <>
              {/*
                `languagePoints` s'affiche sur l'étape qui porte l'explication
                de fond du module. La plupart des modules ont une étape
                `comprendre` dédiée ; certains (contenu construit autour d'un
                dialogue audio) n'ont qu'une étape `ecoute` et pas de
                `comprendre` du tout — restreindre l'affichage à `comprendre`
                seul rendait alors ces points de langue définis mais jamais
                affichés (ex. `b1-discuter-avec-un-proprietaire`). On affiche
                donc aussi sur `ecoute`, mais seulement quand le module n'a
                pas déjà sa propre étape `comprendre` — sinon (ex.
                `b1-prendre-rendez-vous`, qui a les deux étapes) les mêmes
                points de langue apparaîtraient deux fois.
              */}
              {(step.lesson.type === "comprendre" ||
                (step.lesson.type === "ecoute" && !mod.lessons.some((l) => l.type === "comprendre"))) &&
              mod.languagePoints &&
              mod.languagePoints.length > 0 ? (
                <div className="space-y-3">
                  {mod.languagePoints.map((point) => (
                    <Card key={point.title}>
                      <p className="text-sm font-medium text-foreground">{point.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{point.explanation}</p>
                    </Card>
                  ))}
                </div>
              ) : null}

              {step.lesson.type === "evaluation" && mod.miniEvaluationThreshold ? (
                <p className="text-sm text-muted-foreground">
                  Validation du module : {mod.miniEvaluationThreshold}/10 bonnes réponses minimum.
                </p>
              ) : null}

              {step.lesson.activities.map((activity) => (
                <div key={activity.id} className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">{activity.title}</h3>
                  {activity.exercises.map((exercise) => {
                    const number = currentExercises.indexOf(exercise) + 1;
                    const attempted = completedExercises.includes(exercise.id);
                    const label = `Exercice ${number} sur ${currentExercises.length}`;
                    return (
                      <div key={exercise.id}
                        ref={exercise.id === pending?.exerciseId ? pendingRef : undefined}
                        role="group" aria-label={label} tabIndex={-1}
                        className="scroll-mt-24 rounded-xl focus:outline-2 focus:outline-offset-4 focus:outline-primary"
                      >
                        <p className="mb-2 text-sm font-medium text-foreground">
                          {label}{attempted && (moduleProgress?.correctExerciseIds.includes(exercise.id)
                            ? " · Réussi" : " · À revoir")}
                        </p>
                        <ExerciseCard
                          exercise={exercise}
                          onCompleted={(correct) => handleExerciseCompleted(exercise.id, correct)}
                        />
                      </div>
                    );
                  })}
                </div>
              ))}

              {isLastStep && moduleProgress?.completed ? (
                <Card className="border-success/40 bg-success/5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-success">
                    Module terminé
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-foreground">« {mod.title} »</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Tu viens de terminer ce module.
                    {mod.objectives[0]
                      ? ` Tu peux désormais : ${mod.objectives[0].charAt(0).toLowerCase()}${mod.objectives[0].slice(1)}`
                      : ""}
                  </p>

                  {nextTarget ? (
                    <p className="mt-3 text-sm text-foreground">
                      Prochaine étape suggérée :{" "}
                      <Link
                        href={`/parcours/module/${nextTarget.module.slug}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {nextTarget.module.title}
                      </Link>
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href="/progression" className={buttonClasses("primary", "md")}>
                      Voir ma progression
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleReview(mod.id)}
                      className={cn(buttonClasses("secondary", "md"), "gap-1.5")}
                    >
                      <FlagIcon className="h-3.5 w-3.5" />
                      {isModuleReviewed(progress, mod.id)
                        ? "Retirer de « à revoir »"
                        : "Marquer ce module à revoir"}
                    </button>
                  </div>
                </Card>
              ) : null}
            </>
          ) : null}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <button
          type="button"
          onClick={() => goTo(stepIndex - 1)}
          disabled={isFirstStep}
          className={cn(buttonClasses("secondary", "md"), "disabled:opacity-40")}
        >
          ← Précédent
        </button>

        {!isLastStep ? (
          <button type="button" onClick={() => goTo(stepIndex + 1)} className={buttonClasses("primary", "md")}>
            Suivant →
          </button>
        ) : moduleProgress?.completed ? null : pending && pendingStep >= 0 ? (
          <button type="button" onClick={jumpToPending} className={buttonClasses("primary", "md")}>
            Continuer les exercices
          </button>
        ) : (
          // Module pas (encore) marqué terminé même au dernier pas (ex. dernier
          // exercice pas encore répondu) : le mini-bilan ne s'affiche pas dans
          // ce cas, ce lien reste donc le seul moyen de continuer.
          <Link
            href={nextHref}
            onClick={() =>
              trackEvent("resume_clicked", {
                source: "module_end_cta",
                moduleId: next?.module.id,
                recommendationType: !next
                  ? "journey_complete"
                  : next.isResuming
                    ? "resume_in_progress"
                    : "next_new_module",
              })
            }
            className={buttonClasses("primary", "md")}
          >
            {nextLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
