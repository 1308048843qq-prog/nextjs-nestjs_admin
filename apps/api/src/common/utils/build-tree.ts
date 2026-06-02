export interface TreeNode {
  id: number
  parentId: number | null
  [key: string]: any
}

export function buildTree<T extends TreeNode>(
  items: T[],
  parentId: number | null = null,
): (T & { children: (T & { children: any[] })[] })[] {
  return items
    .filter((item) => (item.parentId ?? null) === parentId)
    .map((item) => ({
      ...item,
      children: buildTree(items, item.id),
    }))
}
