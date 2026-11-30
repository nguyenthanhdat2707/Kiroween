CAUSE: app.js:107
EXPLANATION: The discount starts at `0`, so the guard returns early even though `SAVE10` resolves to `10`. Removing `|| state.discount === 0` lets the handler apply the coupon and recalculate the total. A simulated click verified that the one-line change lowers the total from $4.00 to $3.60.

SECONDS: 39.9
