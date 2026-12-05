import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { SectionNav } from "@/components/shared/section-nav";
import { studioNav } from "@/features/studios/nav";
import { routes } from "@/lib/routes";

export default function StudiosLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <Link
        href={routes.explore}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Explore
      </Link>
      <SectionNav items={studioNav} label="Studios" />
      {children}
    </div>
  );
}
