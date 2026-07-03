"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Buildings,
  ChartBar,
  Kanban,
  List,
  ListChecks,
  SquaresFour,
  Tag,
  Users,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { EntityAvatar } from "@/components/entity-avatar";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { WaveMark } from "@/components/wave-mark";

const NAV = [
  { href: "/dashboard", label: "Painel", icon: SquaresFour },
  { href: "/reports", label: "Relatórios", icon: ChartBar },
  { href: "/deals", label: "Negócios", icon: Kanban },
  { href: "/contacts", label: "Contatos", icon: Users },
  { href: "/companies", label: "Empresas", icon: Buildings },
  { href: "/tasks", label: "Tarefas", icon: ListChecks },
  { href: "/tags", label: "Tags", icon: Tag },
  { href: "/team", label: "Equipe", icon: UsersThree },
];

function Brand() {
  return (
    <div className="flex items-center gap-2 px-2">
      <span className="icon-chip icon-chip-sm bg-sidebar-primary text-sidebar-primary-foreground">
        <WaveMark size={14} />
      </span>
      <span className="font-display text-lg font-light tracking-tight">
        Wave
      </span>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-0.5 px-2">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-normal transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
            )}
          >
            <span
              className={cn(
                "icon-chip icon-chip-sm transition-colors",
                active ? "bg-sidebar-primary/20 text-sidebar-primary" : "text-current",
              )}
            >
              <Icon size={16} weight={active ? "duotone" : "regular"} />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function Footer({ user }: { user: { name: string; roleLabel: string } }) {
  return (
    <div className="border-t border-sidebar-border p-2">
      <div className="flex items-center gap-2 rounded-md px-2 py-1.5">
        <EntityAvatar name={user.name} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-normal">{user.name}</p>
          <p className="truncate text-xs text-sidebar-foreground/60">
            {user.roleLabel}
          </p>
        </div>
        <ThemeToggle className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground" />
      </div>
      <div className="px-1 pt-1">
        <LogoutButton />
      </div>
    </div>
  );
}

export function AppSidebar({
  user,
}: {
  user: { name: string; roleLabel: string };
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
        <div aria-hidden className="bg-mesh pointer-events-none absolute inset-0 opacity-[0.08]" />
        <div className="relative flex h-14 items-center">
          <Brand />
        </div>
        <div className="relative flex flex-1 flex-col">
          <NavList />
          <Footer user={user} />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-sidebar-border bg-sidebar px-3 text-sidebar-foreground md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
          className="inline-flex size-9 items-center justify-center rounded-md text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          <List size={20} />
        </button>
        <Brand />
        <ThemeToggle className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground" />
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-foreground/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
            <div className="flex h-14 items-center justify-between pr-2">
              <Brand />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar menu"
                className="inline-flex size-9 items-center justify-center rounded-md text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              >
                <X size={20} />
              </button>
            </div>
            <NavList onNavigate={() => setOpen(false)} />
            <Footer user={user} />
          </div>
        </div>
      )}
    </>
  );
}
