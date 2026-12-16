/**
 * Keyboard handling functions
 */

const LEGACY_LETTER_KEYS = { ArrowUp: "A", ArrowDown: "B", ArrowRight: "C", ArrowLeft: "D", Home: "H", End: "F" };
const LEGACY_TILDE_KEYS = { Insert: "2", Delete: "3", PageUp: "5", PageDown: "6" };
const LEGACY_F_SS3 = { F1: "P", F2: "Q", F3: "R", F4: "S" };
const LEGACY_F_TILDE = { F1: "11", F2: "12", F3: "13", F4: "14", F5: "15", F6: "17", F7: "18", F8: "19", F9: "20", F10: "21", F11: "23", F12: "24" };

export function ctrlByte(ch) {
    const c = ch.charCodeAt(0);
    if (ch === "@" || ch === " ") return "\x00";
    if (ch >= "a" && ch <= "z") return String.fromCharCode(c - 0x60);
    if (ch >= "A" && ch <= "Z") return String.fromCharCode(c - 0x40);
    if (ch === "[") return "\x1b";
    if (ch === "\\") return "\x1c";
    if (ch === "]") return "\x1d";
    if (ch === "^") return "\x1e";
    if (ch === "_" || ch === "?") return "\x1f";
    return ch;
}

export function mergeChar(ch, armed) {
    let body = ch;
    if (armed.ctrl) {
        body = ctrlByte(ch);
    }
    if (armed.alt) {
        body = "\x1b" + body;
    }
    return body;
}

export function legacyModifierParam(ev, armed) {
    let m = 1;
    if (ev && ev.shiftKey) m += 1;
    if ((ev && ev.altKey) || (armed && armed.alt)) m += 2;
    if ((ev && ev.ctrlKey) || (armed && armed.ctrl)) m += 4;
    if (ev && ev.metaKey) m += 8;
    return m;
}

export function serializeModifiedKey(ev, armed) {
    const m = legacyModifierParam(ev, armed);
    if (ev.key in LEGACY_LETTER_KEYS) {
        return m === 1 ? `\x1b[${LEGACY_LETTER_KEYS[ev.key]}` : `\x1b[1;${m}${LEGACY_LETTER_KEYS[ev.key]}`;
    }
    if (ev.key in LEGACY_TILDE_KEYS) {
        return m === 1 ? `\x1b[${LEGACY_TILDE_KEYS[ev.key]}~` : `\x1b[${LEGACY_TILDE_KEYS[ev.key]};${m}~`;
    }
    if (ev.key in LEGACY_F_TILDE) {
        if (m === 1 && ev.key in LEGACY_F_SS3) return `\x1bO${LEGACY_F_SS3[ev.key]}`;
        return `\x1b[${LEGACY_F_TILDE[ev.key]}${m === 1 ? "" : `;${m}`}~`;
    }
    if (m === 1) {
        if (ev.key === "Enter") return "\r";
        if (ev.key === "Tab") return "\t";
        if (ev.key === "Escape") return "\x1b";
        return null;
    }
    if (ev.key === "Enter") return "\x1b\r";
    if (ev.key === "Tab") return "\x1b\t";
    if (ev.key === "Escape") return "\x1b\x1b";
    if (typeof ev.key === "string" && ev.key.length === 1) {
        const ctrl = ev.ctrlKey || (armed && armed.ctrl);
        const alt = ev.altKey || (armed && armed.alt) || ev.metaKey;
        return mergeChar(ctrl ? ctrlByte(ev.key) : ev.key, { alt: alt, ctrl: false });
    }
    return null;
}

/**
 * Encode a keyboard event into kitty protocol ANSI escape sequence
 * @param {KeyboardEvent} ev - The keyboard event to encode
 * @param {function} send_ansi_key - Function to send the ANSI key sequence
 */
export function encode_kitty_key(ev, send_ansi_key) {
    if (typeof ev.key === "string" && ev.key.length > 1) {
        const legacy = serializeModifiedKey(ev, { ctrl: false, alt: false });
        if (legacy !== null) {
            send_ansi_key(legacy);
            return;
        }
    }
    let shift_value = 1;
    let alt_value = 2;
    let ctrl_value = 4;
    let super_value = 8;
    let modifier_string = 1;
    if (ev.shiftKey) {
        modifier_string += shift_value;
    }
    if (ev.altKey) {
        modifier_string += alt_value;
    }
    if (ev.ctrlKey) {
        modifier_string += ctrl_value;
    }
    if (ev.metaKey) {
        modifier_string += super_value;
    }
    let key_code = ev.key.charCodeAt(0);
    send_ansi_key(`\x1b[${key_code};${modifier_string}u`);
}
