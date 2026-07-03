import { createCompany } from "../actions";
import { CompanyForm } from "../company-form";

export default function NewCompanyPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <h1 className="mb-6 font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Nova empresa</h1>
      <CompanyForm action={createCompany} submitLabel="Criar empresa" />
    </main>
  );
}
