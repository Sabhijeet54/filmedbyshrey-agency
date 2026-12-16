"use client";
import Link from "next/link";
import { forwardRef, useId } from "react";

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" | "ghost" | "dark"; size?: "sm" | "md" | "lg"; busy?: boolean };

const base = "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap";
const variants = {
  primary: "bg-studio text-white hover:bg-studio-dark",
  outline: "border border-ink/20 bg-white text-ink hover:border-ink",
  ghost: "text-ink hover:bg-cloud",
  dark: "bg-ink text-white hover:bg-black",
};
const sizes = { sm: "h-9 px-4 text-[13px]", md: "h-11 px-5 text-sm", lg: "h-12 px-7 text-[15px]" };

export function Button({ variant = "primary", size = "md", busy, className = "", children, ...rest }: BtnProps) {
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} disabled={busy || rest.disabled} {...rest}>
      {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({ href, variant = "primary", size = "md", className = "", children }: { href: string; variant?: BtnProps["variant"]; size?: BtnProps["size"]; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </Link>
  );
}

export function Field({ label, hint, error, children, required, id }: { label: string; hint?: string; error?: string; children: React.ReactNode; required?: boolean; id?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
        {required && <span className="text-studio"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[13px] text-muted">{hint}</p>}
      {error && (
        <p className="text-[13px] font-medium text-studio" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] outline-none transition focus:border-ink focus:ring-2 focus:ring-blush-deep aria-[invalid=true]:border-studio";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input(props, ref) {
  return <input ref={ref} {...props} className={`${inputCls} ${props.className || ""}`} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(props, ref) {
  return <textarea ref={ref} rows={4} {...props} className={`${inputCls} ${props.className || ""}`} />;
});

export function Select({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${inputCls} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%228%22><path d=%22M1 1l5 5 5-5%22 stroke=%22%2323272b%22 fill=%22none%22 stroke-width=%221.6%22/></svg>')] bg-[right_14px_center] bg-no-repeat pr-9 ${props.className || ""}`}>
      {children}
    </select>
  );
}

export function Checkbox({ label, checked, onChange, hint }: { label: React.ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-studio" />
      <label htmlFor={id} className="text-sm leading-snug">
        {label}
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </label>
    </div>
  );
}

export function Chips<T extends string | number>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T[]; onChange: (v: T[]) => void; label?: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            type="button"
            key={String(o.value)}
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Alert({ tone = "info", children }: { tone?: "info" | "error" | "success" | "warn"; children: React.ReactNode }) {
  const t = { info: "bg-cloud text-ink", error: "bg-blush text-studio-dark", success: "bg-[#e6f0ec] text-forest", warn: "bg-[#fbf1dc] text-[#7a5a14]" }[tone];
  return (
    <div className={`rounded-2xl px-4 py-3 text-sm ${t}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}

export function ErrorList({ error }: { error: any }) {
  if (!error) return null;
  const msgs: string[] = typeof error?.messages === "function" ? error.messages() : [String(error?.message || error)];
  return (
    <Alert tone="error">
      {msgs.length === 1 ? msgs[0] : (
        <ul className="list-disc pl-4">
          {msgs.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      )}
    </Alert>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-muted" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-studio border-t-transparent" />
      {label}…
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-line px-6 py-12 text-center">
      <h3 className="text-xl">{title}</h3>
      {children && <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatusPill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "info" }) {
  const t = { neutral: "bg-cloud text-ink", good: "bg-[#e6f0ec] text-forest", warn: "bg-[#fbf1dc] text-[#7a5a14]", bad: "bg-blush text-studio-dark", info: "bg-[#e8eef6] text-[#29476b]" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold ${t}`}>{children}</span>;
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-[var(--radius-card)] border border-line bg-white p-6 ${className}`}>{children}</div>;
}

export function PageTitle({ title, intro, children }: { title: string; intro?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-[34px] sm:text-[44px]">{title}</h1>
        {intro && <p className="mt-3 text-[17px] text-muted">{intro}</p>}
      </div>
      {children}
    </div>
  );
}
