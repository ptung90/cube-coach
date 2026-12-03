import recorded from "../src/voice/phrases.json";
import { allPhrases, clipId, VOICED_COURSES } from "../src/voice/phrases";

/** Clip ids present on disk, from file names like ../public/voice/0a1b2c3d.mp3. */
const onDisk = Object.keys(import.meta.glob("../public/voice/*.mp3")).map((f) => f.slice(-12, -4));
const HOW = "run `npm run voice` to refresh the list and record the clips";

test("clip ids are stable and distinct", () => {
  expect(clipId("Phải lên")).toBe(clipId("Phải lên"));
  expect(clipId("Phải lên")).not.toBe(clipId("Phải xuống"));
  expect(clipId("Phải lên")).toMatch(/^[0-9a-f]{8}$/);
  const ids = allPhrases().map(clipId);
  expect(new Set(ids).size).toBe(ids.length);
});

test("spoken sentences never carry a child's name", () => {
  expect(allPhrases().some((t) => t.includes("{"))).toBe(false);
});

test(`the recorded list matches what the app speaks (${HOW})`, () => {
  const wanted = Object.fromEntries(allPhrases().map((t) => [clipId(t), t]));
  expect(recorded).toEqual(wanted);
});

test(`every sentence has a clip and no clip is left over (${HOW})`, () => {
  const ids = allPhrases().map(clipId);
  expect(ids.filter((id) => !onDisk.includes(id))).toEqual([]);
  expect(onDisk.filter((id) => !ids.includes(id))).toEqual([]);
});

test("every CFOP dễ hold and step intro is spoken", async () => {
  const { getLesson } = await import("../src/data/lesson");
  const { caseHold, stepIntro } = await import("../src/voice/phrases");
  const all = new Set(allPhrases());
  for (const layer of getLesson("3x3", "cfop2").layers) {
    for (const step of layer.steps) {
      expect(all.has(stepIntro(step, undefined, "3x3")), step.id).toBe(true);
      for (const c of step.cases) expect(all.has(caseHold(c)), `${step.id}/${c.id}`).toBe(true);
    }
  }
});

test("CFOP đủ has no voice: its course is not among the voiced ones", () => {
  expect(VOICED_COURSES.some((c) => c.method === "cfop")).toBe(false);
  expect(VOICED_COURSES.length).toBe(3);
});
