// Pure logic, no Foundry globals.

/** True when the call stack shows that getDocuments() was called by GM Toolkit's compileItems(). */
export function isToolkitCompileCall(stack) {
  const s = String(stack ?? "");
  return /compileItems/.test(s) && /wfrp4e-gm-toolkit/.test(s);
}

/**
 * Decide whether a getDocuments() call can be answered from the compendium index.
 * Only the exact call GM Toolkit makes at startup qualifies: an Item pack, no query.
 * getStack is lazy so the (slowish) stack is only built for Item packs without a query.
 */
export function shouldUseIndex({ enabled, packType, query, getStack }) {
  if (!enabled) return false;
  if (packType !== "Item") return false;
  if (query && Object.keys(query).length) return false;
  return isToolkitCompileCall(getStack());
}

/** Patches proto.getDocuments. Returns a function that restores the original. */
export function patchGetDocuments(proto, { isEnabled = () => true, getStack = () => new Error().stack, onFast = () => {} } = {}) {
  const original = proto.getDocuments;
  proto.getDocuments = async function (query = {}, ...rest) {
    if (shouldUseIndex({ enabled: isEnabled(), packType: this.metadata?.type, query, getStack })) {
      const index = await this.getIndex({ fields: ["type"] });
      const entries = Array.from(typeof index.values === "function" ? index.values() : index);
      onFast(this, entries.length);
      return entries;
    }
    return original.call(this, query, ...rest);
  };
  return () => { proto.getDocuments = original; };
}
