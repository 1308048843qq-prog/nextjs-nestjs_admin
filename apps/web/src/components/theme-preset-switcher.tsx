"use client";

import { useEffect, useState } from "react";
import { Check, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const presets = [
  { name: "Default", value: "default", color: "bg-gray-900" },
  { name: "Rose Garden", value: "rose-garden", color: "bg-rose-500" },
  { name: "Ocean Breeze", value: "ocean-breeze", color: "bg-cyan-500" },
  { name: "Forest", value: "forest", color: "bg-green-600" },
  { name: "Sunset", value: "sunset", color: "bg-amber-500" },
  { name: "Purple Dream", value: "purple-dream", color: "bg-purple-600" },
];

export function ThemePresetSwitcher() {
  const [preset, setPreset] = useState("default");

  useEffect(() => {
    const saved = localStorage.getItem("theme-preset") || "default";
    setPreset(saved);
    document.body.setAttribute("data-theme-preset", saved);
  }, []);

  const handlePresetChange = (value: string) => {
    setPreset(value);
    localStorage.setItem("theme-preset", value);
    document.body.setAttribute("data-theme-preset", value);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" />}
      >
        <Palette className="h-5 w-5" />
        <span className="sr-only">Change color scheme</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {presets.map((item) => (
          <DropdownMenuItem
            key={item.value}
            onClick={() => handlePresetChange(item.value)}
          >
            <div className={`h-4 w-4 rounded-full ${item.color} mr-2`} />
            <span>{item.name}</span>
            {preset === item.value && <Check className="ml-auto h-4 w-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
