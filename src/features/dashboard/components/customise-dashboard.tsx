"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { saveDashboardSectionsAction } from "../actions";
import { dashboardSections, type DashboardSectionId } from "../sections";

export function CustomiseDashboard({ visible }: { visible: DashboardSectionId[] }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set(visible));
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const fd = new FormData();
      for (const id of selected) fd.append("visible", id);
      const res = await saveDashboardSectionsAction(fd);
      if (res.ok) {
        setOpen(false);
        toast.success("Your home has been updated.");
      } else toast.error(res.error);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setSelected(new Set(visible));
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <SlidersHorizontal /> Customise
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-(--radius)">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-normal">Make home yours</DialogTitle>
          <DialogDescription>Choose what you&apos;d like to see each day.</DialogDescription>
        </DialogHeader>
        <ul className="divide-y divide-border">
          {dashboardSections.map((section) => (
            <li key={section.id} className="flex items-center justify-between py-3">
              <Label htmlFor={`section-${section.id}`} className="text-sm font-semibold">
                {section.label}
              </Label>
              <Switch
                id={`section-${section.id}`}
                checked={selected.has(section.id)}
                onCheckedChange={(on) =>
                  setSelected((prev) => {
                    const next = new Set(prev);
                    if (on) next.add(section.id);
                    else next.delete(section.id);
                    return next;
                  })
                }
              />
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button onClick={save} disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
