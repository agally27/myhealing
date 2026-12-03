import { Logo } from "@/components/shared/logo";
import { OrganicBackdrop } from "@/components/shared/organic-backdrop";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative isolate hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <OrganicBackdrop className="opacity-40" />
        <Logo className="[&_span]:text-primary-foreground" />
        <figure className="max-w-md space-y-4">
          <blockquote className="font-heading text-4xl leading-tight">
            A gentle space to notice how you feel, and to care for yourself a little each day.
          </blockquote>
          <figcaption className="font-hand text-2xl text-primary-foreground/80">
            your personal healing journey
          </figcaption>
        </figure>
        <p className="text-sm text-primary-foreground/70">
          myhealing supports everyday wellbeing. It isn&apos;t a substitute for professional medical care.
        </p>
      </aside>
      <main className="relative isolate flex flex-col items-center justify-center px-5 py-12">
        <OrganicBackdrop className="lg:hidden" />
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <div className="w-full max-w-md animate-rise-in">{children}</div>
      </main>
    </div>
  );
}
