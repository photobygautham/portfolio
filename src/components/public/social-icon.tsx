import { AtSign, ExternalLink, Globe, Link2 } from "lucide-react";
import type { SocialLinks } from "@/db/schema";

export function SocialIcon({
  network,
  className = "h-4 w-4",
}: {
  network: keyof SocialLinks;
  className?: string;
}) {
  switch (network) {
    case "instagram":
    case "threads":
      return <AtSign className={className} />;
    case "github":
      return <Link2 className={className} />;
    case "website":
      return <Globe className={className} />;
    case "x":
    case "flickr":
    default:
      return <ExternalLink className={className} />;
  }
}

