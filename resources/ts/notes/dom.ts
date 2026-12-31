export type Child = Node | string | false | null

/** A node with its attributes and children. Only attributes: a style attribute would not pass a strict Content-Security-Policy. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value)
  node.append(...children.filter((child): child is Node | string => child !== false && child !== null && child !== ''))
  return node
}
