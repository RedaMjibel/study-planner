import { clock, toDay, weekday, longDate } from "../lib/dates";
import { colorStyle } from "../lib/colors";
import { HOUR, hourRange, minuteAt, placeBlocks } from "../lib/schedule";
import { useNow } from "../store/clockStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";
import type { Block } from "../types/planner";

type Props = {
  days: string[];
  /** Hidden where the page already says which day it is. */
  headings?: boolean;
  /** Makes entries draggable, with the props from useDrag. */
  grab?: (block: Block) => object;
  /** Where the dragged entry would land. */
  landing?: { day: string; start: number; minutes: number } | null;
};

/** Hours down the side, days across. Click an empty slot to add, or an entry to change it. */
export default function TimeGrid({ days, headings = true, grab, landing }: Props) {
  const { blocks, subjects, tasks } = usePlannerStore();
  const openBlock = useUiStore((s) => s.openBlock);
  const now = useNow();
  const today = toDay(now);
  const nowDate = new Date(now);
  const nowMinute = nowDate.getHours() * 60 + nowDate.getMinutes();

  const shown = blocks.filter((b) => days.includes(b.day));
  const { first, last } = hourRange(shown);
  const hourList = Array.from({ length: last - first }, (_, i) => first + i);
  const top = (minute: number) => ((minute - first * 60) / 60) * HOUR;

  return (
    <div className="flex" style={{ minWidth: days.length > 1 ? 680 : undefined }}>
      <div aria-hidden="true" className={`w-12 shrink-0 text-[13px] leading-none text-muted ${headings ? "pt-14" : "pt-1.5"}`}>
        {hourList.map((h) => (
          <div key={h} style={{ height: HOUR }}>
            <span className="relative -top-1.5">{h}:00</span>
          </div>
        ))}
      </div>
      {days.map((day) => (
        <div key={day} className={`min-w-0 flex-1 basis-0 ${headings ? "border-l border-line" : "pt-1.5"}`}>
          {headings && (
            <div className="h-14 text-center text-[13px] text-muted">
              {weekday(day)}
              <div className={`mx-auto mt-0.5 w-8 rounded-lg text-base font-bold leading-7 ${day === today ? "bg-accent text-accent-on" : "text-ink"}`}>{Number(day.slice(8))}</div>
            </div>
          )}
          <div
            data-day={day}
            data-first-hour={first}
            onClick={(e) => openBlock({ defaults: { day, start: Math.min(23 * 60, Math.floor(minuteAt(e.currentTarget, e.clientY) / 30) * 30) } })}
            className="relative cursor-pointer"
            style={{
              height: hourList.length * HOUR,
              backgroundImage: `repeating-linear-gradient(to bottom, var(--line) 0 1px, transparent 1px ${HOUR}px)`,
            }}
          >
            {placeBlocks(shown.filter((b) => b.day === day)).map(({ block, lane, lanes }) => {
              const task = tasks.find((t) => t._id === block.task);
              const title = task?.title ?? block.title;
              const range = `${clock(block.start)} to ${clock(block.start + block.minutes)}`;
              return (
                <button
                  key={block._id}
                  type="button"
                  {...grab?.(block)}
                  aria-label={`${title}, ${longDate(day)}, ${range}`}
                  title={`${title}, ${range}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    openBlock({ block });
                  }}
                  className={`absolute flex flex-col items-start overflow-hidden rounded-[7px] px-2 text-left text-[13px] leading-tight ${block.minutes < 45 ? "py-0.5" : "py-1.5"} ${task?.status === "done" ? "line-through opacity-70" : ""}`}
                  style={{
                    ...colorStyle(subjects.find((s) => s._id === (task ? task.subject : block.subject))),
                    top: top(block.start) + 1,
                    height: Math.max(20, (block.minutes / 60) * HOUR - 2),
                    left: `calc(${(100 * lane) / lanes}% + 3px)`,
                    width: `calc(${100 / lanes}% - 6px)`,
                  }}
                >
                  <strong className={`w-full font-semibold ${block.minutes < 45 || (lanes > 1 && days.length > 1) ? "truncate" : "break-words"}`}>{title}</strong>
                  {block.minutes >= 45 && <span>{days.length > 1 ? clock(block.start) : range}</span>}
                </button>
              );
            })}
            {landing?.day === day && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0.5 z-[60] rounded-[7px] border-2 border-dashed border-accent bg-soft px-2 text-[13px] font-semibold text-soft-ink"
                style={{ top: top(landing.start), height: (landing.minutes / 60) * HOUR }}
              >
                {clock(landing.start)}
              </div>
            )}
            {day === today && nowMinute >= first * 60 && nowMinute < last * 60 && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-0.5 bg-accent" style={{ top: top(nowMinute) }}>
                <span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent" />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
