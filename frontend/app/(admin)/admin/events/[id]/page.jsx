"use client";

import { useParams } from "next/navigation";
import EventEditorForm from "@/components/admin/Events/EventEditorForm";

export default function EditEventPage() {
  const params = useParams();
  return (
    <>
      <EventEditorForm mode="edit" eventId={params?.id} />
    </>
  );
}