// Translators and browser extensions swap pieces of text on the page. React then tries to move a piece that is no longer
// where it left it, and without this the whole page would disappear. The change is skipped instead.
if (typeof Node === 'function' && Node.prototype) {
  const { removeChild, insertBefore } = Node.prototype
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode === this) return removeChild.call(this, child) as T
    child.parentNode?.removeChild(child)
    return child
  }
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, before: Node | null): T {
    return insertBefore.call(this, node, before && before.parentNode !== this ? null : before) as T
  }
}
export {}
