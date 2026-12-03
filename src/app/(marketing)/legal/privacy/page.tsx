import type { Metadata } from "next";
import { LegalPage } from "@/components/shared/legal-page";

export const metadata: Metadata = { title: "Privacy notice" };

export default function PrivacyNoticePage() {
  return (
    <LegalPage title="Privacy notice" updated="3 December 2026" draft>
      <p>
        Your wellbeing information is personal and sensitive. This notice explains what myhealing stores, why, and the
        control you have over it.
      </p>
      <h2>What we store</h2>
      <ul>
        <li>Account details: your email address, the name you give us and your timezone.</li>
        <li>
          Preferences you choose to share: goals, interests, lifestyle, practice experience, dietary preferences and
          allergies.
        </li>
        <li>
          Wellbeing records you create: daily check-ins (mood, energy, stress, sleep quality and optional notes) and
          wellness goals.
        </li>
        <li>Your AI permissions: which categories of information you allow the AI companion to use.</li>
        <li>Limited security records, such as when your data was exported or your account deleted.</li>
      </ul>
      <h2>Why we use it</h2>
      <p>
        To provide and personalise the service you ask for. Information about your health and wellbeing is treated as
        special category data and is processed on the basis of your explicit consent, which you can withdraw at any time
        by changing your settings or deleting your account.
      </p>
      <h2>The AI companion</h2>
      <p>
        The companion can only use the categories you switch on under Profile → Privacy & AI. All categories are off by
        default. When enabled, only information relevant to your request is shared with the AI provider, and we do not
        use your data to train AI models.
      </p>
      <h2>Who can see it</h2>
      <p>
        Only you. Your records are protected by per-user access controls in our database. Our administrators cannot
        browse your check-ins or goals. We use service providers to host the application and database, who process data
        only on our instructions.
      </p>
      <h2>Your rights</h2>
      <ul>
        <li>Access and portability: download all your data from Profile → Privacy & AI.</li>
        <li>Correction: update your details and preferences at any time.</li>
        <li>Erasure: delete your account, which permanently removes your data.</li>
        <li>You can also complain to the Information Commissioner&apos;s Office (ico.org.uk).</li>
      </ul>
    </LegalPage>
  );
}
