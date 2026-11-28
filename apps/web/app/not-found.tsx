import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { SplitText } from "@/components/motion/split-text";
import { ArrowRight, Button } from "@/components/ui/button";
import { Container, Eyebrow, PixelHeading } from "@/components/ui/typography";

export const metadata: Metadata = {
  title: "Page not found — Forrel",
  description: "This page doesn't exist. Verify a file, browse projects, or read the docs.",
  robots: { index: false },
};

/** 404 for unmatched URLs and notFound(), in the site's style. */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-brand focus:px-3 focus:py-2 focus:text-on-brand"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="bg-dot-grid flex flex-1 items-center outline-none">
        <Container className="flex flex-col gap-8 py-20 sm:py-28">
          <p aria-hidden="true" className="text-display-xl text-brand-ink">
            <SplitText text="404" />
          </p>
          <Eyebrow>Page not found</Eyebrow>
          <PixelHeading as="h1" lead="No record of" main="this page." />
          <p className="max-w-md text-body text-muted-foreground">
            The address may be mistyped, or the page moved. If you were checking a file, the
            verifier is the place to go.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/app/verify">
                Verify a file <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/">Back to the home page</Link>
            </Button>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
