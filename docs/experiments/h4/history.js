// H4 v4 shape history: two stacks, one entry per COMPLETED shape. Pure module: no DOM, no clock, no network, no dependencies.
// Ideas reused (re-implemented, no code copied):
//  · Excalidraw packages/excalidraw/history.ts (https://github.com/excalidraw/excalidraw, MIT licence): undo stack + redo stack; recording a new change clears the redo stack;
//    ephemeral work (dragging) is never recorded, only the finished operation. Here the live `shapes` array IS the undo stack (H4 only adds shapes).
//  · tldraw HistoryManager marks and bailToMark (https://github.com/tldraw/tldraw; licence not checked, idea only): "back to a mark" removes everything after one point in one step.
//    Here a mark is a shape index, and the removed tail is pushed on the redo stack as ONE batch, so one Redo restores exactly that batch.
// Nothing here records a preview, a menu, a colour change or a pointer move: the caller commits a shape only when its second point is placed.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createHistory() {
  const shapes = [], redoStack = [];         // redoStack: array of batches, each batch = the removed shapes in original order
  let nextId = 1, revision = 0;
  const api = {
    shapes,
    get revision() { return revision; },
    get redoCount() { return redoStack.length; },
    get redoSize() { return redoStack.length ? redoStack[redoStack.length - 1].length : 0; },
    // a finished shape: gets an id, clears Redo (a new branch of history)
    commit(shape) { shape.id = nextId++; shapes.push(shape); redoStack.length = 0; revision++; return shape; },
    // remove the last n shapes as one batch; returns the batch (original order) or null
    undo(n = 1) { n = clamp(Math.floor(n), 0, shapes.length); if (!n) return null; const batch = shapes.splice(shapes.length - n, n); redoStack.push(batch); revision++; return batch; },
    // restore the last removed batch (single shape or many) at the end, same order and ids
    redo() { const batch = redoStack.pop(); if (!batch) return null; for (const s of batch) shapes.push(s); revision++; return batch; },
    // the n newest shapes without removing them (what Undo n would take away)
    tail(n) { return shapes.slice(shapes.length - clamp(Math.floor(n), 0, shapes.length)); },
    // "back to mark": how many shapes lie after the shape at index k (k = -1 means everything)
    countAfter(k) { return clamp(shapes.length - 1 - k, 0, shapes.length); },
    clear() { shapes.length = 0; redoStack.length = 0; revision++; },
  };
  return api;
}
