import type { Metadata } from "next";
import { JoinedPage } from "@/components/joined-page";

export const metadata: Metadata = {
  title: "You're on the list — CribDesk",
  robots: { index: false, follow: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const { code } = await searchParams;
  return (
    <JoinedPage
      key={typeof code === "string" ? code.trim() : ""}
      code={typeof code === "string" ? code.trim() : ""}
    />
  );
}
