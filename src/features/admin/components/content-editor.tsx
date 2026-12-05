import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { ContentStatus, ContentType, Option } from "../content-types";
import { statusLabels } from "../content-types";
import { contentListPath } from "../nav";
import { ContentForm } from "./content-form";
import { RowsEditor } from "./rows-editor";
import { DeleteDraftButton, StatusControls } from "./status-controls";

type Props = {
  type: ContentType;
  item: Record<string, unknown> | null;
  childRows?: Record<string, unknown>[];
  activities?: Option[];
};

/** The shared create / edit screen for every content type (server component). */
export function ContentEditor({ type, item, childRows = [], activities = [] }: Props) {
  const id = (item?.id as string | undefined) ?? null;
  const title = item ? String(item[type.titleField] ?? "") : `New ${type.singular}`;
  const status = (item?.status as ContentStatus | undefined) ?? null;
  const published = status === "published";
  const childHeading =
    type.children === "ingredients" ? "Ingredients" : type.children === "days" ? "Days" : "References";

  return (
    <div className="max-w-3xl space-y-8">
      <Link
        href={contentListPath(type.key)}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> {type.label}
      </Link>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {status ? (
            <Badge variant={published ? "default" : "secondary"} className="rounded-full" data-testid="item-status">
              {statusLabels[status]}
            </Badge>
          ) : null}
          {item && !type.statusful ? (
            <Badge variant={item.enabled ? "default" : "secondary"} className="rounded-full">
              {item.enabled ? "Enabled" : "Not enabled"}
            </Badge>
          ) : null}
          {published && type.publicPath ? (
            <Link
              href={type.publicPath(item!)}
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              View as a member <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        <h1 className="text-3xl leading-tight break-words">{title}</h1>
        {item && !type.statusful && item.last_status === "error" ? (
          <p className="text-sm text-destructive">Last fetch failed: {String(item.last_error ?? "")}</p>
        ) : null}
      </header>

      {id && type.statusful && status ? (
        <section aria-label="Publishing" className="space-y-3 rounded-(--radius) border border-border bg-card p-5">
          <StatusControls
            typeKey={type.key}
            id={id}
            status={status}
            publishedBefore={Boolean(item?.published_at)}
            label={title}
          />
          {item?.published_at && !published ? (
            <p className="text-xs text-muted-foreground">
              This has been published before, so it can be archived but not deleted.
            </p>
          ) : null}
        </section>
      ) : null}
      {id && !type.statusful ? <DeleteDraftButton typeKey={type.key} id={id} label={title} /> : null}

      {type.publishRules?.length ? (
        <section aria-label="Rules" className="rounded-(--radius) bg-muted/60 p-4 text-sm">
          <p className="font-semibold">{type.statusful ? "Before publishing" : "Good to know"}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {type.publishRules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="details-heading" className="space-y-4">
        <h2 id="details-heading" className="font-heading text-2xl">
          Details
        </h2>
        <ContentForm typeKey={type.key} id={id} values={item ?? {}} />
      </section>

      {type.children ? (
        <section aria-labelledby="children-heading" className="space-y-4">
          <h2 id="children-heading" className="font-heading text-2xl">
            {childHeading}
          </h2>
          {id ? (
            <RowsEditor
              typeKey={type.key}
              id={id}
              kind={type.children}
              initialRows={childRows}
              activities={activities}
              expectedCount={type.children === "days" ? Number(item?.duration_days) : undefined}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Create the {type.singular} first, then add these.</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
