import StudioArt from "./StudioArt";

export default function BannerPhoto({ name }) {
  return (
    <div className="pointer-events-none order-last mx-auto w-full max-w-sm px-6 pb-7 md:absolute md:inset-y-4 md:right-[max(2rem,calc((100%-76rem)/2))] md:flex md:w-[39%] md:max-w-md md:items-center md:p-0">
      <StudioArt name={name} priority className="md:max-h-full" />
    </div>
  );
}
