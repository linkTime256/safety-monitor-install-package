export function mergeById<T extends { id: string }>(
  existing: T[],
  incoming: T[],
  shouldReplace: (prev: T, next: T) => boolean
) {
  const map = new Map<string, T>();
  for (const x of existing) map.set(x.id, x);
  for (const n of incoming) {
    const prev = map.get(n.id);
    if (!prev) {
      map.set(n.id, n);
      continue;
    }
    if (shouldReplace(prev, n)) map.set(n.id, n);
  }
  return Array.from(map.values());
}

