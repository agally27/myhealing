import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { SectionNav } from "@/components/shared/section-nav";
import { discoverNav } from "@/features/discovery/nav";
import { routes } from "@/lib/routes";

export default function DiscoverLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <Link
        href={routes.explore}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Explore
      </Link>
      <SectionNav items={discoverNav} label="Discover" />
      {children}
    </div>
  );
}
