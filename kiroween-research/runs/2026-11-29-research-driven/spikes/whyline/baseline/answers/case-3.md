CAUSE: style.css:45
EXPLANATION: The fixed `#toasts` container sits above the Notes panel and intercepts clicks on “Save draft” even when it is empty. Add `pointer-events: none` to the `#toasts` rule so clicks reach the button and its handler updates the status. The browser host was unavailable, so this diagnosis is based on the source.

SECONDS: 21.6
