import { requireSession } from "@/lib/session";
import { roleLabel } from "@/lib/roles";
import { AppSidebar } from "@/components/app-sidebar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  return (
    <div className="flex min-h-dvh w-full">
      <AppSidebar
        user={{ name: session.name, roleLabel: roleLabel(session.role) }}
      />
      <div className="flex min-w-0 flex-1 flex-col pt-14 md:pt-0">
        {children}
      </div>
    </div>
  );
}
