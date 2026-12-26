import type { ReactNode } from "react";

export function BrandLogo({
  compact = false,
  showSub = false,
}: {
  compact?: boolean;
  showSub?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 select-none sm:gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand-logo.png"
        alt="NutriVision Eye Logo"
        width={40}
        height={40}
        className="h-8 w-8 shrink-0 rounded-xl object-contain drop-shadow-[0_4px_12px_rgba(16,185,129,0.28)] sm:h-10 sm:w-10"
      />

      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[17px] font-bold tracking-tight text-[var(--nv-ink)] sm:text-[21px]">
            Nutri<span className="text-[#10B981] dark:text-[#34D399]">Vision</span>
          </span>
          {showSub && (
            <span className="mt-0.5 text-[10.5px] font-medium tracking-wide text-[var(--nv-ink-muted)]">
              Food Intelligence
            </span>
          )}
        </span>
      )}
    </span>
  );
}

export function EvidenceBadge({
  level,
}: {
  level:
    | "established"
    | "emerging"
    | "context_dependent"
    | "uncertain"
    | "estimated"
    | "verified_reference";
}) {
  const styles: Record<string, { label: string; className: string }> = {
    established: {
      label: "Established",
      className:
        "bg-[#F5EBD8] text-[#8F651C] dark:bg-[#241E14] dark:text-[#E5B869]",
    },
    verified_reference: {
      label: "Reference",
      className:
        "bg-[#F5EBD8] text-[#8F651C] dark:bg-[#241E14] dark:text-[#E5B869]",
    },
    emerging: {
      label: "Emerging",
      className:
        "bg-[var(--nv-surface-muted)] text-[var(--nv-ink-muted)]",
    },
    context_dependent: {
      label: "Context-Dependent",
      className:
        "bg-[#FAEAE5] text-[#A5442A] dark:bg-[#281916] dark:text-[#E07A5F]",
    },
    estimated: {
      label: "Estimate",
      className:
        "bg-[var(--nv-surface-muted)] text-[var(--nv-ink-muted)]",
    },
    uncertain: {
      label: "Limited Data",
      className:
        "bg-[#FAEAE5] text-[#A5442A] dark:bg-[#281916] dark:text-[#E07A5F]",
    },
  };

  const cfg = styles[level] ?? styles.estimated;

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}

export function SectionHeader({
  step,
  title,
  subtitle,
  rightSlot,
}: {
  step?: string;
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
}) {
  return (
    <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2">
      <div>
        <div className="flex items-center gap-2">
          {step && (
            <span className="rounded-md bg-[var(--nv-mint)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--nv-forest)]">
              {step}
            </span>
          )}
          <h3 className="nv-serif text-2xl font-normal tracking-tight text-[var(--nv-ink)]">
            {title}
          </h3>
        </div>
        {subtitle && (
          <p className="mt-1 text-xs text-[var(--nv-ink-muted)]">{subtitle}</p>
        )}
      </div>
      {rightSlot && <div>{rightSlot}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="nv-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--nv-surface-muted)] text-[var(--nv-ink)]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[var(--nv-ink)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[var(--nv-ink-muted)]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
