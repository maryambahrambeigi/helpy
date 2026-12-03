import { LegalPage } from "@/components/legal-page";

export default function PrivacyPage() {
  return <LegalPage kind="privacy" contact={process.env.CONTACT_EMAIL?.trim() || ""} />;
}
