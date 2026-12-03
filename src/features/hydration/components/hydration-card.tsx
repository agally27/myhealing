"use client";

import { GlassWater, Minus, Plus } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { setGlassesAction } from "../actions";
import { HYDRATION_GUIDE, MAX_GLASSES } from "../guidance";

export function HydrationCard({ glasses }: { glasses: number }) {
  const [value, setValue] = useOptimistic(glasses);
  const [, startTransition] = useTransition();

  function change(next: number) {
    const clamped = Math.max(0, Math.min(MAX_GLASSES, next));
    startTransition(async () => {
      setValue(clamped);
      const fd = new FormData();
      fd.set("glasses", String(clamped));
      const res = await setGlassesAction(fd);
      if (!res.ok) toast.error(res.error);
    });
  }

  const slots = Math.max(HYDRATION_GUIDE.max, value);
  return (
    <Card className="animate-rise-in" aria-labelledby="hydration-title">
      <CardHeader>
        <CardTitle id="hydration-title">Water today</CardTitle>
        <CardDescription>
          The NHS suggests {HYDRATION_GUIDE.min} to {HYDRATION_GUIDE.max} glasses of fluid a day.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <Button variant="outline" size="icon" aria-label="Remove a glass" onClick={() => change(value - 1)}>
            <Minus />
          </Button>
          <p className="text-center" aria-live="polite">
            <span className="font-heading text-4xl">{value}</span>
            <span className="block text-sm text-muted-foreground">{value === 1 ? "glass" : "glasses"}</span>
          </p>
          <Button variant="outline" size="icon" aria-label="Add a glass" onClick={() => change(value + 1)}>
            <Plus />
          </Button>
        </div>
        <div className="flex flex-wrap justify-center gap-1.5" aria-hidden="true">
          {Array.from({ length: slots }, (_, i) => (
            <GlassWater
              key={i}
              className={cn("size-5 transition-colors", i < value ? "text-chart-3" : "text-muted-foreground/30")}
            />
          ))}
        </div>
        {value >= HYDRATION_GUIDE.min ? (
          <p className="text-center text-sm font-semibold text-primary">Nicely done — you&apos;re well hydrated.</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
