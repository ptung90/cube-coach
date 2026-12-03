import { getLesson, shortTitle } from "../src/data/lesson";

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
