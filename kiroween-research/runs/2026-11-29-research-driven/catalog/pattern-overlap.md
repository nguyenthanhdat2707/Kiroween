# C4 — Pattern-level overlap: channel sweep (K3) vs field cataloguers (D1–D4)

Coordinator judgement (**SUY LUẬN**), 29/11/2026. Work-level overlap was 0/50 (`stats.md`): expected, because two independent searches in a space of millions of papers almost never pick the same paper. The question that matters for saturation is whether the channel sweep surfaced **kinds of opportunity** that the field cataloguers had not.

## Pattern library (from the field cataloguers' own saturation notes in `d*/coverage.md`)

| Pattern | Seen in |
|---|---|
| P-a Legacy scientific/engineering code (Fortran, MATLAB, C, Perl, CLI) lacking a usable interface | D3, D2 |
| P-b Phone-sensor / citizen-science measurement method stuck in an academic or abandoned app | D3, D1 |
| P-c Legacy scientific data formats and standards (FITS, JCAMP-DX, SPICE, CAPE-OPEN) | D3 |
| P-d Killed platform / workflow engine / research website (IRAF, Taverna, QIIME 1, Kinect/Wii rehab, lost DH sites) | D3, D1, D4 |
| P-e Frugal open hardware needing a software companion (Foldscope, phone spectrometer) | D3 |
| P-f Validated method that only lacks packaging/UX (BTS, list experiments, Delphi, MCDA, argument mapping, stylometry) | D4, D2 |
| P-g Finding already absorbed by products (calibration rows) | all |
| P-h Clinical rule/checklist that lives outside the EHR | D1 |
| P-i Digital therapeutic / device broken by reimbursement or regulation | D1 |
| P-j Failed replication / effect vanishes in the field | D1, D4 |
| P-k Systems/infrastructure research absorbed into industry | D2 |
| P-l Evidence-based care practice under-implemented (implementation science) | D1 |

## K3 rows classified

| K3 rows | Pattern | New? |
|---|---|---|
| 001–018 (USENIX Test of Time: Open vSwitch, Mesos, live migration, X-Trace, StackGuard…) | P-k / P-g (PlanetLab, CoDeeN → P-d) | no |
| 019, 020, 032–036 (NASA software catalog codes) | P-a | no |
| 021 $1 Unistroke Recognizer | P-f / P-g (also P1 W1 text-entry cluster) | no |
| 022 Many Eyes | P-d (also P1 K1) | no |
| 023 ZFP compressed arrays | P-a / P-g | no |
| 024–027 VIS tools (Jigsaw, scagnostics, SensePlace2, narrative visualization) | P-f / P-d | no |
| 028 OmniTouch | EXP hardware | no |
| 029–031 defect prediction, query performance prediction, LOAM | P-g | no |
| 037 SAGRIS (H2020 agriculture service) | P-d / P-a | no |
| 038 Kangaroo mother care, 039 mirror therapy, 040 contingency management, 044 hospital at home | P-l / P-i | no |
| 041 test-enhanced learning, 043 MCII | P-g / P-j | no |
| 046 lost DH websites, 047 TokenX | P-d | no |
| 048 Sachs recognition memory | basic finding, not an opportunity | — |
| 049 omics tool installability | P-a / P-d | no |
| 050 DARPA Open Catalog | P-d | no |
| **042 SODIS solar water disinfection** | low-tech public-health intervention diffusion | **yes** |
| **045 Push-pull maize pest control** | agricultural practice diffusion (extension) | **yes** |

**Result:** 47/49 classifiable K3 rows fall into patterns the field cataloguers already had (~96%); 2 new patterns, both "low-tech practice diffusion" in LMIC public health and agriculture, which are outside software products by nature. This supports pattern-level saturation **for the channels used**. It does not show saturation for channels nobody used (see uncovered areas in research-room.md).
