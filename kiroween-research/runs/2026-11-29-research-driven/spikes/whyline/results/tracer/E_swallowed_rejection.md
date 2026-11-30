# Tracer answer — E_swallowed_rejection

CAUSE: app.js:126
VERDICT: cause
USER_ACTIONS: 2

## Why didn't clicking button#export "Export" do anything?

1. Click at (56, 364) hit button#export "Export".
2. Listener on window (registered at app.js:null) ran.
3. Listener on button#export "Export" (registered at app.js:121) ran.
4. An error happened: TypeError: Cannot read properties of undefined (reading 'join') (thrown at app.js:116).
5. The promise rejection was handled by the .catch/.then handler registered at app.js:126, which returned normally: the error was swallowed, nothing was shown.
