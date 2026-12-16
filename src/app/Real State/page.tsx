import { permanentRedirect } from "next/navigation";

export const instant = false;

export default function LegacyRealStatePage() {
  permanentRedirect("/real-estate");
}
