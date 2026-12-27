import { useEffect, useRef, type ReactNode, type RefObject } from "react";

type Props = {
  /** The control that opened it. Clicks there don't count as outside. */
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
  className?: string;
  children: ReactNode;
};

/** A panel under a control. Escape or a click elsewhere closes it. */
export default function Popover({ anchor, onClose, className = "", children }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outside = (e: PointerEvent | FocusEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !anchor.current?.contains(target)) onClose();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      onClose();
      anchor.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [anchor, onClose]);

  return (
    <div ref={ref} className={`absolute top-full z-20 mt-2 max-h-[60vh] overflow-y-auto rounded-xl border border-line bg-card p-2 shadow-xl ${className}`}>
      {children}
    </div>
  );
}
