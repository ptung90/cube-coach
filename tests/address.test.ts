import { pronoun, youSay } from "../src/address";

const kid = { id: "a", name: "Bin", avatar: "🐯", birthYear: 2019 };
const adult = { id: "b", name: "Tùng", avatar: "🦁", birthYear: 1990 };
const unknown = { id: "c", name: "Na", avatar: "🐰" };

test("children are 'con', adults are 'bạn', unknown year defaults to 'con'", () => {
  expect(pronoun(kid, 2026)).toBe("con");
  expect(pronoun(adult, 2026)).toBe("bạn");
  expect(pronoun(unknown, 2026)).toBe("con");
  expect(pronoun(undefined, 2026)).toBe("con");
});

test("16 is the switch point", () => {
  expect(pronoun({ ...kid, birthYear: 2011 }, 2026)).toBe("con");
  expect(pronoun({ ...kid, birthYear: 2010 }, 2026)).toBe("bạn");
});

test("youSay fills {you} and {You}", () => {
  expect(youSay("Chào {name}. {You} học tầng nào?", adult, 2026)).toBe("Chào Tùng. Bạn học tầng nào?");
  expect(youSay("Khối của {you} giống hình nào?", kid, 2026)).toBe("Khối của con giống hình nào?");
});
