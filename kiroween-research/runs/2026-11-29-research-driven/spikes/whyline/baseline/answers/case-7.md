CAUSE: app.js:101  
EXPLANATION: The click handler uses `qty`, which was captured as `1` during setup, so every click sets the quantity to `2`. Change the handler to use `state.qty + 1` so each click increments the current quantity. The browser was unavailable, but running the handler directly reproduced `1 → 2 → 2` and verified `1 → 2 → 3` with the change.

SECONDS: 45.0
