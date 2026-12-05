import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { SectionNav } from "@/components/shared/section-nav";
import { nutritionNav } from "@/features/nutrition/nav";
import { routes } from "@/lib/routes";

export default function NutritionLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <Link
        href={routes.explore}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Explore
      </Link>
      <SectionNav items={nutritionNav} label="Nutrition" />
      {children}
    </div>
  );
}
