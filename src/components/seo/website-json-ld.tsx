import { getAbsoluteUrl, getSiteUrl, serializeJsonLd } from "@/lib/seo";

export default function WebsiteJsonLd() {
  const siteUrl = getSiteUrl();
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsMediaOrganization",
        "@id": `${siteUrl}/#organization`,
        name: "ONEXNEWS",
        url: siteUrl,
        description: "Independent perspective. Clear reporting.",
        logo: {
          "@type": "ImageObject",
          url: getAbsoluteUrl("/onex-logo.png"),
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "ONEXNEWS",
        publisher: { "@id": `${siteUrl}/#organization` },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
