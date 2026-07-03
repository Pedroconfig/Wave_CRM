import { createTag } from "../actions";
import { TagForm } from "../tag-form";

export default function NewTagPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-8">
      <h1 className="mb-6 font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Nova tag</h1>
      <TagForm action={createTag} submitLabel="Criar tag" />
    </main>
  );
}
