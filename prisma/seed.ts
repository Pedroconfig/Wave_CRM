import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { defaultPipelineData } from "@/lib/pipeline";

const prisma = new PrismaClient();

const DEMO = {
  orgName: "Acme Ltda",
  orgSlug: "acme",
  ownerName: "Dono Acme",
  ownerEmail: "owner@acme.test",
  ownerPassword: "password123",
};

async function main() {
  const org = await prisma.organization.upsert({
    where: { slug: DEMO.orgSlug },
    update: {},
    create: { name: DEMO.orgName, slug: DEMO.orgSlug },
  });

  const passwordHash = await bcrypt.hash(DEMO.ownerPassword, 12);
  await prisma.user.upsert({
    where: { email: DEMO.ownerEmail },
    update: {},
    create: {
      name: DEMO.ownerName,
      email: DEMO.ownerEmail,
      passwordHash,
      role: UserRole.OWNER,
      organizationId: org.id,
    },
  });

  // Default pipeline + stages (only if the org has none yet).
  const existingPipeline = await prisma.pipeline.findFirst({
    where: { organizationId: org.id },
  });
  if (!existingPipeline) {
    await prisma.pipeline.create({ data: defaultPipelineData(org.id) });
  }

  console.log(
    `Seed concluído. Org "${org.name}" (${org.slug}). Login: ${DEMO.ownerEmail} / ${DEMO.ownerPassword}`,
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
