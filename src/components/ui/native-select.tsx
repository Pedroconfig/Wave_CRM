import * as React from "react";

import { cn } from "@/lib/utils";

// Chevron próprio (appearance-none remove o nativo). Slate intermediário que
// lê bem sobre o card claro e sobre o input escuro.
const CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23829ab1' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";

/**
 * Estilo padrão de `<select>` do projeto — espelha `Input` (mesma altura, borda,
 * tipografia e foco) e resolve o fundo branco no dark: `dark:bg-input/30`,
 * `text-foreground`, e `<option>` com tokens de popover.
 */
export const nativeSelectClass = cn(
  "h-9 w-full min-w-0 appearance-none rounded-md border border-input bg-transparent bg-no-repeat px-3 py-2 pr-9 text-[15px] font-light text-foreground transition-colors outline-none",
  "bg-[position:right_0.6rem_center] bg-[size:16px]",
  "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
  "disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50",
  "dark:bg-input/30",
  "[&>option]:bg-popover [&>option]:text-popover-foreground",
);

function NativeSelect({
  className,
  style,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(nativeSelectClass, className)}
      // A imagem do chevron vai via style para não brigar com o parser de classes.
      style={{ backgroundImage: CHEVRON, ...style }}
      {...props}
    />
  );
}

export { NativeSelect };
