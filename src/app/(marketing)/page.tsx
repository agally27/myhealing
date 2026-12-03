import { HeartPulse, Lock, Sparkles, Sprout } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { OrganicBackdrop } from "@/components/shared/organic-backdrop";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";

const pillars = [
  {
    icon: HeartPulse,
    title: "Notice how you are",
    body: "A gentle daily check-in for mood, energy, stress and sleep — so patterns become visible over time.",
  },
  {
    icon: Sprout,
    title: "Grow at your pace",
    body: "Set intentions that matter to you. No guilt, no punishing streaks — just small, kind steps.",
  },
  {
    icon: Sparkles,
    title: "Guidance that knows you",
    body: "An AI companion that personalises support using only what you choose to share.",
  },
  {
    icon: Lock,
    title: "Private by design",
    body: "Your reflections are yours alone. Download everything or delete your account whenever you like.",
  },
];

export default function LandingPage({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <section className="relative isolate overflow-hidden">
        <OrganicBackdrop />
        <div className="mx-auto max-w-6xl px-5 pt-14 pb-20 sm:pt-24 sm:pb-28">
          <Suspense>
            <AccountNotice searchParams={searchParams} />
          </Suspense>
          <p className="font-hand text-2xl text-warm-foreground">your personal healing journey</p>
          <h1 className="mt-3 max-w-3xl text-5xl leading-[1.05] sm:text-7xl">
            A calm place to care for your whole self.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            myhealing brings together daily reflection, gentle practices and thoughtful guidance — shaped around you,
            and always on your terms.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href={routes.signUp}>Begin your journey</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={routes.signIn}>I already have an account</Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="pillars" className="mx-auto max-w-6xl px-5 pb-24">
        <h2 id="pillars" className="sr-only">
          What myhealing offers
        </h2>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-(--radius) bg-card p-6 ring-1 shadow-soft ring-border/70">
              <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

async function AccountNotice({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  if (params.account !== "deleted") return null;
  return (
    <FormMessage
      className="mb-10 max-w-xl"
      state={{
        ok: true,
        message: "Your account and all of your data have been permanently deleted. Take care of yourself.",
      }}
    />
  );
}
