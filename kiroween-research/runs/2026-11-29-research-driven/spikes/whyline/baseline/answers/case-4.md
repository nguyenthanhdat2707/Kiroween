CAUSE: app.js:116
EXPLANATION: The “Hang lanterns” task has no `tags` field, so calling `t.tags.join(',')` throws before the CSV is built. The empty `.catch()` swallows the error, which explains why no message appears. Defaulting missing tags to `[]` restores the success toast, and downloading the CSV requires a separate change because the success handler only shows the toast.

SECONDS: 28.4
