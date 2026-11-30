import type { Metadata } from "next";
import { StudioLanding } from "@/components/studio/studio-landing";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return <StudioLanding />;
}
