// A tiny event emitter: on(name, fn) returns an off function.

export function createEmitter() {
  const subs = new Map();
  return {
    on(name, fn) {
      if (!subs.has(name)) subs.set(name, new Set());
      subs.get(name).add(fn);
      return () => subs.get(name)?.delete(fn);
    },
    emit(name, payload) {
      subs.get(name)?.forEach((fn) => fn(payload));
    },
  };
}
