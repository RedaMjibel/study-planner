import { useState, type ReactNode } from "react";
import { toApiError } from "../../api/client";
import Button from "./Button";
import Dialog from "./Dialog";

type Props = {
  title: string;
  children: ReactNode;
  action: string;
  cancel?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
};

/** Asks before something that can't be undone. */
export default function ConfirmDialog({ title, children, action, cancel = "Keep it", onConfirm, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
      setBusy(false);
    }
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <div className="break-words">{children}</div>
      {error && (
        <p role="alert" className="mt-3 text-danger-ink">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="secondary" autoFocus onClick={onClose}>
          {cancel}
        </Button>
        <Button variant="danger" disabled={busy} onClick={confirm}>
          {action}
        </Button>
      </div>
    </Dialog>
  );
}
