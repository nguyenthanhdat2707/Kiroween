# Tracer answer — A_overlay

CAUSE: style.css:39
VERDICT: cause
USER_ACTIONS: 2

## Why didn't clicking button#save-draft "Save draft" do anything?

1. Click at (67, 761) hit div#toasts.
2. div#toasts is on top of button#save-draft "Save draft" at that point (position: fixed, z-index: 50, pointer-events: auto, background: rgba(0, 0, 0, 0)).
3. div#toasts was inserted at app.js:49.
4. Styled by style.css:39 `#toasts { position: fixed; z-index: 50; bottom: 0px; left: 0px; right: 0px; height: 120px }`.
5. So the click event was dispatched to div#toasts, never to button#save-draft "Save draft" or its listeners. Fix: give div#toasts `pointer-events: none` (or move it).
