import { useState, type FormEvent, type ReactNode } from "react";
import { toApiError } from "../api/client";
import Button from "../components/ui/Button";

/** Saving, errors and the buttons, shared by the forms that work the same way. `extra` goes before the buttons. */
export function useSave(onClose: () => void, extra?: ReactNode) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent, action: () => Promise<unknown>) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFailure("");
    try {
      await action();
      onClose();
    } catch (error) {
      const { message, fields } = toApiError(error);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFailure(message);
      setBusy(false);
    }
  };

  const footer = (
    <>
      {failure && (
        <p role="alert" className="text-danger-ink">
          {failure}
        </p>
      )}
      <div className="mt-2 flex flex-wrap justify-end gap-2.5">
        {extra}
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          Save
        </Button>
      </div>
    </>
  );

  return { errors, setErrors, save, footer };
}
