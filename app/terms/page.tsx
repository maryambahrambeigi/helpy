import { LegalPage } from "@/components/legal-page";

export default function TermsPage() {
  return <LegalPage kind="terms" contact={process.env.CONTACT_EMAIL?.trim() || ""} />;
}
