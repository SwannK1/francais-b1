import { describe, it, expect } from "vitest";
import { resumePoint } from "./resume-point";

const a = { id: "a", activities: [{ exercises: [{id:"A"}] }] };
const b = { id: "b", activities: [{ exercises: [{id:"B"},{id:"C"}] }, { exercises: [{id:"D"}] }] };
const lessons = [a, b];
describe("reprise des exercices", () => {
  it("ignore les références retirées du catalogue", () => {
    expect(resumePoint(lessons, ["old"]).attempted).toBe(0);
  });
  it("reprend une leçon commencée avant une leçon sautée", () => {
    expect(resumePoint(lessons, ["B"]).next).toEqual({lessonId:"b",exerciseId:"C",number:2,total:3});
  });
  it("cherche dans toutes les activités", () => {
    expect(resumePoint(lessons, ["A","B","C"]).next?.number).toBe(3);
  });
  it("continue sur la première leçon restante", () => {
    expect(resumePoint(lessons, ["A"]).next?.exerciseId).toBe("B");
  });
  it("ne double pas une nouvelle tentative", () => {
    expect(resumePoint(lessons, ["B","B"]).attempted).toBe(1);
  });
  it("garde les étapes manquées accessibles", () => {
    expect(resumePoint(lessons, ["B","C","D"]).next?.exerciseId).toBe("A");
  });
  it("n'invente aucun exercice en fin de parcours", () => {
    expect(resumePoint(lessons, ["A","B","C","D"]).next).toBeNull();
    expect(resumePoint([], []).next).toBeNull();
  });
});
