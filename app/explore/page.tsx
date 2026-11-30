import type { Metadata } from "next";
import { StudioLanding } from "@/components/studio/studio-landing";

export const metadata: Metadata = {
  title: "CribDesk — Built around the agent",
  robots: { index: false, follow: false },
};

export default function ExplorePage() {
  return <StudioLanding />;
}
