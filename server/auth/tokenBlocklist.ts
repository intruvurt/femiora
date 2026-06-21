// In-memory token blocklist for logout revocation.
// Entries are stored with their expiry so the Set doesn't grow unboundedly.
// On server restart the blocklist is cleared — acceptable because restarting
// also invalidates in-flight sessions via the new process memory.

interface BlocklistEntry {
  expiresAt: number; // unix ms
}

const blocklist = new Map<string, BlocklistEntry>();

// Prune expired entries every 30 minutes
setInterval(() => {
  const now = Date.now();
  for (const [token, entry] of blocklist) {
    if (entry.expiresAt <= now) blocklist.delete(token);
  }
}, 30 * 60 * 1000);

export function blockToken(token: string, expiresAt: number): void {
  blocklist.set(token, { expiresAt });
}

export function isTokenBlocked(token: string): boolean {
  const entry = blocklist.get(token);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    blocklist.delete(token);
    return false;
  }
  return true;
}
