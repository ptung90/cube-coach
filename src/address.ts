import type { Child } from "./store";

/** Age from which the app says "bạn" instead of "con". */
export const ADULT_AGE = 16;

export function pronoun(child: Child | undefined, year = new Date().getFullYear()): "con" | "bạn" {
  if (!child?.birthYear) return "con";
  return year - child.birthYear >= ADULT_AGE ? "bạn" : "con";
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Fill {you}, {You} and {name} for the person using the app. */
export function youSay(template: string, child: Child | undefined, year?: number): string {
  const p = pronoun(child, year);
  return template
    .replaceAll("{You}", cap(p))
    .replaceAll("{you}", p)
    .replaceAll("{name}", child?.name ?? "");
}
