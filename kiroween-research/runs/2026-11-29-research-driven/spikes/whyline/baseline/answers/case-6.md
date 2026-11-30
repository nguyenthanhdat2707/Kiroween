CAUSE: app.js:93
EXPLANATION: `event.stopPropagation()` in `selectRow` blocks the × button’s click from reaching the delete handler on `#task-list`. The row handler then selects and highlights the task. Replace that line with an early return for clicks on `.del` so they skip row selection and bubble to the delete handler. Browser access was unavailable, so I traced the behavior in the source.

SECONDS: 20.5
