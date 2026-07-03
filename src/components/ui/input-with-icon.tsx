import type { Icon } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function InputWithIcon({
  icon: IconComponent,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { icon: Icon }) {
  return (
    <div className="relative">
      <IconComponent
        size={16}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
      />
      <Input className={cn("pl-9", className)} {...props} />
    </div>
  );
}

export { InputWithIcon };
