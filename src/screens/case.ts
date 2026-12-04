import { el, header, rightSide, findChild, type Cleanup, type Deps } from "../ui";
import { courseField } from "../router";
import { stepBar } from "./step-bar";
import type { CubeKind, Method } from "../cube/kind";
import { youSay } from "../address";
import { findStep, findCase, caseSetup, caseKey, nextInCourse } from "../data/lesson";
import { mountCasePlayer } from "../cube/player";
import { moveMs } from "../cube/controller";
import { moveArrow, moveLabelVi, parseAlg, type Move } from "../cube/moves";
import { withReverse, playTarget } from "../cube/reverse";
import { suggestPieces, samePiece } from "../cube/marks";
import type { PieceRef } from "../cube/pieces";
import { stepSideNote, PRAISE, caseHold, caseIntro, moveSay, repeatIntro } from "../voice/phrases";

export function renderCase(
  root: HTMLElement,
  deps: Deps,
  childId: string,
  layerId: string,
  stepId: string,
  caseId: string,
  cube: CubeKind = "3x3",
  method: Method = "basic",
): Cleanup {
  const on = courseField(cube, method);
  const step = findStep(layerId, stepId, cube, method)!;
  const c = findCase(layerId, stepId, caseId, cube, method)!;
  const key = caseKey(layerId, stepId, caseId, cube);
  const say = (t: string) => deps.speech.speak(t);
  const child = findChild(deps, childId);
  const you = (t: string) => youSay(t, child);

  const cubeBox = el("div", { class: "case-cube-box" });
  const viewBtn = el("button", { class: "pill view-reset" }, "🎯 Về góc chuẩn");

  const bigArrow = el("span", { class: "big-arrow" });
  const bigLabel = el("span", { class: "big-label" });
  const bigNote = el("span", { class: "big-notation" });
  const now = el("div", { class: "now" }, bigArrow, el("span", { class: "now-text" }, bigLabel, bigNote));

  // The formula, then its inverse: played to the end, the cube shows the case picture again.
  const n = parseAlg(c.alg).length;
  const strip = el("div", { class: "strip" });
  const stripRev = el("div", { class: "strip strip-reverse locked" }, el("span", { class: "strip-label" }, "↩ Ngược"));
  const chips: HTMLButtonElement[] = [];

  const prevBtn = el("button", { class: "ctl", ariaLabel: "Lùi một nước" }, "⏮");
  const nextBtn = el("button", { class: "ctl ctl-main", ariaLabel: "Nước tiếp theo" }, "⏭");
  const playBtn = el("button", { class: "ctl", ariaLabel: "Phát hết" }, "▶");
  const resetBtn = el("button", { class: "ctl", ariaLabel: "Làm lại từ đầu" }, "↺");

  const starBtn = el("button", { class: "star-btn" });
  const paintStar = () => {
    const on = deps.store.isLearned(childId, key);
    starBtn.textContent = on ? you("⭐ {You} thuộc rồi!") : you("☆ {You} thuộc rồi");
    starBtn.classList.toggle("on", on);
  };
  starBtn.onclick = () => {
    const on = deps.store.toggleLearned(childId, key);
    paintStar();
    if (on) say(PRAISE);
  };
  paintStar();

  // CFOP đủ drills every case in order, then moves on to the next step; the other courses follow `next`.
  const nextButton = (label: string, onclick: () => void) => el("button", { class: "pill next-case", hidden: true, onclick }, label);
  let nextCaseBtn: HTMLButtonElement | null = null;
  if (method === "cfop") {
    const n = nextInCourse(cube, method, layerId, stepId, caseId);
    if (n?.kind === "case")
      nextCaseBtn = nextButton(`Tiếp: ${n.name} ›`, () => deps.navigate({ name: "case", childId, layerId, stepId, caseId: n.caseId, ...on }));
    else if (n?.kind === "step")
      nextCaseBtn = nextButton(`Bước tiếp: ${n.title} ›`, () =>
        deps.navigate({ name: "cases", childId, layerId: n.layerId, stepId: n.stepId, ...on }),
      );
  } else {
    const nextCase = c.next ? findCase(layerId, stepId, c.next, cube, method) : undefined;
    if (nextCase)
      nextCaseBtn = nextButton(`Tiếp: ${nextCase.name} ›`, () =>
        deps.navigate({ name: "case", childId, layerId, stepId, caseId: nextCase.id, ...on }),
      );
  }

  const holdLine = el(
    "p",
    { class: "hold" },
    el("span", {}, c.hold),
    el("button", { class: "speak", ariaLabel: "Đọc", onclick: () => say(caseHold(c)) }, "🔊"),
  );

  root.replaceChildren(
    header(c.name, () => deps.navigate({ name: "cases", childId, layerId, stepId, ...on }), rightSide(deps, childId)),
    stepBar(deps, childId, cube, method, layerId, stepId),
    el(
      "main",
      { class: "page case-page" },
      cubeBox,
      el(
        "div",
        { class: "case-side" },
        // CFOP đủ drills case after case: its next button heads the column so it is in view without scrolling.
        method === "cfop" ? nextCaseBtn : null,
        holdLine,
        step.sideColors ? el("p", { class: "hint side-colors" }, you(stepSideNote(step, cube))) : null,
        c.note ? el("p", { class: "hint note" }, c.note) : null,
        now,
        strip,
        stripRev,
        el("div", { class: "controls" }, prevBtn, nextBtn, playBtn, resetBtn),
        method === "cfop" ? null : nextCaseBtn,
        starBtn,
      ),
    ),
  );

  const player = mountCasePlayer(cubeBox, { setup: caseSetup(c), alg: withReverse(c.alg), focus: step.focus, mirror: deps.store.mirrorOn(), cube });
  const mirrorBtn = el("button", { class: "pill mirror-toggle" });
  const paintMirror = () => {
    const on = deps.store.mirrorOn();
    mirrorBtn.textContent = on ? "🪞 Gương: bật" : "🪞 Gương: tắt";
    mirrorBtn.classList.toggle("off", !on);
  };
  mirrorBtn.onclick = () => {
    const on = !deps.store.mirrorOn();
    deps.store.setMirrorOn(on);
    player.setMirror(on);
    paintMirror();
  };
  paintMirror();
  // Marked pieces keep their colour, the rest of the cube is dimmed; 💡 marks the ones worth following.
  let marks: PieceRef[] = [];
  const setMarks = (m: PieceRef[]) => {
    marks = m;
    player.setMarks(marks);
  };
  const suggestion = () => suggestPieces(caseSetup(c), c.goal ?? step.goal, cube);
  const hintBtn = el("button", { class: "pill hint-toggle" });
  const paintHint = () => {
    const on = deps.store.hintOn();
    hintBtn.textContent = on ? "💡 Gợi ý: bật" : "💡 Gợi ý: tắt";
    hintBtn.classList.toggle("off", !on);
  };
  // Taps and 💡 changes need a moment to resolve (the cube's state, the suggestion):
  // they are applied one after another in the order they happened, so none undoes a later one.
  let queue: Promise<void> = Promise.resolve();
  const later = (work: () => Promise<void> | void) => {
    queue = queue.then(work).catch((e) => console.warn(e));
  };
  const suggest = () =>
    later(async () => {
      const s = await suggestion();
      if (deps.store.hintOn()) setMarks(s);
    });
  hintBtn.onclick = () => {
    const on = !deps.store.hintOn();
    deps.store.setHintOn(on);
    paintHint();
    if (on) suggest();
    else later(() => setMarks([]));
  };
  paintHint();
  if (deps.store.hintOn()) suggest();
  player.onPick((found) =>
    later(async () => {
      const piece = await found;
      setMarks(marks.some((m) => samePiece(m, piece)) ? marks.filter((m) => !samePiece(m, piece)) : [...marks, piece]);
    }),
  );
  cubeBox.append(viewBtn, mirrorBtn, hintBtn);
  viewBtn.onclick = () => player.resetView();

  // Move strip, grouped by the repeat unit when there is one.
  const unitLen = c.repeat ? c.repeat.unit.trim().split(/\s+/).length : 0;
  player.moves.forEach((m, i) => {
    const row = i < n ? strip : stripRev;
    const k = i < n ? i : i - n;
    if (unitLen && k > 0 && k % unitLen === 0) row.append(el("span", { class: "strip-sep" }));
    // Tap a move to go back to it and watch it again.
    const chip = el(
      "button",
      { class: "chip", ariaLabel: `Xem lại nước ${i + 1}: ${moveLabelVi(m)}`, onclick: () => player.jumpTo(i + 1) },
      m.text,
    );
    chips.push(chip);
    row.append(chip);
  });

  const showMove = (m: Move) => {
    bigArrow.textContent = moveArrow(m);
    bigLabel.textContent = moveLabelVi(m);
    bigNote.textContent = m.text;
  };

  const paint = (i: number, animated: Move | null) => {
    chips.forEach((ch, k) => {
      ch.classList.toggle("done", k < i);
      ch.classList.toggle("current", k === i - 1);
    });
    const backHome = () => {
      bigArrow.textContent = "🔁";
      bigLabel.textContent = "Về lại hình ban đầu";
      bigNote.textContent = `${n} nước ngược`;
    };
    if (i === 2 * n && animated) {
      // The last reverse move shows like any other; once it has turned, the case is back.
      showMove(animated);
      setTimeout(() => {
        if (player.index() === 2 * n) backHome();
      }, moveMs(animated));
    } else if (i === 2 * n) backHome();
    else if (animated) showMove(animated);
    else if (i === 0) {
      bigArrow.textContent = "👀";
      bigLabel.textContent = "Sẵn sàng";
      bigNote.textContent = `${n} nước`;
    } else showMove(player.moves[i - 1]);
    now.classList.toggle("finished", i === n);
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === player.moves.length;
    // The reverse row opens once the formula is done.
    stripRev.classList.toggle("locked", i < n);
    chips.slice(n).forEach((ch) => (ch.disabled = i < n));
    if (nextCaseBtn) nextCaseBtn.hidden = i < n;
  };

  player.onIndex((i, m) => {
    paint(i, m);
    if (m) say(moveSay(m, i === n));
  });
  paint(0, null);

  // Before the first move of a repeat alg, announce it and wait; any other tap cancels the wait.
  const intro = (): { introMs?: number } => {
    if (!c.repeat || player.index() !== 0) return {};
    say(repeatIntro(c.repeat));
    return { introMs: 2200 };
  };
  nextBtn.onclick = () => player.next(intro());
  prevBtn.onclick = () => player.prev();
  resetBtn.onclick = () => player.reset();
  // ▶ plays to the end of the row the cube is in (the formula, or the rest of the reverse row).
  playBtn.onclick = () => void player.playAll({ ...intro(), to: playTarget(player.index(), n) });

  say(caseIntro(c));
  return () => player.destroy();
}
