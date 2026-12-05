// localStorage that never throws: it can be missing (Node tests), blocked
// (private browsing) or full. Any failure falls back to defaults.
export function browserStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function readJSON(storage, key) {
  try {
    const raw = storage?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null; // corrupt or unreadable: treat as nothing saved
  }
}

export function writeJSON(storage, key, value) {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    // quota or privacy mode: the setting still applies for this session
  }
}
