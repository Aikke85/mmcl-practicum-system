"use client";

import { PageError } from "@/components/ui/PageStates";

export default function PortalError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <PageError {...props} />;
}
