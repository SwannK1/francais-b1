import type { Lesson } from "@/lib/pedagogy/types";

type LessonIndex = Pick<Lesson, "id"> & {
  activities: { exercises: { id: string }[] }[];
};

/** A partial lesson takes precedence over a skipped one. Old exercise IDs never count. */
export function resumePoint(lessons: LessonIndex[], completed: readonly string[]) {
  const done = new Set(completed);
  const items = lessons.map((lesson) => {
    const exercises = lesson.activities.flatMap((activity) => activity.exercises);
    const index = exercises.findIndex((exercise) => !done.has(exercise.id));
    const attempted = exercises.filter((exercise) => done.has(exercise.id)).length;
    return { lessonId: lesson.id, exercises, index, attempted };
  });
  const pending = items.filter((item) => item.index !== -1);
  const next = pending.find((item) => item.attempted > 0) ?? pending[0];
  return {
    attempted: items.reduce((count, item) => count + item.attempted, 0),
    next: next ? {
      lessonId: next.lessonId,
      exerciseId: next.exercises[next.index].id,
      number: next.index + 1,
      total: next.exercises.length,
    } : null,
  };
}
