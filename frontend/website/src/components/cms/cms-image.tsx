import Image from "next/image";
import { config } from "@/lib/config";
import { cn } from "@/lib/utils";

interface CmsImageProps {
  readonly file: string;
  readonly alt: string;
  readonly sizes: string;
  readonly className?: string;
  /** Set for the first large picture on a page. */
  readonly eager?: boolean;
}

/** An uploaded CMS image filling its (relative) parent. */
export function CmsImage({
  file,
  alt,
  sizes,
  className,
  eager,
}: CmsImageProps) {
  return (
    <Image
      src={`${config.apiUrl}/uploads/${encodeURIComponent(file)}`}
      alt={alt}
      fill
      sizes={sizes}
      className={cn("object-cover", className)}
      {...(eager && { loading: "eager", fetchPriority: "high" })}
    />
  );
}
