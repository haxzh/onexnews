export type ArticleCoverImage = {
  url: string;
  alt: string;
  caption?: string;
  credit?: string;
};

export type ArticleCoverValue = string | ArticleCoverImage | null | undefined;

export function getArticleCoverImageUrl(cover: ArticleCoverValue) {
  return typeof cover === "string" ? cover : cover?.url || "";
}

export function getArticleCoverImageAlt(cover: ArticleCoverValue, fallback = "") {
  return typeof cover === "object" && cover ? cover.alt || fallback : fallback;
}

export function getOptimizedArticleImageUrl(cover: ArticleCoverValue, width: number) {
  const imageUrl = getArticleCoverImageUrl(cover);
  if (!imageUrl) return "";

  try {
    const url = new URL(imageUrl);
    const uploadSegment = "/image/upload/";
    if (url.hostname !== "res.cloudinary.com" || !url.pathname.includes(uploadSegment)) return imageUrl;
    const uploadIndex = url.pathname.indexOf(uploadSegment) + uploadSegment.length;
    const firstPathSegment = url.pathname.slice(uploadIndex).split("/")[0] || "";
    if (/^(?:f_|q_|w_|c_)/.test(firstPathSegment)) return imageUrl;

    const targetWidth = Math.max(1, Math.min(2400, Math.round(width)));
    url.pathname = `${url.pathname.slice(0, uploadIndex)}f_auto,q_auto:good,w_${targetWidth},c_limit/${url.pathname.slice(uploadIndex)}`;
    return url.toString();
  } catch {
    return imageUrl;
  }
}

export function getArticleImageSrcSet(cover: ArticleCoverValue, widths: number[]) {
  return widths
    .flatMap((width) => {
      const url = getOptimizedArticleImageUrl(cover, width);
      return url ? [`${url} ${width}w`] : [];
    })
    .join(", ");
}
