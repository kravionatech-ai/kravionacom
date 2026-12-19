import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F7F8F7] px-4">
      <div className="w-full max-w-sm rounded-[8px] border border-[#E4E7E5] bg-white p-8 text-center">
        <p className="tabular-nums text-[40px] font-semibold leading-none text-[#0F5E63]">
          404
        </p>
        <h1 className="mt-3 text-[16px] font-semibold text-[#17211F]">
          Page not found
        </h1>
        <p className="mt-1.5 text-[13px] text-[#5C6865]">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/admin/dashboard"
          className="mt-5 inline-flex h-9 items-center justify-center rounded-[6px] bg-[#0F5E63] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0B4A4E]"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}