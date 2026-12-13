import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ProspectForm } from "@/components/prospect-form";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { requireSession } from "@/lib/auth-session";
import { getTodayAbidjan } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function EditProspectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const db = getDb();

  const [prospect] = await db
    .select()
    .from(prospects)
    .where(and(eq(prospects.id, id), eq(prospects.userId, session.user.id)))
    .limit(1);

  if (!prospect) {
    notFound();
  }

  return (
    <ProspectForm
      initialProspect={prospect}
      defaultFollowUpDate={getTodayAbidjan()}
    />
  );
}
