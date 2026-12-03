import { cn } from "@/lib/utils";

/** Soft, slow-drifting organic shapes. Purely decorative. */
export function OrganicBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      <svg
        className="absolute -top-24 -right-24 size-[26rem] animate-drift opacity-60 dark:opacity-30"
        viewBox="0 0 200 200"
      >
        <path
          className="fill-eucalyptus/60"
          d="M44.6,-62.6C56.9,-52.3,64.9,-37.3,70.4,-21.1C75.9,-4.9,78.8,12.5,72.9,26.1C67,39.7,52.3,49.5,37.4,58.3C22.5,67.1,7.4,74.9,-8.8,76.4C-25,77.9,-42.3,73.1,-54.7,62.2C-67.1,51.3,-74.6,34.3,-77.1,16.8C-79.6,-0.7,-77.1,-18.7,-68.6,-32.6C-60.1,-46.5,-45.6,-56.3,-31,-65.6C-16.4,-74.9,-1.7,-83.7,12.2,-81.6C26.1,-79.5,32.3,-72.9,44.6,-62.6Z"
          transform="translate(100 100)"
        />
      </svg>
      <svg
        className="absolute -bottom-32 -left-24 size-[22rem] animate-drift opacity-50 [animation-delay:-6s] dark:opacity-20"
        viewBox="0 0 200 200"
      >
        <path
          className="fill-sand"
          d="M39.5,-51.4C52.6,-44.9,65.4,-35,70.1,-21.8C74.8,-8.6,71.4,7.9,64.2,21.6C57,35.3,46,46.2,33.2,53.8C20.4,61.4,5.8,65.7,-9.6,66.1C-25,66.5,-41.2,63,-52.3,53.3C-63.4,43.6,-69.4,27.7,-71.1,11.6C-72.8,-4.5,-70.2,-20.8,-61.6,-32.5C-53,-44.2,-38.4,-51.3,-24.8,-57.5C-11.2,-63.7,1.4,-69,13.6,-66.8C25.8,-64.6,26.4,-57.9,39.5,-51.4Z"
          transform="translate(100 100)"
        />
      </svg>
    </div>
  );
}
