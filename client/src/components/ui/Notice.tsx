import { useNoticeStore } from "../../store/noticeStore";
import Icon from "./Icon";

export default function Notice() {
  const { message, action, clear } = useNoticeStore();

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-10 flex justify-center md:bottom-6">
      {message && (
        <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-xl bg-ink py-1.5 pl-4 pr-1.5 text-page shadow-lg">
          <span className="min-w-0 break-words">{message}</span>
          {action && (
            <button
              type="button"
              onClick={() => {
                clear();
                action.run();
              }}
              className="min-h-11 shrink-0 rounded-lg px-3 font-bold underline"
            >
              {action.label}
            </button>
          )}
          <button type="button" aria-label="Dismiss" onClick={clear} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
            <Icon name="close" />
          </button>
        </div>
      )}
    </div>
  );
}
