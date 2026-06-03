import {
  type NavGroup,
  type NavItem,
  type NavCollapsible,
  type NavLink,
} from "@/components/layout/types";
import type { MenuTreeNode } from "@/stores/auth-store";
import type { TFunction } from "i18next";
import { getIcon } from "@/lib/icon-utils";

export function menuTreeToNavGroups(
  menus: MenuTreeNode[],
  t: TFunction
): NavGroup[] {
  const items = menus
    .filter((menu) => menu.visible === 1)
    .sort((a, b) => a.sort - b.sort)
    .map((menu) => menuItemToNavItem(menu, t));

  return [
    {
      id: "main",
      title: "",
      items,
    },
  ];
}

// A node is "navigable" only when it carries a real, non-placeholder path.
function hasRealPath(path: string | null | undefined): path is string {
  if (typeof path !== "string") return false;
  const trimmed = path.trim();
  return trimmed !== "" && trimmed !== "#";
}

function menuItemToNavItem(menu: MenuTreeNode, t: TFunction): NavItem {
  const icon = getIcon(menu.icon);
  const visibleChildren = (menu.children || [])
    .filter((c) => c.visible === 1)
    .sort((a, b) => a.sort - b.sort);

  // Recurse so directory nodes (type=1, no path) can wrap deeper collapsibles,
  // enabling 3+ level menus. Children with neither a real path nor navigable
  // descendants resolve to empty collapsibles and are dropped below.
  const subItems = visibleChildren
    .map((c) => menuItemToNavItem(c, t))
    .filter((item) => {
      if ("url" in item && item.url) return true;
      if ("items" in item && item.items && item.items.length > 0) return true;
      return false;
    }) as (NavLink | NavCollapsible)[];

  // A node with navigable descendants — or any node lacking a real path — is
  // rendered as a non-navigating collapsible group/expander (no `url`), never
  // an `href="#"` that looks clickable but does nothing.
  if (subItems.length > 0 || !hasRealPath(menu.path)) {
    return {
      title: t(menu.title) || menu.title,
      icon,
      items: subItems,
    } as NavCollapsible;
  }

  // Leaf node with a real path → regular navigable link.
  return {
    title: t(menu.title) || menu.title,
    url: menu.path,
    icon,
    external: menu.isFrame === 1,
  } as NavLink;
}
