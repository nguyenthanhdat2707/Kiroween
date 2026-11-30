# Resolve the Day 1 DSP rejection checks

Task 3.2 cites R4.5, and test task 5.1 includes P11. Both require an absolute spectral-flatness cutoff of 0.5. The revision 3 constants and `GateParams` omit that cutoff, and the implementation brief prohibits values outside the constants module. Task 12.2 owns the relative SFM check and its background baseline, which the Day 1 tracker does not have.

Use an explicit `SFM_VETO` constant for the Day 1 tracker and its paired tests, then remove it when Task 12.2 replaces the check. Alternatively, move the flat-spectrum assertion from Task 5.1 to Task 14.3 and make the Day 1 scope explicit.

Design P10 says a gate that never opens yields no candidate. R14.10's precedence describes a `low-energy` rejection for a voiced run that never reaches entry level. Clarify that P10 forbids successful candidates and that a qualifying subthreshold voiced run can yield one diagnostic rejection. Keep `face-invalid`, `no-mouth`, `mode-changed` and shared lockout assertions in the fusion and arbitration checks that have those inputs.

## Follow-up on the 5.1 majority fixture

The `command.test.ts` case that expects CANCEL from ten class-2 votes and two class-0 votes also gives the two minority frames MFCC vectors at the class-0 mean. With the fixture's unit variance, those two frames contribute 1,200 each to d² against the class-2 mean. The burst's mean d² is 200, above its cutoff of 6. R14.2 requires `unknown-d2` for that burst because the distance check covers all voiced frames.

Keep the ten-to-two vote split and set the two minority MFCC vectors near the class-2 mean in the acceptance fixture. The resulting case isolates voting while passing the independent distance check.
