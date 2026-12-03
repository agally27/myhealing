import type { Metadata } from "next";
import { LegalPage } from "@/components/shared/legal-page";
import { SupportResources } from "@/components/shared/support-resources";

export const metadata: Metadata = { title: "Wellbeing disclaimer" };

export default function DisclaimerPage() {
  return (
    <LegalPage title="Wellbeing disclaimer" updated="3 December 2026">
      <p>
        myhealing is designed to support everyday wellbeing — reflection, relaxation, gentle movement and learning. It
        is not a medical device and does not provide medical, psychological, nutritional or other professional advice,
        diagnosis or treatment.
      </p>
      <h2>Please keep in mind</h2>
      <ul>
        <li>Always seek the advice of your GP or another qualified professional about any health concern.</li>
        <li>Never ignore or delay seeking professional advice because of something you read or heard in myhealing.</li>
        <li>
          Talk to a professional before starting a new exercise, breathing or dietary practice if you have a medical
          condition, are pregnant, or take medication.
        </li>
        <li>
          Check-ins, charts and insights reflect what you record. They are personal reflections, not clinical
          measurements.
        </li>
        <li>
          AI-generated guidance can be wrong. It is offered as general wellbeing support and is never a diagnosis or
          treatment plan.
        </li>
        <li>
          Information about natural and complementary therapies is educational. We aim to be clear about the strength of
          evidence, including where it is limited.
        </li>
      </ul>
      <h2>If you need help now</h2>
      <SupportResources intro="If you're struggling or feel unsafe, please reach out:" />
    </LegalPage>
  );
}
