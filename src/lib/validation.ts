import { z } from "zod";

export const registerSchema = z.object({
  orgName: z.string().trim().min(2, "Nome da empresa muito curto").max(100),
  name: z.string().trim().min(2, "Nome muito curto").max(100),
  email: z.string().trim().toLowerCase().email("Email inválido"),
  password: z.string().min(8, "A senha precisa de ao menos 8 caracteres").max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email inválido"),
  password: z.string().min(1, "Informe a senha"),
});

export const contactSchema = z.object({
  firstName: z.string().trim().min(1, "Nome é obrigatório").max(100),
  lastName: z.string().trim().max(100).optional(),
  email: z.string().trim().toLowerCase().email("Email inválido").optional(),
  phone: z.string().trim().max(40).optional(),
  source: z.string().trim().max(100).optional(),
});

export const companySchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório").max(120),
  domain: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  industry: z.string().trim().max(100).optional(),
});

function isGroupedNumber(value: string, separator: "," | "."): boolean {
  const groups = value.split(separator);
  return (
    groups.length > 1 &&
    groups[0].length > 0 &&
    groups[0].length <= 3 &&
    groups.slice(1).every((group) => group.length === 3)
  );
}

function normalizeCurrencyInput(value: string): string | null {
  const clean = value.trim().replace(/\s/g, "").replace(/[^\d,.-]/g, "");
  const sign = clean.startsWith("-") ? "-" : "";
  const unsigned = sign ? clean.slice(1) : clean;

  if (!unsigned || unsigned.includes("-") || !/\d/.test(unsigned)) return null;

  const lastComma = unsigned.lastIndexOf(",");
  const lastDot = unsigned.lastIndexOf(".");
  let normalized = unsigned;

  if (lastComma !== -1 && lastDot !== -1) {
    const decimalSeparator = lastComma > lastDot ? "," : ".";
    const thousandsSeparator = decimalSeparator === "," ? "." : ",";
    normalized = unsigned.split(thousandsSeparator).join("");
    if (decimalSeparator === ",") normalized = normalized.replace(",", ".");
  } else if (lastComma !== -1) {
    normalized = isGroupedNumber(unsigned, ",")
      ? unsigned.replace(/,/g, "")
      : unsigned.replace(",", ".");
  } else if (lastDot !== -1 && isGroupedNumber(unsigned, ".")) {
    normalized = unsigned.replace(/\./g, "");
  }

  if (normalized.startsWith(".")) normalized = `0${normalized}`;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;

  return `${sign}${normalized}`;
}

export function parseCurrencyInput(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return Number.NaN;

  const trimmed = value.trim();
  if (!trimmed) return 0;

  const normalized = normalizeCurrencyInput(trimmed);
  if (!normalized) return Number.NaN;

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export const dealSchema = z.object({
  title: z.string().trim().min(1, "Título é obrigatório").max(200),
  value: z.preprocess(
    parseCurrencyInput,
    z
      .number({ message: "Valor inválido" })
      .min(0, "Valor não pode ser negativo")
      .max(1_000_000_000, "Valor muito alto"),
  ),
  currency: z.enum(["BRL", "USD", "EUR"]).default("BRL"),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Título é obrigatório").max(200),
  description: z.string().trim().max(2000).optional(),
});

export const tagSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório").max(50),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida")
    .optional(),
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email inválido"),
  role: z.enum(["ADMIN", "MANAGER", "SALES"]),
});

export const acceptInviteSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto").max(100),
  password: z.string().min(8, "A senha precisa de ao menos 8 caracteres").max(200),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
export type CompanyInput = z.infer<typeof companySchema>;
export type DealInput = z.infer<typeof dealSchema>;
export type TaskInput = z.infer<typeof taskSchema>;

/** Read a FormData field as a trimmed string, or undefined when empty. */
export function optionalField(data: FormData, key: string): string | undefined {
  const value = data.get(key);
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Turn "Acme Ltda" into "acme-ltda". */
export function slugify(input: string): string {
  const stripped = input
    .normalize("NFKD")
    // Remove combining diacritical marks (U+0300–U+036F).
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return stripped || "org";
}
