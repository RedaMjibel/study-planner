import { useState } from "react";
import { toApiError } from "../api/client";
import Button from "./ui/Button";
import Field from "./ui/Field";

type Props = {
  label: string;
  value: string;
  options: { _id: string; name: string; category?: string }[];
  error?: string;
  onChange: (id: string) => void;
  /** Makes a new one from its name. */
  onAdd: (name: string) => Promise<{ _id: string }>;
};

const NEW = "new";

/** A dropdown that can also create what's missing, so nobody has to leave the form. */
export default function PickOrAdd({ label, value, options, error, onChange, onAdd }: Props) {
  const [name, setName] = useState<string | null>(null);
  const [failure, setFailure] = useState("");
  const kind = label.toLowerCase();

  const add = async () => {
    try {
      const { _id } = await onAdd(name ?? "");
      onChange(_id);
      setName(null);
      setFailure("");
    } catch (err) {
      const { message, fields } = toApiError(err);
      setFailure(fields.name ?? message);
    }
  };

  if (name !== null) {
    return (
      <Field label={`New ${kind}`} error={failure}>
        {(control) => (
          <div className="flex gap-2">
            <input
              {...control}
              autoFocus
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                void add();
              }}
            />
            <Button variant="secondary" aria-label={`Add ${kind}`} onClick={add}>
              Add
            </Button>
            <Button variant="quiet" className="!px-2" onClick={() => setName(null)}>
              Cancel
            </Button>
          </div>
        )}
      </Field>
    );
  }

  const categories = [...new Set(options.map((o) => o.category ?? ""))].sort();
  return (
    <Field label={label} error={error}>
      {(control) => (
        <select {...control} value={value} onChange={(e) => (e.target.value === NEW ? setName("") : onChange(e.target.value))}>
          <option value="">None</option>
          {categories.map((category) => {
            const items = options.filter((o) => (o.category ?? "") === category).map((o) => (
              <option key={o._id} value={o._id}>
                {o.name}
              </option>
            ));
            return category ? (
              <optgroup key={category} label={category}>
                {items}
              </optgroup>
            ) : (
              items
            );
          })}
          <option value={NEW}>Add a new {kind}…</option>
        </select>
      )}
    </Field>
  );
}
