// Small in-memory sliding-window limiter, used to stop one chat from burning third-party API quota.

function createRateLimiter({ max, windowMs, maxKeys = 50000 }) {
  const hits = new Map();

  function prune(now) {
    for (const [key, list] of hits) {
      if (list.length === 0 || now - list[list.length - 1] >= windowMs) hits.delete(key);
    }
  }

  function allow(key, now = Date.now()) {
    if (hits.size >= maxKeys) prune(now);
    if (hits.size >= maxKeys && !hits.has(key)) return false;
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length >= max) {
      hits.set(key, list);
      return false;
    }
    list.push(now);
    hits.set(key, list);
    return true;
  }

  const timer = setInterval(() => prune(Date.now()), windowMs);
  timer.unref();

  return { allow, size: () => hits.size };
}

export { createRateLimiter };
