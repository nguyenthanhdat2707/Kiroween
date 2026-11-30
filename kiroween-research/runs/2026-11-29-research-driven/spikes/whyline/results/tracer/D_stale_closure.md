# Tracer answer — D_stale_closure

CAUSE: app.js:101
VERDICT: cause
USER_ACTIONS: 2

## Why didn't clicking button#qty-plus "+" do anything?

1. Click at (128, 490) hit button#qty-plus "+".
2. Listener on window (registered at app.js:null) ran.
3. Listener on button#qty-plus "+" (registered at app.js:100) ran.
4. The page did NOT change after this click (no DOM mutation with a net difference).
5. State write [qty] set 2, which equals the current value — so the re-render produced identical DOM.
6. The value was computed at app.js:101.
7. That handler reads `qty`, captured from the enclosing function at app.js:99 (`const qty = state.qty;`) when the handler was registered — a stale closure: it keeps the old value.
