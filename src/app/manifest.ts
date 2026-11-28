import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EcoTrack — Carbon Footprint Assessment",
    short_name: "EcoTrack",
    description:
      "Bilingual personal carbon footprint tracker: log activities, analyse emissions, follow reduction recommendations.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b110d",
    theme_color: "#166534",
    lang: "en",
    categories: ["lifestyle", "education", "utilities"],
    icons: [
      { src: "/icons/icon.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Add Activity",
        short_name: "Add",
        url: "/activities/new",
        icons: [{ src: "/icons/icon.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Dashboard",
        short_name: "Dashboard",
        url: "/dashboard",
        icons: [{ src: "/icons/icon.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
