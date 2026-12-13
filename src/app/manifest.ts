import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Halden — Suivi de prospection",
    short_name: "Halden",
    description:
      "Enregistrez vos prospects, suivez vos relances WhatsApp du jour et lisez votre funnel de conversion.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F5F1EA",
    theme_color: "#7D5A44",
    lang: "fr",
    icons: [
      {
        src: "/icons/halden-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/halden-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/halden-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
