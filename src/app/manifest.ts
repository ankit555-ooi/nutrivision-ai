import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "NutriVision — Food Intelligence",
    short_name: "NutriVision",
    description:
      "AI meal photography analysis, micronutrient biometrics, and interactive 3D anatomy mapping.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0B0B0D",
    theme_color: "#E5B869",
    orientation: "portrait-primary",
    categories: ["health", "food", "education"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
