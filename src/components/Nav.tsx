import { cn } from "@/lib/utils.ts";
import { PAGES } from "../lib/pages.ts";
import Link from "./Link.tsx";

export default function Nav({ path }: { path: string }) {
  return (
    <nav aria-label="Main" className="-mx-1.5 flex items-center gap-x-0.5 overflow-x-auto sm:mx-0 sm:gap-x-1">
      {PAGES.map((page) => {
        const current = page.path === path;
        return (
          <Link
            key={page.path}
            to={page.path}
            // aria-current is what tells a screen reader which page this is.
            // Colour alone would not, and colour alone is also what a reader
            // with low vision does not get. The weight change and the rule
            // under the label are the two visual carriers alongside it.
            aria-current={current ? "page" : undefined}
            className={cn(
              // Tighter on a phone so all five fit across 390px rather than
              // the last one scrolling out of sight behind the edge.
              "my-2 border px-1.5 py-1.5 font-sans text-xs leading-none font-bold whitespace-nowrap " +
                "uppercase focus-visible:outline-dell-yellow sm:px-2.5",
              current
                ? "border-white bg-white text-black"
                : "border-transparent text-white hover:border-white",
            )}
          >
            {page.label}
          </Link>
        );
      })}
    </nav>
  );
}
