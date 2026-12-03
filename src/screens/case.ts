import { el, header, rightSide, findChild, type Cleanup, type Deps } from "../ui";
import { courseField } from "../router";
import { stepBar } from "./step-bar";
import type { CubeKind, Method } from "../cube/kind";
import { youSay } from "../address";
import { findStep, findCase, caseSetup, caseKey, nextInCourse } from "../data/lesson";
import { mountCasePlayer } from "../cube/player";
import { moveArrow, moveLabelVi, type Move } from "../cube/moves";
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

  const strip = el("div", { class: "strip" });
  const chips: HTMLElement[] = [];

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
        el("div", { class: "controls" }, prevBtn, nextBtn, playBtn, resetBtn),
        method === "cfop" ? null : nextCaseBtn,
        starBtn,
      ),
    ),
  );

  const player = mountCasePlayer(cubeBox, { setup: caseSetup(c), alg: c.alg, focus: step.focus, mirror: deps.store.mirrorOn(), cube });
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
  cubeBox.append(viewBtn, mirrorBtn);
  viewBtn.onclick = () => player.resetView();

  // Move strip, grouped by the repeat unit when there is one.
  const unitLen = c.repeat ? c.repeat.unit.trim().split(/\s+/).length : 0;
  player.moves.forEach((m, i) => {
    if (unitLen && i > 0 && i % unitLen === 0) strip.append(el("span", { class: "strip-sep" }));
    // Tap a move to go back to it and watch it again.
    const chip = el(
      "button",
      { class: "chip", ariaLabel: `Xem lại nước ${i + 1}: ${moveLabelVi(m)}`, onclick: () => player.jumpTo(i + 1) },
      m.text,
    );
    chips.push(chip);
    strip.append(chip);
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
    if (animated) showMove(animated);
    else if (i === 0) {
      bigArrow.textContent = "👀";
      bigLabel.textContent = "Sẵn sàng";
      bigNote.textContent = `${player.moves.length} nước`;
    } else showMove(player.moves[i - 1]);
    const done = i === player.moves.length;
    now.classList.toggle("finished", done);
    prevBtn.disabled = i === 0;
    nextBtn.disabled = done;
    if (nextCaseBtn) nextCaseBtn.hidden = !done;
  };

  player.onIndex((i, m) => {
    paint(i, m);
    if (m) say(moveSay(m, i === player.moves.length));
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
  playBtn.onclick = () => void player.playAll(intro());

  say(caseIntro(c));
  return () => player.destroy();
}
