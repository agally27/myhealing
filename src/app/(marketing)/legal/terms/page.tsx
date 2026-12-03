import type { Metadata } from "next";
import { LegalPage } from "@/components/shared/legal-page";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="3 December 2026" draft>
      <p>
        These terms will set out the agreement between you and myhealing when you use the service. The full terms are
        being prepared and will be reviewed by a legal professional before launch.
      </p>
      <h2>In summary</h2>
      <ul>
        <li>myhealing is a wellbeing service, not medical care. Please read our wellbeing disclaimer.</li>
        <li>You must be 18 or over to create an account.</li>
        <li>Keep your sign-in details secure and let us know if you think your account has been compromised.</li>
        <li>You own the content you create, such as notes and goals.</li>
        <li>You can stop using myhealing and delete your account at any time.</li>
      </ul>
    </LegalPage>
  );
}
