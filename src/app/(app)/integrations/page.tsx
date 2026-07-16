import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { canManageTeam } from "@/lib/roles";
import { isMetaAppConfigured } from "@/lib/whatsapp";
import { PageHeader } from "@/components/page-header";
import { WhatsAppConnect } from "./whatsapp-connect";

export default async function IntegrationsPage() {
  const { organizationId, role } = await getTenantContext();
  const canManage = canManageTeam(role);

  const integration = await prisma.whatsAppIntegration.findUnique({
    where: { organizationId },
    select: {
      status: true,
      displayPhoneNumber: true,
      verifiedName: true,
      webhookSubscribed: true,
      error: true,
    },
  });

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-8">
      <PageHeader
        title="Integrações"
        subtitle="Conecte canais externos ao CRM — hoje, o WhatsApp."
      />

      <WhatsAppConnect
        integration={integration}
        canManage={canManage}
        mode={isMetaAppConfigured() ? "live" : "demo"}
        metaAppId={process.env.NEXT_PUBLIC_META_APP_ID}
        metaConfigId={process.env.NEXT_PUBLIC_META_CONFIG_ID}
      />
    </main>
  );
}
