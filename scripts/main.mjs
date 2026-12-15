import { patchGetDocuments } from "./logic.mjs";

const ID = "gm-toolkit-fast-load";

function setting(key, fallback) {
  try { return game.settings.get(ID, key); } catch { return fallback; }
}

Hooks.once("init", () => {
  game.settings.register(ID, "enabled", {
    name: "GMTFL.enabled.name",
    hint: "GMTFL.enabled.hint",
    scope: "world", config: true, type: Boolean, default: true
  });
  game.settings.register(ID, "debug", {
    name: "GMTFL.debug.name",
    hint: "GMTFL.debug.hint",
    scope: "world", config: true, type: Boolean, default: false
  });

  const proto = foundry.documents?.collections?.CompendiumCollection?.prototype ?? globalThis.CompendiumCollection?.prototype;
  if (!proto?.getDocuments) return console.warn(`${ID} | CompendiumCollection.getDocuments not found, nothing patched`);
  patchGetDocuments(proto, {
    isEnabled: () => setting("enabled", true),
    onFast: (pack, count) => { if (setting("debug", false)) console.info(`${ID} | ${pack.collection}: ${count} entries read from the index instead of documents`); }
  });
});
