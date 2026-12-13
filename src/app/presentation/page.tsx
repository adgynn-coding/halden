import { LandingPage } from "@/components/landing-page";
import { getSession } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export default async function PresentationPage() {
  const session = await getSession();
  return <LandingPage isSignedIn={Boolean(session)} />;
}
