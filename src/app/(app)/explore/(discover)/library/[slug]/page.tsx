import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { EvidencePanel } from "@/features/discovery/components/evidence-badge";
import { References } from "@/features/discovery/components/references";
import { ReviewNote } from "@/features/discovery/components/review-note";
import { RichText } from "@/features/discovery/components/rich-text";
import { SaveButton } from "@/features/discovery/components/save-button";
import { readingMinutes, topicLabels } from "@/features/discovery/options";
import { getArticle, savedIds } from "@/features/discovery/server/service";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Article" };

export default function ArticlePage({ params }: PageProps<"/explore/library/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ArticleDetail params={params} />
    </Suspense>
  );
}

async function ArticleDetail({ params }: Pick<PageProps<"/explore/library/[slug]">, "params">) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [article, saved] = await Promise.all([getArticle(supabase, slug), savedIds(supabase, user.id, "article")]);
  if (!article) notFound();

  return (
    <article className="max-w-2xl space-y-6">
      <PageHeader
        eyebrow={`${topicLabels[article.topic]} · ${readingMinutes(article.body)} min read`}
        title={article.title}
        description={article.summary}
        actions={
          <SaveButton
            contentType="article"
            contentId={article.id}
            title={article.title}
            saved={saved.has(article.id)}
            withLabel
          />
        }
      />
      {article.author_name ? <p className="text-sm text-muted-foreground">By {article.author_name}</p> : null}
      {article.evidence_level ? <EvidencePanel level={article.evidence_level} /> : null}
      <RichText text={article.body} />
      <References references={article.references} />
      <ReviewNote reviewedBy={article.reviewed_by} reviewedAt={article.reviewed_at} />
    </article>
  );
}
