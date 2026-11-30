# Tracer answer — B_stopPropagation

CAUSE: app.js:93
VERDICT: cause
USER_ACTIONS: 2

## Why didn't clicking button.del "×" do anything?

1. Click at (953, 291) hit button.del "×".
2. Listener on li ran and called stopPropagation() at app.js:93.
3. Click listener on ul#task-list (registered at app.js:82) never ran: the event stopped bubbling before reaching it.
