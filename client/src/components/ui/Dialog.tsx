import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import Icon from "./Icon";

type Props = { title: string; onClose: () => void; children: ReactNode };

/** Render it to open it, and stop rendering it to close it. */
export default function Dialog({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // A layout effect, so focus returns to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-[18px] bg-card p-6 text-ink backdrop:bg-black/50 sm:p-7"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id={titleId} className="text-2xl font-bold">
          {title}
        </h2>
        <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-[10px] hover:bg-page">
          <Icon name="close" size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
