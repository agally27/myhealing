import { SectionNav } from "@/components/shared/section-nav";
import { companionNav } from "@/features/companion/nav";

export default function CompanionLayout({ children }: LayoutProps<"/companion">) {
  return (
    <div className="space-y-8">
      <SectionNav items={companionNav} label="Companion sections" />
      {children}
    </div>
  );
}
