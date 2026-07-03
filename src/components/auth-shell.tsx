"use client";

import { motion, useReducedMotion } from "framer-motion";
import { FlowLines } from "@/components/flow-lines";
import { PipelineSnapshot } from "@/components/pipeline-snapshot";
import { WaveMark } from "@/components/wave-mark";

const PROOF_DEFAULT = [
  { label: "Tenants", value: "Multi-empresa" },
  { label: "Pipeline", value: "Tempo real" },
  { label: "Setup", value: "Minutos" },
];

function BrandMark({ size = "lg" }: { size?: "sm" | "lg" }) {
  return (
    <span
      className={
        size === "lg"
          ? "icon-chip icon-chip-lg bg-gradient-to-br from-primary to-[color-mix(in_srgb,var(--primary)_65%,#f96bee)] text-primary-foreground shadow-[0_8px_24px_rgba(83,58,253,0.35)]"
          : "icon-chip icon-chip-sm bg-primary text-primary-foreground"
      }
    >
      <WaveMark size={size === "lg" ? 22 : 14} />
    </span>
  );
}

export function AuthShell({
  headline,
  subhead,
  proof = PROOF_DEFAULT,
  children,
}: {
  headline: React.ReactNode;
  subhead: string;
  proof?: { label: string; value: string }[];
  children: React.ReactNode;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <main className="grid min-h-dvh md:grid-cols-[minmax(0,7fr)_minmax(340px,4fr)] lg:grid-cols-[minmax(0,8fr)_minmax(360px,3.6fr)]">
      {/* Brand panel — a real product moment, hidden below md */}
      <div className="relative hidden overflow-hidden bg-sidebar text-sidebar-foreground md:flex md:flex-col md:justify-between md:p-12 lg:p-16">
        <div aria-hidden className="absolute -inset-20">
          <FlowLines className="h-full w-full scale-[1.12] opacity-90" />
        </div>
        <div aria-hidden className="absolute -inset-x-32 inset-y-0 opacity-[0.35]">
          <FlowLines className="h-full w-full translate-x-24 scale-x-[-1.15] scale-y-[1.1]" />
        </div>

        <div className="relative flex items-center gap-3">
          <BrandMark />
          <span className="font-display text-xl font-normal tracking-tight">
            Wave CRM
          </span>
        </div>

        <div className="relative max-w-lg">
          <h2 className="font-display text-[40px] leading-[1.05] font-normal tracking-[-0.02em] text-balance md:text-[44px] lg:text-[56px]">
            {headline}
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-[1.6] font-light text-sidebar-foreground/75">
            {subhead}
          </p>
        </div>

        <motion.div
          className="relative -mx-3 origin-left scale-110 lg:scale-125"
          initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
          animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}
        >
          <PipelineSnapshot />
        </motion.div>

        <div className="relative flex gap-10">
          {proof.map((p) => (
            <div key={p.label} className="border-t border-sidebar-foreground/15 pt-3">
              <p className="text-[15px] font-normal text-sidebar-foreground">
                {p.value}
              </p>
              <p className="mt-0.5 text-[11px] leading-[1.15] font-normal uppercase tracking-[0.4px] text-sidebar-foreground/45">
                {p.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Form panel */}
      <div className="relative isolate flex flex-col items-center justify-center overflow-hidden bg-background px-4 py-12">
        <div aria-hidden className="absolute inset-0 overflow-hidden">
          <div className="auth-form-backdrop absolute inset-0" />
          <FlowLines className="absolute -left-40 top-0 h-full w-[155%] opacity-[0.04] md:opacity-[0.065]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,transparent_0_18rem,var(--background)_42rem)]" />
        </div>
        <div aria-hidden className="auth-focus-field" />

        {/* Brand-color band with flow lines, mobile only (brand panel is hidden below md) */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-2/5 overflow-hidden bg-sidebar md:hidden"
        >
          <FlowLines className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />
        </div>

        <motion.div
          className="relative z-10 w-full max-w-sm"
          initial={reduceMotion ? undefined : { opacity: 0, y: 10 }}
          animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <div className="mb-8 flex flex-col items-center gap-3 text-center md:hidden">
            <BrandMark size="sm" />
            <h1 className="font-display text-[28px] leading-[1.1] font-normal tracking-[-0.6px]">
              Wave CRM
            </h1>
          </div>
          {children}
        </motion.div>
      </div>
    </main>
  );
}
