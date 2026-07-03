import Link from "next/link";
import { Plus } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { TagChip } from "@/components/tag-chip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function TagsPage() {
  const { organizationId } = await getTenantContext();

  const tags = await prisma.tag.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      color: true,
      _count: { select: { contacts: true, deals: true } },
    },
  });

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-8">
      <PageHeader
        title="Tags"
        subtitle={`${tags.length} tag${tags.length === 1 ? "" : "s"}`}
        action={
          <Link href="/tags/new" className={buttonVariants()}>
            <Plus size={16} /> Nova tag
          </Link>
        }
      />

      {tags.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted-foreground">
          Nenhuma tag ainda. Clique em “Nova tag” para começar.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tag</TableHead>
                <TableHead>Contatos</TableHead>
                <TableHead>Negócios</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {tags.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <TagChip name={t.name} color={t.color} />
                  </TableCell>
                  <TableCell>{t._count.contacts}</TableCell>
                  <TableCell>{t._count.deals}</TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/tags/${t.id}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      Editar
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </main>
  );
}
