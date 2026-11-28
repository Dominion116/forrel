"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ArrowRight, Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Phones and tablets only: a bottom bar with the primary CTA that appears once the hero's own
 * buttons have scrolled away, and hides again over the verifier and the closing CTA
 * (both already show the same action).
 */
export function StickyMobileCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const watch = ["top", "verify", "closer", "site-footer"].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (watch.length === 0) return;
    const visible = new Set<string>(["top"]);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        setShow(visible.size === 0);
      },
      { threshold: 0.05 },
    );
    watch.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div
      aria-hidden={!show}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm transition-transform duration-300 ease-(--ease-out) lg:hidden",
        show ? "translate-y-0" : "pointer-events-none translate-y-full",
      )}
    >
      <div className="flex gap-3">
        <Button asChild size="md" className="flex-1" tabIndex={show ? 0 : -1}>
          <a href="#verify">
            Verify a file <ArrowRight />
          </a>
        </Button>
        <Button asChild variant="outline-brand" size="md" tabIndex={show ? 0 : -1}>
          <Link href="/app">Open app</Link>
        </Button>
      </div>
    </div>
  );
}
