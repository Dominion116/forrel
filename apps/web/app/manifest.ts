import type { MetadataRoute } from "next";

/** Web app manifest (installable, themed to the dark page). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Forrel — Releases that still verify after Q-Day",
    short_name: "Forrel",
    description:
      "Post-quantum release and firmware signing log on QoreChain. Drop any file to see if it's genuine.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
