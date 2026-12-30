import { toApiError } from "../api/client";
import SubjectChip from "../components/SubjectChip";
import Button from "../components/ui/Button";
import Empty from "../components/ui/Empty";
import ProgressBar from "../components/ui/ProgressBar";
import { byDay, countdown, examWhen, knownTopics, levels, readiness } from "../lib/exams";
import { useToday } from "../store/clockStore";
import { useNoticeStore } from "../store/noticeStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";
import type { Exam, TopicLevel } from "../types/planner";

const levelStyle: Record<TopicLevel, string> = {
  "to-learn": "bg-page text-ink",
  learning: "bg-soft text-soft-ink",
  known: "bg-[var(--green)] text-[color:var(--green-ink)]",
};

function ExamCard({ exam, today }: { exam: Exam; today: string }) {
  const quickUpdateExam = usePlannerStore((s) => s.quickUpdateExam);
  const { openExam, openBlock } = useUiStore();
  const showNotice = useNoticeStore((s) => s.show);
  const total = exam.topics.length;

  const setLevel = async (index: number, level: TopicLevel) => {
    try {
      await quickUpdateExam(exam._id, { topics: exam.topics.map((t, i) => (i === index ? { ...t, level } : t)) });
    } catch (error) {
      showNotice(toApiError(error).message);
    }
  };

  return (
    <li className="min-w-0 rounded-[14px] bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0 flex-1 basis-52">
          <SubjectChip id={exam.subject} />
          <h2 className="mt-1 break-words text-xl font-bold leading-snug">{exam.title}</h2>
          <p className="text-muted">{examWhen(exam)}</p>
        </div>
        <p className="text-xl font-bold text-accent">{countdown(exam, today)}</p>
      </div>

      {total > 0 ? (
        <>
          <div className="mt-4 flex justify-between gap-3">
            <span className="font-semibold">{readiness(exam)}% ready</span>
            <span className="text-sm text-muted">
              {knownTopics(exam)} of {total} {total === 1 ? "chapter" : "chapters"} known
            </span>
          </div>
          <ProgressBar value={readiness(exam)} of={100} className="mt-1.5 h-2" />
          <ul className="mt-3">
            {exam.topics.map((topic, i) => (
              <li key={topic._id ?? i} className="flex min-h-[52px] items-center justify-between gap-3 border-t border-line py-1">
                <span className="min-w-0 break-words">{topic.title}</span>
                <select
                  aria-label={`How well you know ${topic.title}`}
                  value={topic.level}
                  onChange={(e) => void setLevel(i, e.target.value as TopicLevel)}
                  className={`min-h-11 shrink-0 rounded-[10px] border border-control px-2.5 font-semibold ${levelStyle[topic.level]}`}
                >
                  {levels.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-4 text-muted">Add the chapters you need to study, and see how ready you are.</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2.5">
        <Button variant="secondary" aria-label={`Plan study time for ${exam.title}`} onClick={() => openBlock({ defaults: { title: `Study for ${exam.title}`.slice(0, 200), subject: exam.subject, day: today } })}>
          Plan study time
        </Button>
        <Button variant="quiet" aria-label={`Edit ${exam.title}`} onClick={() => openExam({ exam })}>
          {total > 0 ? "Edit" : "Add chapters"}
        </Button>
      </div>
    </li>
  );
}

export default function Exams() {
  const exams = usePlannerStore((s) => s.exams);
  const openExam = useUiStore((s) => s.openExam);
  const today = useToday();
  const coming = exams.filter((e) => e.day >= today).sort(byDay);
  const past = exams.filter((e) => e.day < today).sort((a, b) => byDay(b, a));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold leading-tight">Exams</h1>
        {exams.length > 0 && (
          <Button variant="secondary" onClick={() => openExam()}>
            Add an exam
          </Button>
        )}
      </div>
      <div className="mt-5">
        {exams.length === 0 ? (
          <Empty title="No exams yet" action={<Button onClick={() => openExam()}>Add an exam</Button>}>
            Count down to the day, list the chapters and mark the ones you know.
          </Empty>
        ) : coming.length === 0 ? (
          <p className="rounded-[14px] bg-card p-5 text-muted">No exams coming up.</p>
        ) : (
          <ul className="grid items-start gap-5 lg:grid-cols-2">
            {coming.map((exam) => (
              <ExamCard key={exam._id} exam={exam} today={today} />
            ))}
          </ul>
        )}
        {past.length > 0 && (
          <section className="mt-6 rounded-[14px] bg-card p-5">
            <h2 className="mb-2 text-lg font-semibold">Past exams</h2>
            <ul>
              {past.map((exam) => (
                <li key={exam._id} className="border-t border-line">
                  <button type="button" aria-label={`Edit ${exam.title}`} onClick={() => openExam({ exam })} className="flex min-h-[52px] w-full flex-wrap items-center justify-between gap-x-3 py-1.5 text-left hover:text-soft-ink">
                    <span className="min-w-0 break-words font-semibold">{exam.title}</span>
                    <span className="text-sm text-muted">{examWhen(exam)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
