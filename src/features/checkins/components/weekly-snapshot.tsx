import { LineChart } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { weekdayShort } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { scaleLabel } from "../scales";

type Day = { date: string; mood: number | null; energy: number | null; stress: number | null };

const series = [
  { key: "mood", label: "Mood", className: "bg-chart-1" },
  { key: "energy", label: "Energy", className: "bg-chart-2" },
  { key: "stress", label: "Stress", className: "bg-chart-3" },
] as const;

export function WeeklySnapshot({ days, today }: { days: Day[]; today: string }) {
  const logged = days.filter((d) => d.mood !== null).length;
  return (
    <Card className="animate-rise-in" aria-labelledby="snapshot-title">
      <CardHeader>
        <CardTitle id="snapshot-title">Your last 7 days</CardTitle>
        <CardDescription>
          {logged === 0 ? "Your check-ins will gather here." : `You checked in on ${logged} of the last 7 days.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {logged === 0 ? (
          <EmptyState
            icon={LineChart}
            title="Nothing to show yet"
            description="After a few check-ins you'll start to see your patterns."
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-muted-foreground" aria-hidden="true">
              {series.map((s) => (
                <span key={s.key} className="flex items-center gap-1.5">
                  <span className={cn("size-2.5 rounded-full", s.className)} /> {s.label}
                </span>
              ))}
            </div>
            <div className="grid h-36 grid-cols-7 items-end gap-2" aria-hidden="true">
              {days.map((d) => (
                <div key={d.date} className="flex h-full flex-col items-center gap-2">
                  <div className="flex w-full flex-1 items-end justify-center gap-0.5">
                    {series.map((s) => (
                      <span
                        key={s.key}
                        className={cn(
                          "w-1/4 max-w-2.5 rounded-full transition-all",
                          s.className,
                          d[s.key] === null && "opacity-0",
                        )}
                        style={{ height: `${((d[s.key] ?? 0) / 5) * 100}%` }}
                      />
                    ))}
                  </div>
                  <span
                    className={cn("text-xs text-muted-foreground", d.date === today && "font-bold text-foreground")}
                  >
                    {weekdayShort(d.date)}
                  </span>
                </div>
              ))}
            </div>
            <table className="sr-only">
              <caption>Check-ins for the last 7 days</caption>
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  {series.map((s) => (
                    <th key={s.key} scope="col">
                      {s.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date}>
                    <th scope="row">{d.date}</th>
                    {series.map((s) => (
                      <td key={s.key}>{scaleLabel(s.key, d[s.key]) ?? "No check-in"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        <p className="text-xs text-muted-foreground">These are your own reflections, not clinical measurements.</p>
      </CardContent>
    </Card>
  );
}
