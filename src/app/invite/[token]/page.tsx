import Link from "next/link";
import { WarningCircle } from "@phosphor-icons/react/ssr";

import { prisma } from "@/lib/prisma";
import { roleLabel } from "@/lib/roles";
import { buttonVariants } from "@/components/ui/button";
import { AuthShell } from "@/components/auth-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AcceptForm } from "./accept-form";

function Notice({ title, message }: { title: string; message: string }) {
  return (
    <AuthShell
      headline="Você foi convidado"
      subhead="Alguém do time te chamou para colaborar no Wave CRM."
    >
      <Card>
        <CardHeader>
          <div className="mb-2 flex size-9 items-center justify-center rounded-full bg-overdue/12 text-overdue">
            <WarningCircle size={18} weight="duotone" />
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            Ir para o login
          </Link>
        </CardContent>
      </Card>
    </AuthShell>
  );
}

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const invitation = await prisma.invitation.findUnique({
    where: { token },
    select: {
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      organization: { select: { name: true } },
    },
  });

  if (!invitation) {
    return <Notice title="Convite inválido" message="Este link não existe." />;
  }
  if (invitation.status !== "PENDING") {
    return (
      <Notice
        title="Convite indisponível"
        message="Este convite já foi usado ou revogado."
      />
    );
  }
  if (invitation.expiresAt < new Date()) {
    return <Notice title="Convite expirado" message="Peça um novo convite." />;
  }

  return (
    <AuthShell
      headline={`Entrar na ${invitation.organization.name}`}
      subhead={`Convite como ${roleLabel(invitation.role)}, só falta criar sua senha.`}
    >
      <Card>
        <CardHeader>
          <CardTitle>Entrar na {invitation.organization.name}</CardTitle>
          <CardDescription>
            Convite para <span className="font-normal">{invitation.email}</span> como{" "}
            <span className="font-normal">{roleLabel(invitation.role)}</span>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AcceptForm token={token} email={invitation.email} />
        </CardContent>
      </Card>
    </AuthShell>
  );
}
