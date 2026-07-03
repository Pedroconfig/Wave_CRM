import { notFound } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { deleteTag, updateTag } from "../actions";
import { TagForm } from "../tag-form";

export default async function EditTagPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { organizationId } = await getTenantContext();

  const tag = await prisma.tag.findFirst({ where: { id, organizationId } });
  if (!tag) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-8">
      <h1 className="mb-6 font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Editar tag</h1>

      <TagForm
        action={updateTag}
        tagId={tag.id}
        submitLabel="Salvar alterações"
        defaultValues={{ name: tag.name, color: tag.color ?? "#533afd" }}
      />

      <div className="mt-10 border-t pt-6">
        <h2 className="text-[18px] leading-[1.4] font-light text-destructive">Zona de perigo</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Excluir a tag remove-a dos contatos e negócios (eles não são apagados).
        </p>
        <form action={deleteTag}>
          <input type="hidden" name="id" value={tag.id} />
          <Button type="submit" variant="destructive" size="sm">
            Excluir tag
          </Button>
        </form>
      </div>
    </main>
  );
}
