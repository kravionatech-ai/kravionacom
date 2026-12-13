"use client";

import Frame from "@/components/Frame/Frame";
import EventEditorForm from "@/components/Events/EventEditorForm";

export default function NewEventPage() {
  return (
    <Frame>
      <EventEditorForm mode="create" />
    </Frame>
  );
}