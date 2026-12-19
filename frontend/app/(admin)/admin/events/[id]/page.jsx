"use client";

import { useParams } from "next/navigation";
import Frame from "@/components/admin/Frame/Frame";
import EventEditorForm from "@/components/admin/Events/EventEditorForm";

export default function EditEventPage() {
  const params = useParams();
  return (
    <Frame>
      <EventEditorForm mode="edit" eventId={params?.id} />
    </Frame>
  );
}