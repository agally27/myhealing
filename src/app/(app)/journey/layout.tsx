import { SectionNav } from "@/components/shared/section-nav";
import { journeyNav } from "@/features/journey/nav";

export default function JourneyLayout({ children }: LayoutProps<"/journey">) {
  return (
    <div className="space-y-8">
      <SectionNav items={journeyNav} label="Journey sections" />
      {children}
    </div>
  );
}
