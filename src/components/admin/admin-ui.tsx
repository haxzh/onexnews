import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import type { InputHTMLAttributes } from "react";
import { cn } from "cn";

type AdminButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
};

export function AdminButton({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: AdminButtonProps) {
  const variants = {
    primary: "border-[var(--admin-accent)] bg-[var(--admin-accent)] text-white hover:border-[var(--admin-accent-hover)] hover:bg-[var(--admin-accent-hover)]",
    secondary: "border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-card-subtle)]",
    ghost: "border-transparent bg-transparent text-[var(--admin-text-muted)] hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)]",
    danger: "border-red-200 bg-red-50 text-[var(--admin-danger)] hover:border-red-300 hover:bg-red-100",
  };
  const sizes = {
    sm: "h-8 px-2.5 text-xs",
    md: "h-10 px-3.5 text-sm",
    icon: "h-9 w-9 p-0",
  };

  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border font-semibold shadow-sm transition disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function AdminInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("admin-control", className)} {...props} />;
}

export function AdminTextarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("admin-control", className)} {...props} />;
}

export function AdminSelect({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("admin-control", className)} {...props} />;
}

export function AdminCard({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("admin-card", className)} {...props}>{children}</div>;
}

type AdminBadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: "default" | "success" | "warning" | "danger" | "neutral";
};

export function AdminBadge({ tone = "default", className, ...props }: AdminBadgeProps) {
  const tones = {
    default: "border-blue-200 bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]",
    success: "border-emerald-200 bg-emerald-50 text-[var(--admin-success)]",
    warning: "border-amber-200 bg-amber-50 text-[var(--admin-warning)]",
    danger: "border-red-200 bg-red-50 text-[var(--admin-danger)]",
    neutral: "border-[var(--admin-border)] bg-[var(--admin-card-subtle)] text-[var(--admin-text-muted)]",
  };
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full border px-2 text-[11px] font-bold",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function AdminSkeleton({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <div aria-hidden="true" className={cn("admin-skeleton", className)} style={style} />;
}

export function AdminEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
      {icon && (
        <div className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card-subtle)] text-[var(--admin-text-muted)]">
          {icon}
        </div>
      )}
      <h3 className="mt-4 text-base font-bold text-[var(--admin-text)]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-[var(--admin-text-muted)]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
