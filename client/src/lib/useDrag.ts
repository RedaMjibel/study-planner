import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

export type DragPoint = {
  x: number;
  y: number;
  /** What is under the pointer. */
  under: Element | null;
  /** How far below its top edge the item was picked up, in pixels. */
  grabbedY: number;
};

type Handlers<T> = {
  onMove: (item: T, point: DragPoint) => void;
  onDrop: (item: T, point: DragPoint) => void;
  /** Always called last, also when the drag is cancelled. */
  onEnd: () => void;
};

type Steps = { start: () => void; move: (point: DragPoint) => void; drop: (point: DragPoint) => void; end: () => void };

const HOLD = 350;

/** A copy of the item that follows the pointer. */
const makeGhost = (source: HTMLElement, box: DOMRect) => {
  const ghost = source.cloneNode(true) as HTMLElement;
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed",
    inset: "0 auto auto 0",
    width: `${box.width}px`,
    height: `${box.height}px`,
    margin: "0",
    zIndex: "50",
    pointerEvents: "none",
    boxShadow: "0 12px 28px rgb(0 0 0 / 0.25)",
  });
  document.body.append(ghost);
  return ghost;
};

/** Letting go of an item would also click it, so that one click is skipped. */
const skipNextClick = () => {
  const skip = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener("click", skip, { capture: true, once: true });
  window.setTimeout(() => window.removeEventListener("click", skip, true), 30);
};

/**
 * Follows one press. A mouse starts dragging when it moves. A finger has to
 * hold still first, so that swiping over the page still scrolls it.
 */
const follow = (e: ReactPointerEvent<HTMLElement>, steps: Steps) => {
  const source = e.currentTarget;
  const { pointerId } = e;
  const byTouch = e.pointerType !== "mouse";
  const box = source.getBoundingClientRect();
  const from = { x: e.clientX, y: e.clientY };
  let at = from;
  let ghost: HTMLElement | null = null;
  let frame = 0;

  const distance = () => Math.hypot(at.x - from.x, at.y - from.y);
  const point = (): DragPoint => ({ ...at, under: document.elementFromPoint(at.x, at.y), grabbedY: from.y - box.top });
  const update = () => {
    if (ghost) ghost.style.transform = `translate(${at.x - from.x + box.left}px, ${at.y - from.y + box.top}px)`;
    steps.move(point());
  };

  /** Near an edge, the page or a wide calendar scrolls along. */
  const scroll = () => {
    frame = requestAnimationFrame(scroll);
    if (distance() < 10) return;
    const push = (position: number, start: number, end: number, edge: number, endEdge = edge) =>
      position < start + edge ? (position - start - edge) / 6 : position > end - endEdge ? (position - end + endEdge) / 6 : 0;
    // The phone menu covers the bottom of the screen.
    const down = push(at.y, 0, window.innerHeight, 70, window.innerWidth < 768 ? 130 : 70);
    const wide = document.elementFromPoint(at.x, at.y)?.closest<HTMLElement>("[data-scroll-x]");
    const wideBox = wide?.getBoundingClientRect();
    const across = wideBox ? push(at.x, wideBox.left, wideBox.right, 40) : 0;
    if (!down && !across) return;
    window.scrollBy(0, down);
    wide?.scrollBy(across, 0);
    update();
  };

  const begin = () => {
    ghost = makeGhost(source, box);
    document.documentElement.classList.add("dragging");
    window.getSelection()?.removeAllRanges();
    if (byTouch) navigator.vibrate?.(15);
    steps.start();
    update();
    frame = requestAnimationFrame(scroll);
  };

  const finish = () => {
    window.clearTimeout(hold);
    cancelAnimationFrame(frame);
    listeners.abort();
    ghost?.remove();
    document.documentElement.classList.remove("dragging");
    steps.end();
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  const hold = byTouch ? window.setTimeout(begin, HOLD) : 0;

  window.addEventListener(
    "pointermove",
    (move) => {
      if (move.pointerId !== pointerId) return;
      at = { x: move.clientX, y: move.clientY };
      if (ghost) update();
      else if (distance() > (byTouch ? 10 : 5)) {
        if (byTouch) finish();
        else begin();
      }
    },
    { signal }
  );
  window.addEventListener(
    "pointerup",
    (up) => {
      if (up.pointerId !== pointerId) return;
      if (ghost) {
        skipNextClick();
        steps.drop(point());
      }
      finish();
    },
    { signal }
  );
  window.addEventListener("pointercancel", (cancel) => cancel.pointerId === pointerId && finish(), { signal });
  window.addEventListener(
    "keydown",
    (key) => {
      if (key.key !== "Escape" || !ghost) return;
      key.preventDefault();
      window.addEventListener("pointerup", skipNextClick, { once: true });
      finish();
    },
    { signal }
  );
  window.addEventListener("touchmove", (touch) => ghost && touch.cancelable && touch.preventDefault(), { signal, passive: false });
  window.addEventListener("contextmenu", (menu) => byTouch && menu.preventDefault(), { signal });

  return finish;
};

/** Dragging with a mouse, a pen or a finger. Spread `grab(item)` on what can be dragged. */
export const useDrag = <T,>(handlers: Handlers<T>) => {
  const [dragged, setDragged] = useState<T | null>(null);
  const latest = useRef(handlers);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    // Safari only lets a page stop scrolling if it was listening before the touch.
    const ready = () => {};
    window.addEventListener("touchmove", ready, { passive: false });
    return () => {
      window.removeEventListener("touchmove", ready);
      stop.current?.();
    };
  }, []);

  const press = (e: ReactPointerEvent<HTMLElement>, item: T) => {
    if (e.button !== 0 || !e.isPrimary) return;
    stop.current?.();
    stop.current = follow(e, {
      start: () => setDragged(item),
      move: (point) => latest.current.onMove(item, point),
      drop: (point) => latest.current.onDrop(item, point),
      end: () => {
        stop.current = null;
        setDragged(null);
        latest.current.onEnd();
      },
    });
  };

  const grab = (item: T) => ({ "data-grab": true, onPointerDown: (e: ReactPointerEvent<HTMLElement>) => press(e, item) });

  return { dragged, grab };
};
