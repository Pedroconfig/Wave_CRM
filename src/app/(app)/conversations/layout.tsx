import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { formatDate, formatTime } from "@/lib/format";
import { contactName } from "@/lib/contact";
import { ConversationRail, type RailItem } from "./conversation-rail";

function railTime(date: Date | null): string {
  if (!date) return "";
  const sameDay = new Date().toDateString() === date.toDateString();
  return sameDay ? formatTime(date) : formatDate(date);
}

export default async function ConversationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { organizationId } = await getTenantContext();

  const conversations = await prisma.conversation.findMany({
    where: { organizationId },
    orderBy: [{ lastMessageAt: { sort: "desc", nulls: "last" } }],
    select: {
      id: true,
      lastMessageAt: true,
      contact: { select: { firstName: true, lastName: true } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { body: true, direction: true },
      },
    },
  });

  const items: RailItem[] = conversations.map((c) => {
    const last = c.messages[0];
    return {
      id: c.id,
      name: contactName(c.contact),
      snippet: last?.body ?? "Sem mensagens ainda",
      time: railTime(c.lastMessageAt),
      outbound: last?.direction === "OUTBOUND",
    };
  });

  return (
    <div className="flex h-dvh min-h-0 w-full">
      <ConversationRail items={items} />
      <section className="flex min-w-0 flex-1 flex-col">{children}</section>
    </div>
  );
}
