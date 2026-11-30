# Tracer answer — C_wrong_guard

CAUSE: app.js:107
VERDICT: cause
USER_ACTIONS: 2

## Why didn't clicking button#apply-coupon "Apply coupon" do anything?

1. Click at (267, 513) hit button#apply-coupon "Apply coupon".
2. Listener on window (registered at app.js:null) ran.
3. Listener on button#apply-coupon "Apply coupon" (registered at app.js:104) ran.
4. The page did NOT change after this click (no DOM mutation with a net difference).
5. Handler returned early: `if (!percent || state.discount === 0)` at app.js:107 was TRUE (percent = 10, state.discount = 0), so the code after it never ran.
