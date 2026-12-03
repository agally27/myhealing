import { Skeleton } from "@/components/ui/skeleton";

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-64" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-48 rounded-(--radius)" />
        <Skeleton className="h-48 rounded-(--radius)" />
        <Skeleton className="h-40 rounded-(--radius) md:col-span-2" />
      </div>
    </div>
  );
}
