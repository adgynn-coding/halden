import { ProspectForm } from "@/components/prospect-form";
import { requireSession } from "@/lib/auth-session";
import { getTodayAbidjan } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function NewProspectPage() {
  await requireSession();
  return <ProspectForm defaultFollowUpDate={getTodayAbidjan()} />;
}
