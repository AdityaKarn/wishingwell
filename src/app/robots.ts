import type { MetadataRoute } from "next";

/**
 * /keep is deliberately absent: a crawler must be able to fetch it to see its
 * noindex header, and without a token there is nothing on it to read.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] } };
}
