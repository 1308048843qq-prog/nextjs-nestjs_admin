"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function NotFoundError() {
  const router = useRouter();
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-muted-foreground">Page Not Found</p>
      <Button onClick={() => router.push("/")}>Go Home</Button>
    </div>
  );
}
