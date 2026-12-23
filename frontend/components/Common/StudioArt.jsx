import Image from "next/image";

// Decorative illustrations are already sized and WebP-encoded. Serve the
// original bytes to avoid a second lossy encode on the production server.
export default function StudioArt({ name, className = "", priority = false }) {
  return (
    <Image
      src={`/images/studio/${name}.webp`}
      alt=""
      width={512}
      height={340}
      unoptimized
      priority={priority}
      className={`mx-auto aspect-[3/2] h-auto w-full max-w-[28rem] rounded-3xl object-cover bg-[#EAF3F5] shadow-brand-sm ${className}`}
    />
  );
}
