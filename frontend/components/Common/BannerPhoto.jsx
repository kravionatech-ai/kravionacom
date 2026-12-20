import Image from "next/image";

export default function BannerPhoto({ src }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative order-last h-[clamp(9rem,40vw,14rem)] w-full md:absolute md:inset-y-0 md:right-0 md:h-full md:w-[62%]"
    >
      <Image
        src={src}
        alt=""
        fill
        priority
        sizes="(min-width: 768px) 62vw, 100vw"
        className="object-cover object-[85%_43%] [mask-image:linear-gradient(to_bottom,transparent,black_25%)] md:[mask-image:linear-gradient(to_right,transparent,transparent_14%,black_55%)]"
      />
    </div>
  );
}
