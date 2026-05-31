"use client";

import React from "react";
import { Skeleton } from "./skeleton";
import { Loader2 } from "lucide-react";

export function LoadingScreen({ text }: { text?: string }) {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Mock Sidebar Skeleton */}
      <div className="hidden w-64 flex-col border-r bg-card p-6 md:flex gap-6">
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
      
      {/* Mock Main Layout Skeleton */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mock Header Skeleton */}
        <header className="flex h-16 items-center justify-between border-b px-6 bg-card">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-8 rounded-md md:hidden" />
            <Skeleton className="h-6 w-32" />
          </div>
          <div className="flex items-center gap-4">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-16 rounded-md" />
          </div>
        </header>
        
        {/* Mock Content Dashboard Area */}
        <main className="relative flex-1 overflow-auto p-6 space-y-6">
          {/* Centralized Spinner overlay for intuitive text description */}
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/30 backdrop-blur-[2px]">
            <div className="flex flex-col items-center gap-3 rounded-xl border bg-card/80 p-5 shadow-lg backdrop-blur-md">
              <Loader2 className="size-6 text-primary animate-spin" />
              {text && (
                <span className="text-[10px] text-muted-foreground font-semibold tracking-widest uppercase animate-pulse">
                  {text}
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-8 w-48 rounded-md" />
            <Skeleton className="h-[250px] w-full rounded-xl" />
            <Skeleton className="h-[120px] w-full rounded-xl" />
          </div>
        </main>
      </div>
    </div>
  );
}
