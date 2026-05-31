import * as LucideIcons from "lucide-react";

/**
 * Dynamically resolve a Lucide icon component by name.
 * Used by both sidebar menu rendering and page header rendering.
 */
export function getIcon(
  iconName: string | null | undefined
): React.ElementType | undefined {
  if (!iconName) return undefined;

  const normalized = iconName.trim();
  let IconComponent = (LucideIcons as any)[normalized];

  if (!IconComponent) {
    const capitalized =
      normalized.charAt(0).toUpperCase() + normalized.slice(1);
    IconComponent = (LucideIcons as any)[capitalized];
  }

  return IconComponent || LucideIcons.Menu;
}
