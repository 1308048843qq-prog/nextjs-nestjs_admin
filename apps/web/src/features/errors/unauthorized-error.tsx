"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function UnauthorizedError() {
  const router = useRouter();
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold">401</h1>
      <p className="text-muted-foreground">Unauthorized</p>
      <Button onClick={() => router.push("/sign-in")}>Sign In</Button>
    </div>
  );
}
