import { ChevronDown, type LucideIcon } from "lucide-react";
import { useEffect, useRef, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/utils";

type WorkspaceMenuProps = {
  label: string;
  icon: LucideIcon;
  triggerRef?: Ref<HTMLElement>;
  className?: string;
  children: ReactNode;
};

export function WorkspaceMenu({ label, icon: Icon, triggerRef, className, children }: WorkspaceMenuProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      const details = detailsRef.current;
      if (details?.open && event.target instanceof Node && !details.contains(event.target)) {
        details.open = false;
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  return (
    <details
      ref={detailsRef}
      name="workspace-menus"
      className="group"
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary
        ref={triggerRef}
        className="flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-md border bg-background px-2.5 text-xs font-medium shadow-xs hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 group-open:bg-accent [&::-webkit-details-marker]:hidden"
      >
        <Icon aria-hidden="true" className="size-3.5" />
        {label}
        <ChevronDown aria-hidden="true" className="size-3 opacity-60 group-open:rotate-180" />
      </summary>

      <div className={cn("absolute right-0 top-full mt-2 max-h-[min(28rem,65dvh)] w-56 max-w-[calc(100vw-2rem)] space-y-2 overflow-y-auto rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg", className)}>
        {children}
      </div>
    </details>
  );
}
