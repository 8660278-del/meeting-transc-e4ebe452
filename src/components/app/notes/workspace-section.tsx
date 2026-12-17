import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface WorkspaceSectionProps {
  number: string;
  title: string;
  description: string;
  children: ReactNode;
  inverted?: boolean;
}

export function WorkspaceSection({
  number,
  title,
  description,
  children,
  inverted = false,
}: WorkspaceSectionProps) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border",
        inverted ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
      )}
      aria-labelledby={`section-${number}`}
    >
      <div
        className={cn(
          "grid grid-cols-[auto_minmax(0,1fr)] gap-4 border-b px-5 py-5 sm:px-6",
          inverted ? "border-primary-foreground/15" : "border-border",
        )}
      >
        <span
          className={cn(
            "pt-0.5 font-mono text-xs font-semibold tracking-[0.16em]",
            inverted ? "text-primary-foreground/60" : "text-primary",
          )}
        >
          {number}
        </span>
        <div className="min-w-0">
          <h2 id={`section-${number}`} className="text-base font-semibold tracking-tight">
            {title}
          </h2>
          <p
            className={cn(
              "mt-1 text-sm leading-5",
              inverted ? "text-primary-foreground/70" : "text-muted-foreground",
            )}
          >
            {description}
          </p>
        </div>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}
