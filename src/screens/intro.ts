import { el, header, rightSide, findChild, type Cleanup, type Deps } from "../ui";
import { introCards, courseField } from "../router";
import { getLesson, facesInLesson } from "../data/lesson";
import { createThumb } from "../cube/thumb";
import { mountIntroPlayer, type IntroPlayer } from "../cube/intro-player";
import { moveArrow, moveLabelVi, parseAlg, type Move } from "../cube/moves";
import type { Focus } from "../cube/mask";
import type { CubeKind, Method } from "../cube/kind";
import { introSay, moveSay, PIECE_SAY } from "../voice/phrases";
import { layerRoute } from "./layers";

const ALL: Focus = { regular: ["white-edges", "white-corners", "middle-edges", "yellow-edges", "yellow-corners"] };
const PIECES: { key: keyof typeof PIECE_SAY; label: string; focus: Focus }[] = [
  { key: "center", label: "Tâm", focus: { regular: [] } }, // centres are always coloured
  { key: "edge", label: "Cạnh", focus: { regular: ["white-edges", "middle-edges", "yellow-edges"] } },
  { key: "corner", label: "Góc", focus: { regular: ["white-corners", "yellow-corners"] } },
];
const ALL_2X2: Focus = { regular: ["white-corners", "yellow-corners"] };
const TITLES: Record<CubeKind, string[]> = {
  "3x3": ["Tâm · Cạnh · Góc", "Tâm không bao giờ đổi chỗ", "Trắng ở dưới, vàng ở trên", "Thử xoay nhé", "Ba tầng là xong"],
  "2x2": ["Chỉ có góc", "Trắng ở dưới, vàng ở trên", "Thử xoay nhé", "Hai tầng là xong"],
};
/** 3×3 card 2: a few turns to show that the centres never move. */
const SHOW_ALG = "R U F' L D'";
/** 2×2 card 1: two slow turns to show the corners moving. */
const SHOW_ALG_2X2 = "R U";

/** Which kind of content each card shows. */
type CardKind = "pieces" | "watch" | "hold" | "turn" | "layers";
const CARDS: Record<CubeKind, CardKind[]> = {
  "3x3": ["pieces", "watch", "hold", "turn", "layers"],
  "2x2": ["watch", "hold", "turn", "layers"],
};

/** "Làm quen" card n (1..introCards(cube)): one picture, one short line, one spoken sentence. */
export function renderIntro(
  root: HTMLElement,
  deps: Deps,
  childId: string,
  card: number,
  cube: CubeKind = "3x3",
  method: Method = "basic",
): Cleanup {
  const child = findChild(deps, childId);
  const on = courseField(cube, method);
  const total = introCards(cube);
  const kind = CARDS[cube][card - 1];
  const all = cube === "2x2" ? ALL_2X2 : ALL;
  const say = (t: string) => deps.speech.speak(t);
  const go = (n: number) => deps.navigate({ name: "intro", childId, card: n, ...on });
  const layers = getLesson(cube, method).layers;

  const cubeBox = el("div", { class: "case-cube-box intro-cube-box" });
  const extra = el("div", { class: "intro-extra" });
  let player: IntroPlayer | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const bigCube = (focus: Focus) => {
    player = mountIntroPlayer(cubeBox, focus, cube);
    const p = player;
    cubeBox.append(el("button", { class: "pill view-reset", onclick: () => p.resetView() }, "🎯 Về góc chuẩn"));
    return p;
  };
  const thumbs = (items: { node: HTMLElement; caption: string; onclick?: () => void }[]) =>
    cubeBox.append(
      el(
        "div",
        { class: "intro-thumbs" },
        ...items.map((it) =>
          el(it.onclick ? "button" : "div", { class: "intro-thumb", onclick: it.onclick ?? null }, it.node, el("span", {}, it.caption)),
        ),
      ),
    );

  if (kind === "pieces") {
    const p = bigCube(PIECES[0].focus);
    const chips = PIECES.map((pc) =>
      el("button", {
        class: "pill piece-chip",
        onclick: () => {
          p.setFocus(pc.focus);
          chips.forEach((c) => c.classList.toggle("picked", c === chipOf(pc.key)));
          say(PIECE_SAY[pc.key]);
        },
      }, pc.label),
    );
    const chipOf = (k: string) => chips[PIECES.findIndex((pc) => pc.key === k)];
    chips[0].classList.add("picked");
    extra.append(el("div", { class: "piece-chips" }, ...chips));
  } else if (kind === "watch") {
    const p = bigCube(all);
    const replay = () => {
      if (timer) clearTimeout(timer); // a tap replaces the automatic start
      timer = null;
      p.reset();
      void p.play(cube === "2x2" ? SHOW_ALG_2X2 : SHOW_ALG);
    };
    timer = setTimeout(replay, 900); // let the solved cube show first
    extra.append(el("button", { class: "pill pill-main", onclick: replay }, "▶ Xem lại"));
  } else if (kind === "hold") {
    thumbs([
      { node: createThumb("", all, "bottom", cube), caption: "Trắng ở dưới" },
      { node: createThumb("", all, "top", cube), caption: "Vàng ở trên" },
    ]);
  } else if (kind === "turn") {
    const p = bigCube(all);
    const arrow = el("span", { class: "big-arrow" }, "👀");
    const label = el("span", { class: "big-label" }, "Chạm một nút");
    const note = el("span", { class: "big-notation" });
    const now = el("div", { class: "now" }, arrow, el("span", { class: "now-text" }, label, note));
    const turnBtn = (m: Move) =>
      el("button", {
        class: "ctl turn-btn",
        ariaLabel: moveLabelVi(m),
        onclick: () => {
          p.turn(m);
          arrow.textContent = moveArrow(m);
          label.textContent = moveLabelVi(m);
          note.textContent = m.text;
          say(moveSay(m, false));
        },
      }, `${moveArrow(m)} ${m.text}`);
    const rows = facesInLesson(cube, method).map((f) => {
      const [cw, ccw] = parseAlg(`${f} ${f}'`);
      return el("div", { class: "turn-row" }, turnBtn(cw), turnBtn(ccw));
    });
    const back = el("button", {
      class: "pill",
      onclick: () => {
        p.reset();
        arrow.textContent = "👀";
        label.textContent = "Chạm một nút";
        note.textContent = "";
      },
    }, "↺ Về như cũ");
    extra.append(now, el("div", { class: "turn-grid" }, ...rows), back);
  } else {
    thumbs(
      layers.map((layer) => {
        const last = layer.steps[layer.steps.length - 1].goalShow;
        return {
          node: createThumb(last.setup ?? "", last.focus, last.view, cube),
          caption: layer.title,
          onclick: () => deps.navigate(layerRoute(layer, childId, cube, method)),
        };
      }),
    );
  }

  const dots = el(
    "div",
    { class: "intro-dots", ariaLabel: `Thẻ ${card} trên ${total}` },
    ...Array.from({ length: total }, (_, i) =>
      el("button", { class: `intro-dot${i + 1 === card ? " on" : ""}`, ariaLabel: `Thẻ ${i + 1}`, onclick: () => go(i + 1) }),
    ),
  );
  const prev = el("button", { class: "pill", disabled: card === 1, onclick: () => go(card - 1) }, "‹ Lùi");
  const next =
    card < total
      ? el("button", { class: "pill pill-main", onclick: () => go(card + 1) }, "Tiếp ›")
      : el("button", { class: "pill pill-main", onclick: () => deps.navigate(layerRoute(layers[0], childId, cube, method)) }, "Bắt đầu Tầng 1 ›");

  root.replaceChildren(
    header("Làm quen", () => deps.navigate({ name: "layers", childId, ...on }), rightSide(deps, childId)),
    el(
      "main",
      { class: "page case-page intro-page" },
      cubeBox,
      el(
        "div",
        { class: "case-side" },
        el(
          "p",
          { class: "hold intro-title" },
          el("span", {}, TITLES[cube][card - 1]),
          el("button", { class: "speak", ariaLabel: "Đọc", onclick: () => say(introSay(card, child, cube)) }, "🔊"),
        ),
        extra,
        el("div", { class: "intro-nav" }, prev, dots, next),
      ),
    ),
  );

  say(introSay(card, child, cube));
  return () => {
    if (timer) clearTimeout(timer);
    (player as IntroPlayer | null)?.destroy();
  };
}
