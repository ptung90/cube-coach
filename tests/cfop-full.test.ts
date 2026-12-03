import { getLesson, shortTitle, nextInCourse } from "../src/data/lesson";

const cfop = getLesson("3x3", "cfop");

test("Cross layer: beginner ids and content, international names", () => {
  const [cross] = cfop.layers;
  expect(cross.id).toBe("layer-1");
  expect([cross.title, cross.subtitle]).toEqual(["Cross", "Dấu thập"]);
  expect(cross.steps.map((s) => s.title)).toEqual(["Daisy · Bông hoa", "Cross · Dấu cộng trắng"]);
  const basic = getLesson().layers[0].steps;
  cross.steps.forEach((s, i) => expect({ ...s, title: "" }).toEqual({ ...basic[i], title: "" }));
});

test("the beginner lesson keeps its own titles", () => {
  expect(getLesson().layers[0].title).toBe("Tầng 1");
  expect(getLesson().layers[0].steps.map((s) => s.title)).toEqual(["Bông hoa", "Dấu cộng trắng", "Góc trắng"]);
});

test("shortTitle keeps the standard part", () => {
  expect(shortTitle("Lightning · Tia chớp")).toBe("Lightning");
  expect(shortTitle("Tầng 1")).toBe("Tầng 1");
});

describe("nextInCourse (CFOP đủ drills each case in turn)", () => {
  const [cross] = cfop.layers;
  const daisy = cross.steps[0];
  const whiteCross = cross.steps[1];
  test("next case in the step", () => {
    expect(nextInCourse("3x3", "cfop", "layer-1", "daisy", daisy.cases[0].id)).toEqual({
      kind: "case",
      caseId: daisy.cases[1].id,
      name: daisy.cases[1].name,
    });
  });
  test("after the last case of a step: the next step", () => {
    expect(nextInCourse("3x3", "cfop", "layer-1", "daisy", daisy.cases.at(-1)!.id)).toEqual({
      kind: "step",
      layerId: "layer-1",
      stepId: "white-cross",
      title: "Cross · Dấu cộng trắng",
    });
  });
  test("after the last case of the course: nothing", () => {
    const last = cfop.layers.at(-1)!.steps.at(-1)!;
    expect(nextInCourse("3x3", "cfop", cfop.layers.at(-1)!.id, last.id, last.cases.at(-1)!.id)).toBeNull();
  });
  test("after the last case of a layer: the next layer's first step", () => {
    if (cfop.layers.length < 2) return; // until F2L lands
    expect(nextInCourse("3x3", "cfop", "layer-1", "white-cross", whiteCross.cases.at(-1)!.id)).toMatchObject({
      kind: "step",
      layerId: cfop.layers[1].id,
      stepId: cfop.layers[1].steps[0].id,
    });
  });
});
