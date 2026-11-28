import { Skeleton } from "@/components/app/primitives";
import { Container } from "@/components/ui/typography";

/** Route-level loading state for /app pages that render on the server (e.g. /app/r/[hash]). */
export default function AppLoading() {
  return (
    <Container className="flex flex-col gap-6 py-16" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-14 w-2/3" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="mt-6 h-56 w-full" />
    </Container>
  );
}
