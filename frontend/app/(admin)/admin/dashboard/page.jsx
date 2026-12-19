"use client";

import dynamic from "next/dynamic";

export default dynamic(() => import("@/components/admin/Dashboard"), { ssr: false });
