import { shortcuts } from "../lib/shortcuts";

export default function ShortcutList() {
  return (
    <dl className="divide-y divide-line">
      {shortcuts.map((s) => (
        <div key={s.keys} className="flex min-h-11 items-center justify-between gap-4">
          <dt>{s.does}</dt>
          <dd>
            <kbd className="rounded-md border border-line bg-page px-2 py-1 font-sans text-sm font-semibold">{s.keys}</kbd>
          </dd>
        </div>
      ))}
    </dl>
  );
}
