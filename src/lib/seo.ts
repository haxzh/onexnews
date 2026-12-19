import type { Metadata } from "next";

const DEFAULT_SITE_URL = "https://onexnews.com";

export function getSiteUrl() {
  return new URL(process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).origin;
}

export function getAbsoluteUrl(path: string) {
  return new URL(path, `${getSiteUrl()}/`).toString();
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => {
    switch (character) {
      case "<": return "\\u003c";
      case ">": return "\\u003e";
      case "&": return "\\u0026";
      case "\u2028": return "\\u2028";
      case "\u2029": return "\\u2029";
      default: return character;
    }
  });
}

export function createPublicMetadata({
  title,
  description,
  path,
  noIndex = false,
  image,
}: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  image?: string;
}): Metadata {
  const url = getAbsoluteUrl(path);
  const images = image ? [{ url: image, alt: title }] : undefined;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: !noIndex, follow: true },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      siteName: "ONEXNEWS",
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description,
      ...(images ? { images } : {}),
    },
  };
}

const CATEGORY_PATHS: Record<string, string> = {
  "Latest News": "/latest-news",
  Education: "/Education",
  Business: "/business",
  "Real State": "/real-estate",
  Events: "/Events",
  Assets: "/Assets",
  "Photo & Gallery": "/photo-gallery",
  "Corporate News": "/corporate-news",
  "CSR Activity": "/csr-activity",
};

export function getCategoryPath(category: string) {
  return CATEGORY_PATHS[category] || "/news";
}

export function createCategoryMetadata(category: string, title: string, noIndex = false): Metadata {
  const description = category === "Photo & Gallery"
    ? "Browse photo galleries and visual stories from ONEXNEWS."
    : `Read ${title.toLowerCase()} news, reporting and updates from ONEXNEWS.`;
  return createPublicMetadata({
    title: `${title} news and stories`,
    description,
    path: getCategoryPath(category),
    noIndex,
  });
}

export function createCollectionStructuredData(title: string, path: string, description: string) {
  const url = getAbsoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#collection`,
        url,
        name: title,
        description,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: getAbsoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: title, item: url },
        ],
      },
    ],
  };
}
