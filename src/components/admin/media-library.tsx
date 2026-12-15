"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, Copy, Images } from "lucide-react";

type Asset = {
  id: string;
  url: string;
  publicId: string;
  resourceType?: "image" | "video";
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
  originalName?: string;
  createdAt: string;
};

export default function MediaLibrary() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/assets")
      .then(async (response) => {
        const result = await response.json() as { assets?: Asset[]; error?: string };
        if (!response.ok) throw new Error(result.error || "Unable to load media library.");
        if (active) setAssets(result.assets || []);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load media library.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function copyUrl(asset: Asset) {
    setError("");
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopied(asset.id);
      window.setTimeout(() => setCopied((current) => current === asset.id ? "" : current), 2000);
    } catch {
      setError("Unable to copy the media URL in this browser.");
    }
  }

  return (
    <div>
      <div className="mb-7 border-b border-[#dfe3e8] pb-6">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Cloudinary assets</p>
        <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Media library</h2>
        <p className="mt-2 text-sm text-[#687282]">Images and videos uploaded through the article editor are catalogued here.</p>
      </div>

      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {loading ? (
        <div role="status" aria-label="Loading media library" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="aspect-[4/3] animate-pulse bg-[#e8ebef]" />)}
        </div>
      ) : assets.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {assets.map((asset) => (
            <article key={asset.id} className="overflow-hidden border border-[#e1e5ea] bg-white">
              <div className="relative aspect-[4/3] bg-[#f1f3f6]">
                {asset.resourceType === "video" ? (
                  <video src={asset.url} controls preload="metadata" className="h-full w-full object-contain" aria-label={asset.originalName || "Newsroom video"} />
                ) : (
                  <Image src={asset.url} alt={asset.originalName || "Newsroom media"} fill unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover" />
                )}
              </div>
              <div className="p-3">
                <p className="truncate text-xs font-semibold text-[#344054]" title={asset.originalName || asset.publicId}>
                  {asset.originalName || asset.publicId}
                </p>
                <p className="mt-1 text-[10px] text-[#8993a0]">
                  {[asset.resourceType === "video" ? "Video" : asset.width && asset.height ? `${asset.width}×${asset.height}` : "", asset.format?.toUpperCase(), asset.bytes ? `${Math.round(asset.bytes / 1024)} KB` : ""].filter(Boolean).join(" · ") || "Image"}
                </p>
                <button type="button" onClick={() => void copyUrl(asset)} className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-bold text-[#244b80] hover:underline">
                  {copied === asset.id ? <Check size={13} /> : <Copy size={13} />}
                  {copied === asset.id ? "Copied" : "Copy media URL"}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="border border-dashed border-[#d9dfe6] bg-white px-6 py-14 text-center">
          <Images className="mx-auto text-[#8b96a4]" size={28} />
          <h3 className="mt-3 font-serif text-xl font-bold text-[#111820]">No media uploaded yet</h3>
          <p className="mt-2 text-sm text-[#687282]">Uploaded story images and videos will appear here.</p>
        </div>
      )}
    </div>
  );
}
