import type { Metadata } from "next";
import Link from "next/link";
import { HistoryList } from "@/components/history-list";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "My sessions | plasma" };

export default function HistoryPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">My past sessions</h1>
        <Button asChild>
          <Link href="/setup">New interview</Link>
        </Button>
      </div>
      <HistoryList />
    </main>
  );
}
