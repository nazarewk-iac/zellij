const src = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
function cut(name) {
  const i = src.indexOf("function " + name);
  let d = 0, j = src.indexOf("{", i);
  for (let k = j; k < src.length; k++) {
    if (src[k] === "{") d++;
    else if (src[k] === "}") { d--; if (!d) return src.slice(i, k + 1); }
  }
}
let code =
  src.match(/const LEGACY_LETTER_KEYS = \{[^}]*\};/)[0] +
  src.match(/const LEGACY_TILDE_KEYS = \{[^}]*\};/)[0] +
  src.match(/const LEGACY_F_SS3 = \{[^}]*\};/)[0] +
  src.match(/const LEGACY_F_TILDE = \{[^}]*\};/)[0] +
  cut("legacyModifierParam") + cut("serializeModifiedKey") + cut("ctrlByte") + cut("mergeChar");
eval(code);
const K = (k, mods = {}) => Object.assign({ key: k, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }, mods);
const eq = (a, b, l) => console.log(a === b ? "OK  " : "FAIL", l, JSON.stringify(a));
eq(serializeModifiedKey(K("F2"), {}), "\x1bOQ", "F2 plain (SS3)");
eq(serializeModifiedKey(K("F5"), {}), "\x1b[15~", "F5 plain");
eq(serializeModifiedKey(K("F5", { ctrlKey: true }), {}), "\x1b[15;5~", "ctrl+F5");
eq(serializeModifiedKey(K("F2", { ctrlKey: true }), {}), "\x1b[12;5~", "ctrl+F2");
eq(serializeModifiedKey(K("ArrowDown", { altKey: true }), {}), "\x1b[1;3B", "alt+down");
eq(serializeModifiedKey(K("ArrowUp"), { ctrl: true }), "\x1b[1;5A", "armed-ctrl+up");
eq(serializeModifiedKey(K("u", { ctrlKey: true }), {}), "\x15", "ctrl+u");
eq(serializeModifiedKey(K("e", { altKey: true }), {}), "\x1be", "alt+e");
eq(serializeModifiedKey(K("Enter", { altKey: true }), {}), "\x1b\r", "alt+enter");
eq(serializeModifiedKey(K("PageUp", { ctrlKey: true }), {}), "\x1b[5;5~", "ctrl+pgup");
eq(serializeModifiedKey(K("a"), {}), null, "plain letter falls through");
eq(serializeModifiedKey(K("ArrowLeft"), {}), "\x1b[D", "plain arrow legacy");
