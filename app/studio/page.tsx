import type { Metadata } from "next";
import { StudioLanding } from "@/components/studio/studio-landing";

export const metadata: Metadata = {
  title: "CribDesk — Built around the agent",
  description:
    "Be present with your clients. Let CribDesk help with the details, context, and follow-through.",
  robots: { index: false, follow: false },
};

export default function StudioPage() {
  return <StudioLanding />;
}
