import { useState, type ComponentPropsWithoutRef } from "react";
import Icon from "./Icon";

/** A password box with an eye button that shows what was typed. */
export default function PasswordInput({ className = "", ...props }: Omit<ComponentPropsWithoutRef<"input">, "type">) {
  const [shown, setShown] = useState(false);

  return (
    <div className="relative">
      <input {...props} type={shown ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`${className} pr-12`} />
      <button
        type="button"
        aria-label={shown ? "Hide password" : "Show password"}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-[10px] text-muted hover:text-ink"
      >
        <Icon name={shown ? "eyeOff" : "eye"} />
      </button>
    </div>
  );
}
