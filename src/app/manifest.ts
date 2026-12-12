import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Caisse de promotion",
    short_name: "Caisse",
    description: "Suivi de la caisse de la promotion",
    start_url: "/auth",
    scope: "/",
    display: "standalone",
    background_color: "#f4f6f1",
    theme_color: "#176b4a",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
