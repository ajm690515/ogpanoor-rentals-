import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const mode = process.env.PORTAL_MODE ?? "all";

  if (mode === "admin") {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/api/"],
    },
  };
}
