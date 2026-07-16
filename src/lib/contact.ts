/** Full display name from a contact's first/last name parts. */
export function contactName(contact: {
  firstName: string;
  lastName?: string | null;
}): string {
  return `${contact.firstName} ${contact.lastName ?? ""}`.trim();
}
