import { permanentRedirect } from "next/navigation";

export const instant = false;

export default function LegacyAssetsPage() {
  permanentRedirect("/Assets");
}
