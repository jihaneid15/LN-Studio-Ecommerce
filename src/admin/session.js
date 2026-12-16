// Auth uses storageKey for both its BroadcastChannel and its persisted keys.
// Give each document its own channel, but keep the tab's storage names stable
// across reloads. Never act on another tab's session or sign-out events.
export function adminSessionOptions(project, storage, channelId) {
  const prefix = 'ln-admin-' + project;
  const storageKey = prefix + ':' + channelId;
  const localKey = key => key.startsWith(storageKey)
    ? prefix + key.slice(storageKey.length)
    : key;
  return {
    storageKey,
    storage: {
      getItem: key => storage.getItem(localKey(key)),
      setItem: (key, value) => storage.setItem(localKey(key), value),
      removeItem: key => storage.removeItem(localKey(key)),
    },
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  };
}
