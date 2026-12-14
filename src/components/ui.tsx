import Link from "next/link";
import type { ReactNode } from "react";
import { QUOTE_STATUS_COLOR, QUOTE_STATUS_LABEL } from "@/lib/format";
import { Help } from "./help";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 print:hidden">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function LinkButton({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  return (
    <Link href={href} className={variant === "primary" ? "btn-primary" : "btn-secondary"}>
      {children}
    </Link>
  );
}

export function Field({
  label, children, className = "", hint, help,
}: { label: string; children: ReactNode; className?: string; hint?: string; help?: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">
        {label}
        {help && <Help title={label}>{help}</Help>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${QUOTE_STATUS_COLOR[status] ?? ""}`}>
      {QUOTE_STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="p-10 text-center text-sm text-slate-500">{children}</div>;
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{message}</p>;
}

export function Badge({ label, color }: { label: string; color?: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${color ?? "bg-slate-100 text-slate-700"}`}>{label}</span>;
}
