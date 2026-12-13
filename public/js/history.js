export function createHistory(start, limit = 100) {
  let past = [];
  let future = [];
  let present = structuredClone(start);

  return {
    save(next) {
      past.push(present);
      if (past.length > limit) past.shift();
      present = structuredClone(next);
      future = [];
    },
    undo() {
      if (!past.length) return null;
      future.push(present);
      present = past.pop();
      return structuredClone(present);
    },
    redo() {
      if (!future.length) return null;
      past.push(present);
      present = future.pop();
      return structuredClone(present);
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
  };
}