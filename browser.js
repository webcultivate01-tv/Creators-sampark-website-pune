// Shared browser helpers. All pages use the same local files, even when opened via file://.
"use strict";
const pages = {};
for (const name of [
  "data",
  "seed",
  "session",
  "booking",
  "project",
  "Site",
  "Home",
  "Forms",
  "Market",
  "Gallery",
  "Dashboard",
  "Tools",
  "ProjectPanel",
  "Analytics",
  "Info",
  "Checkout",
])
  pages[name] = {};
const route = () =>
  new URL(location.hash.slice(1) || "/", "https://local.invalid");
const navigate = (path) => {
  if (location.hash === "#" + path) location.reload();
  else location.hash = path;
};
const actor = (d) => d.role + ":" + (d.role === "business" ? d.bid : d.cid);
const store = {};
function useDB() {
  return store.value;
}

// Keep portfolio files and demo login data in IndexedDB.
function files(method, ...args) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("sampark-frontend", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("files");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction(
        "files",
        method === "get" ? "readonly" : "readwrite",
      );
      const req = transaction.objectStore("files")[method](...args);
      transaction.oncomplete = () => {
        db.close();
        resolve(req.result);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}
const get = (key) => files("get", key),
  set = (key, value) => files("put", value, key),
  clear = () => files("clear");

// Each mounted view owns its state, DOM references and cleanup functions.
let current,
  cursor,
  queued = false,
  instances = new Map(),
  afterPaint = [];
function schedule() {
  if (queued) return;
  queued = true;
  queueMicrotask(render);
}
function localState(initial) {
  const owner = current,
    pos = cursor++;
  if (!(pos in owner))
    owner[pos] = typeof initial === "function" ? initial() : initial;
  return [
    owner[pos],
    (value) => {
      const next = typeof value === "function" ? value(owner[pos]) : value;
      if (Object.is(next, owner[pos])) return;
      owner[pos] = next;
      schedule();
    },
  ];
}
function reference(value) {
  return localState(() => ({ current: value }))[0];
}
function effect(start, deps) {
  const slot = reference(null);
  if (!deps || !slot.deps || deps.some((v, i) => !Object.is(v, slot.deps[i]))) {
    slot.deps = deps;
    afterPaint.push(() => {
      slot.dispose?.();
      slot.dispose = start();
    });
  }
}
function el(tag, props, ...children) {
  return { tag, props: props || {}, children };
}
const fragment = Symbol(),
  Link = "a";
function expand(tree, path, active) {
  if (tree == null || typeof tree === "boolean") return [];
  if (Array.isArray(tree))
    return tree.flatMap((v, i) =>
      expand(v, path + "/" + (v?.props?.key ?? i), active),
    );
  if (typeof tree !== "object") return [{ text: String(tree) }];
  let { tag, props, children } = tree;
  if (tag === store) {
    store.value = props.value;
    return expand(children, path, active);
  }
  if (tag === fragment) return expand(children, path, active);
  if (typeof tag === "function") {
    const key = path + ":" + tag.name;
    current = instances.get(key) || [];
    cursor = 0;
    active.set(key, current);
    const content = tag({
      ...props,
      children: children.length === 1 ? children[0] : children,
    });
    return expand(content, key, active);
  }
  return [{ tag, props, children: expand(children, path + "." + tag, active) }];
}
function bind(node, key, value, old) {
  if (["key", "prefetch", "priority", "scroll"].includes(key)) return;
  if (key === "ref") {
    if (value) value.current = node;
    return;
  }
  if (key.startsWith("on")) {
    let event = key.toLowerCase();
    if (
      event === "onchange" &&
      (node.tagName === "TEXTAREA" ||
        (node.tagName === "INPUT" &&
          !["checkbox", "radio", "file"].includes(node.type)))
    )
      event = "oninput";
    node[event] = value || null;
    return;
  }
  if (key === "style") {
    for (const prop in old || {})
      if (!(prop in (value || {}))) node.style[prop] = "";
    for (const [prop, v] of Object.entries(value || {}))
      node.style[prop] =
        typeof v === "number" && ["height", "width", "minWidth"].includes(prop)
          ? v + "px"
          : v;
    return;
  }
  if (key === "className") key = "class";
  if (key === "htmlFor") key = "for";
  if (key === "href" && value?.startsWith("/")) value = "#" + value;
  if (
    key === "href" &&
    value &&
    !/^(#|https?:|mailto:|tel:|blob:)/i.test(value)
  )
    value = null;
  if (key === "srcSet" && value)
    value = value.replace(/(^|, )\//g, "$1assets/");
  if (["src", "poster"].includes(key) && value?.startsWith("/"))
    value = "assets" + value;
  if (key === "defaultValue" || key === "defaultChecked") {
    if (old !== undefined) return;
    key = key === "defaultValue" ? "value" : "checked";
  }
  if (
    key === "value" &&
    ["INPUT", "SELECT", "TEXTAREA"].includes(node.tagName)
  ) {
    if (node.value !== String(value ?? "")) node.value = value ?? "";
    return;
  }
  if (["checked", "muted", "selected"].includes(key)) {
    node[key] = !!value;
    return;
  }
  if (value == null || (value === false && !/^(aria-|data-)/.test(key)))
    node.removeAttribute(key);
  else
    node.setAttribute(
      key,
      value === true && !/^(aria-|data-)/.test(key) ? "" : String(value),
    );
}
// Patch the current DOM in place so typing, focus, media and dialog state survive updates.
function patch(root, list) {
  list.forEach(({ tag, text, props, children }, i) => {
    let node = root.childNodes[i];
    const id = tag
      ? tag +
        ":" +
        (props.key ?? "") +
        ":" +
        (props.name ?? "") +
        ":" +
        (props.type ?? "")
      : "text";
    if (node?.viewId !== id) {
      const replacement = tag
        ? document.createElement(tag)
        : document.createTextNode(text);
      replacement.viewId = id;
      if (node) node.replaceWith(replacement);
      else root.append(replacement);
      node = replacement;
    }
    if (!tag) {
      if (node.data !== text) node.data = text;
      return;
    }
    const old = node.lastProps || {};
    for (const key in old) if (!(key in props)) bind(node, key, null, old[key]);
    for (const key in props)
      if (
        !["value", "defaultValue"].includes(key) &&
        (old[key] !== props[key] || key === "ref")
      )
        bind(node, key, props[key], old[key]);
    patch(node, children);
    for (const key of ["value", "defaultValue"])
      if (key in props) bind(node, key, props[key], old[key]);
    node.lastProps = props;
  });
  while (root.childNodes.length > list.length) root.lastChild.remove();
}
function render() {
  queued = false;
  afterPaint = [];
  const active = new Map();
  const nodes = expand(el(pages.Site.default), "site", active);
  for (const [key, slots] of instances)
    if (!active.has(key))
      for (const item of slots)
        if (typeof item?.dispose === "function") item.dispose();
  instances = active;
  patch(document.getElementById("app"), nodes);
  for (const fn of afterPaint) fn();
}
window.addEventListener("hashchange", () => {
  for (const slots of instances.values())
    for (const item of slots)
      if (typeof item?.dispose === "function") item.dispose();
  instances.clear();
  document.getElementById("app").replaceChildren();
  render();
  window.scrollTo(0, 0);
});
document.addEventListener("DOMContentLoaded", render);
