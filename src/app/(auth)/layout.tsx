import { AuthShell } from "@/components/auth-shell";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthShell
      headline={
        <>
          Fluxos de vendas que{" "}
          <span className="text-[color:var(--sidebar-primary)]">fluem</span>.
        </>
      }
      subhead="Pipeline, contatos e forecast num só lugar, pensado para times que vivem de fechar negócio."
    >
      {children}
    </AuthShell>
  );
}
