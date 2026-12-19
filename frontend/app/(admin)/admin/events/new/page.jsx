"use client";

import Frame from "@/components/admin/Frame/Frame";
import EventEditorForm from "@/components/admin/Events/EventEditorForm";

export default function NewEventPage() {
  return (
    <Frame>
      <EventEditorForm mode="create" />
    </Frame>
  );
}