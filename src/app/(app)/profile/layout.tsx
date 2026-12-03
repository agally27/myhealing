import { SectionNav } from "@/components/shared/section-nav";
import { profileNav } from "@/features/profile/nav";

export default function ProfileLayout({ children }: LayoutProps<"/profile">) {
  return (
    <div className="space-y-8">
      <SectionNav items={profileNav} label="Profile sections" />
      {children}
    </div>
  );
}
