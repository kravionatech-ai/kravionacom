"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ExternalLink, Printer, ShieldAlert, X } from "lucide-react";
import QRCode from "qrcode";
import { Button } from "@/components/admin/ui";

const OFFICIAL_SITE =
  process.env.NEXT_PUBLIC_OFFICIAL_SITE_URL || "https://kraviona.com";

function initials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "KR"
  );
}

export default function CompanyIdCard({
  open,
  onClose,
  user,
  teamMember = null,
}) {
  const [qrCode, setQrCode] = useState("");
  const account = teamMember?.userID || user || {};
  const member = teamMember || user?.teamMember || null;
  const verified = Boolean(account.isVerified);
  const active =
    account.isActive !== false && (member?.status || "active") === "active";
  const valid = Boolean(member && verified && active);
  const identity = member?.name || account.name || "Kraviona member";
  const role = account.role || "team member";
  const photo = member?.avatar || account.avatar;
  const employeeId = useMemo(
    () =>
      `KRV-${String(member?._id || account?._id || "PENDING")
        .slice(-6)
        .toUpperCase()}`,
    [account?._id, member?._id]
  );

  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(OFFICIAL_SITE, {
      width: 176,
      margin: 1,
      color: { dark: "#0F5E63", light: "#FFFFFF" },
    })
      .then(setQrCode)
      .catch(() => setQrCode(""));
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Kraviona company ID card"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#E4E7E5] px-5 py-3.5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
              Kraviona Tech Solutions
            </p>
            <h2 className="mt-0.5 text-[15px] font-semibold text-[#17211F]">
              Printable Company ID
            </h2>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close ID card"
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="bg-[#F7F8F7] p-5 sm:p-6">
          <article
            id="kraviona-id-card-print"
            className="overflow-hidden rounded-[8px] border border-[#0B4A4E] bg-[#0F5E63] p-5 text-[#FFFFFF]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#FFFFFF] p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/admin-assets/brand-logo.png"
                    alt="Kraviona logo"
                    className="h-full w-full object-contain"
                  />
                </span>
                <div>
                  <p className="text-[13px] font-semibold tracking-wide">
                    KRAVIONA
                  </p>
                  <p className="text-[10px] tracking-wider text-[#EBF4F4]">
                    TECH SOLUTIONS · TEAM ID
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                  valid
                    ? "border-[#BBF7D0]/40 bg-[#156E3F]/40 text-[#ECFDF3]"
                    : "border-[#FDE68A]/40 bg-[#9A5209]/40 text-[#FFFBEB]"
                }`}
              >
                {valid ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <ShieldAlert className="h-3 w-3" />
                )}
                {valid ? "Verified" : "Review needed"}
              </span>
            </div>

            <div className="mt-5 flex items-center gap-4">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo}
                  alt={`${identity} avatar`}
                  className="h-18 w-18 rounded-[6px] border border-[#FFFFFF]/30 object-cover"
                />
              ) : (
                <span className="flex h-18 w-18 items-center justify-center rounded-[6px] border border-[#FFFFFF]/25 bg-[#0B4A4E] text-[18px] font-semibold text-[#FFFFFF]">
                  {initials(identity)}
                </span>
              )}
              <div className="min-w-0">
                <h3 className="truncate text-[18px] font-semibold">{identity}</h3>
                <p className="mt-0.5 text-[13px] capitalize text-[#EBF4F4]">
                  {member?.designation ||
                    account.profile?.jobTitle ||
                    role.replace("_", " ")}
                </p>
                <p className="mt-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#EBF4F4]">
                  {employeeId}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-[1fr_auto] gap-4 border-t border-[#FFFFFF]/20 pt-4">
              <div className="space-y-1.5 text-[12px]">
                <p>
                  <span className="text-[#EBF4F4]/80">Department:</span>{" "}
                  <strong>
                    {member?.department ||
                      account.profile?.department ||
                      "Kraviona Team"}
                  </strong>
                </p>
                <p>
                  <span className="text-[#EBF4F4]/80">Account:</span>{" "}
                  <strong>{verified ? "Verified" : "Unverified"}</strong>
                </p>
                <p>
                  <span className="text-[#EBF4F4]/80">Team status:</span>{" "}
                  <strong>
                    {member ? "Kraviona team member" : "Not linked to team"}
                  </strong>
                </p>
                <p>
                  <span className="text-[#EBF4F4]/80">Role:</span>{" "}
                  <strong className="capitalize">
                    {role.replace("_", " ")}
                  </strong>
                </p>
              </div>
              <div className="rounded-[6px] bg-[#FFFFFF] p-1">
                {qrCode ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrCode}
                    alt="QR code to Kraviona official website"
                    className="h-18 w-18"
                  />
                ) : null}
              </div>
            </div>

            <p className="mt-3 flex items-center gap-1 text-[10px] text-[#EBF4F4]/80">
              <ExternalLink className="h-3 w-3" />
              Scan QR to visit Kraviona official website.
            </p>
          </article>

          {!valid ? (
            <p className="mt-4 flex items-start gap-2 rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[12px] leading-5 text-[#9A5209]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              A valid company ID requires an active, verified user account linked to an active Kraviona Team profile.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}