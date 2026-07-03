import { WaveMark } from "@/components/wave-mark";

export default function Loading() {
  return (
    <main className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-3">
      <span className="loading-pulse icon-chip icon-chip-lg bg-primary/12 text-primary">
        <WaveMark size={22} />
      </span>
      <p className="text-[13px] font-normal text-muted-foreground">
        Carregando…
      </p>
    </main>
  );
}
