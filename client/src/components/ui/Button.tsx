import type { ButtonHTMLAttributes } from "react";

const styles = {
  primary: "bg-accent text-accent-on hover:opacity-90",
  secondary: "border border-line bg-card text-ink hover:bg-page",
  danger: "bg-danger text-danger-ink hover:opacity-90",
  quiet: "text-soft-ink hover:bg-soft",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof styles };

export default function Button({ variant = "primary", type = "button", className = "", ...props }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-4 font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
