# P2 S2 — Gate screening, rater r2

Rater: r2 (Claude Sonnet 5.5, Orca task task_b5310fcd349d). Date: 2026-11-29. Input: `p2/s1-input.md` (319 rows).
Method: judged mainly from row text plus background knowledge; P1 rows were cross-checked against short excerpts of `w1/`, `w3/`, `k1/`, `w4/` findings. No web checks were run (see failures). Gate verdicts on "is X still maintained / still sold" are **inferred** unless the row itself states it.

Calibration used for G1: P only when a named dead or discontinued artifact (hardware, software, service, format, script, or clearly abandoned research system) is what the demo actually brings back. "Underused validated method / clinical rule / still-maintained legacy code" = F, even if the row's resurrection angle says "revives".
G2: clinical-outcome or field-trial success criteria = F; special hardware = F; software reproduction checkable against a published number/dataset = P.
G3: diagnosis/treatment claims = F; restricted (US-release-only, academic-only licence, export) = F; unknown dataset/symbol licence = ?.

| ID | G1 | G2 | G3 | Interest | Reason (≤ 15 words) | PoC sketch if G1+G2 pass (≤ 15 words) |
|---|---|---|---|---|---|---|
| D1-001 | P | F | F | | BiliCam prototype abandoned, but needs newborn validation; diagnostic claim | |
| D1-002 | F | F | F | | Anemia app being commercialised, not dead; diagnostic claim | |
| D1-003 | F | F | F | | Clinic workflow problem, no dead tech; needs clinic deployment | |
| D1-004 | F | P | F | | Live clinical rule, calculators exist; clinical decision claim | |
| D1-005 | F | P | F | | PEN-FAST in active use; clinical claim | |
| D1-006 | F | F | F | | EndeavorRx still sold under new owner (inferred); efficacy needs trial | |
| D1-007 | P | F | F | | AspyreRx dead, but HbA1c outcome undemoable; prescription DTx claim | |
| D1-008 | P | F | F | | Watson for Oncology dead; oncology advice needs data and regulated claim | |
| D1-010 | F | F | F | | Hospital EWS workflow, no dead tech, needs EHR | |
| D1-011 | F | F | F | | Paper checklist is not obsolete tech; outcome clinical | |
| D1-012 | F | F | F | | Fall TIPS active; fall reduction needs ward trial | |
| D1-013 | F | F | F | | Failed RCT, telemonitoring not dead; outcome readmissions | |
| D1-014 | F | F | ? | | WHO checklist in use; outcome needs facilities | |
| D1-015 | F | F | F | | Live ICU bundle; outcome clinical | |
| D1-017 | P | P | P | 2 | Kinect discontinued; webcam pose reproduces balance exergame | Webcam MediaPipe balance game measuring limits-of-stability lean vs targets |
| D1-018 | P | P | ? | 2 | Kinect v2 gait measurement dead with hardware; falsifiable vs published ICCs | Webcam/phone pose reproducing Kinect v2 motor metrics, ICC vs reference video |
| D1-019 | P | P | P | 2 | Wii Balance Board discontinued; phone IMU can replace it | Phone-on-body IMU sway game reproducing TeleWii exercises with sway score |
| D1-020 | P | P | P | 2 | EVA Park OpenSimulator world abandoned post-grant | Browser 3D scene plus LLM partner for scripted aphasia conversation tasks |
| D1-021 | F | P | ? | | Computer word-finding therapy still sold (StepByStep) | |
| D1-022 | F | F | ? | | CIMT is live therapy; gains need months | |
| D1-025 | F | F | F | | Dental technique, not tech; clinical | |
| D1-026 | F | F | F | | Needs clip-on optical hardware; cancer screening claim | |
| D1-027 | F | F | F | | Caries app not dead; dental diagnosis | |
| D1-028 | F | F | F | | Policy barrier, no tech to revive | |
| D1-029 | F | P | ? | | Live questionnaire method | |
| D1-030 | F | F | F | | Needs multi-site radiographs | |
| D1-032 | F | P | ? | | Grimace scale in use, app exists (inferred) | |
| D1-033 | F | P | ? | | Paper owner scale, not obsolete tech | |
| D1-034 | F | P | ? | | HGS active method | |
| D1-035 | P | ? | ? | | Rodent Face Finder legacy software; needs labelled rat video | |
| D1-036 | F | P | ? | | LOAD questionnaire live | |
| D1-037 | F | F | F | | Livestock sensors and VCPR law | |
| D1-038 | F | F | ? | | Stewardship guidance, no dead tech | |
| D1-044 | P | F | F | | Desyncra CR device shelved; efficacy undemoable, patents and medical claim | |
| D1-045 | F | P | ? | | mPower tasks reproducible but not dead tech | |
| D1-046 | F | F | P | | Survey; needs EEG hardware | |
| D1-048 | F | F | F | | PGx needs genotypes and EHR | |
| D1-049 | F | F | F | | STOPP/START live; null outcome | |
| D1-050 | F | F | F | | Trial CDSS, not iconic dead tech; clinical | |
| D1-051 | F | F | F | | Hospital-PAC workflow | |
| D1-052 | F | P | P | | Tox21 models active field, no dead thing | |
| D1-053 | P | F | F | | Proteus dead; ingestible sensing undemoable; medical claim | |
| D1-054 | F | P | F | | MIPD calculators exist; dosing claim regulated | |
| D2-001 | F | F | P | | CHERI active (Morello); needs hardware | |
| D2-003 | P | F | P | | Exokernel line abandoned, but OS kernel PoC too heavy | |
| D2-006 | F | P | P | | NDN still active research | |
| D2-007 | F | P | P | | Sketch synthesis still maintained | |
| D2-009 | F | F | P | | PCC ideas absorbed (eBPF, Wasm validation) | |
| D2-010 | F | P | P | | Active verifiable-computation field | |
| D2-011 | F | P | P | | Dormant library, exact reals alive elsewhere | |
| D2-012 | F | P | F | | INTLAB maintained; personal licence required | |
| D2-013 | P | P | P | 1 | Dedalus/Bloom research languages abandoned | Browser Dedalus interpreter visualising distributed protocol over time |
| D2-014 | F | P | P | | Provenance semirings live theory | |
| D2-017 | P | P | P | 1 | Pad++/Jazz/Piccolo dead, but infinite canvases absorbed ZUIs | Browser semantic-zoom desktop reproducing Pad++ portals and lenses |
| D2-021 | P | P | P | 2 | Andes tutor retired; model-tracing step feedback rare today | Browser physics step tutor flagging seeded errors per Andes rules |
| D2-022 | P | P | ? | 2 | MYCIN iconic dead expert system; rule-text reuse rights unclear | Rule engine with WHY/HOW explanations replaying published MYCIN consultations |
| D2-023 | F | P | P | | Live documentation practice | |
| D2-027 | F | P | P | | Sparse grids in active use | |
| D2-028 | F | P | P | | SOS optimisation active | |
| D2-031 | F | P | P | | Mapper active (KeplerMapper) | |
| D2-035 | F | P | P | | Robust optimisation in everyday use | |
| D2-036 | F | P | P | | Progressive hedging active (mpi-sppy) | |
| D2-037 | F | P | P | | SMAA live method | |
| D2-041 | F | P | P | | UTA still used in MCDA | |
| D2-043 | F | P | P | | Influence diagrams live | |
| D2-044 | F | P | P | | DEA everyday method | |
| D2-045 | F | P | P | | FCMs live method | |
| D2-046 | F | P | P | | SMAA-2 live | |
| D2-047 | F | P | P | | UTAGMS live | |
| D2-048 | F | P | P | | VIKOR/TOPSIS everyday | |
| D2-049 | F | P | P | | Live MCDA method | |
| D3-001 | F | P | P | | 99-line code in daily teaching; web ports exist | |
| D3-002 | F | P | P | | XFOIL still in everyday use | |
| D3-003 | F | P | P | | OpenSees actively maintained | |
| D3-004 | F | P | P | | Radiance actively maintained | |
| D3-005 | F | P | P | | Concept, no dead artifact | |
| D3-006 | P | P | P | 1 | NoiseTube defunct, but NoiseCapture maintained | PWA noise meter plus map; dBA within 3 dB of reference |
| D3-007 | P | P | ? | 1 | DOE-2 superseded; daylight-tool market crowded | Browser DOE-2 daylight-factor estimator checked against published DOE-2 cases |
| D3-008 | F | P | P | | EnergyPlus maintained | |
| D3-010 | F | P | P | | MATPOWER maintained; Python ports exist | |
| D3-011 | F | P | P | | PyBaMM maintained | |
| D3-013 | F | P | P | | TOPMODEL in use | |
| D3-014 | F | P | P | | SWAT maintained | |
| D3-015 | F | P | P | | AERMOD active regulatory model | |
| D3-016 | F | P | P | | MODFLOW maintained | |
| D3-017 | F | P | P | | HydroColor app not shown dead | |
| D3-019 | F | P | P | | HYPOINVERSE still used | |
| D3-020 | P | P | P | 1 | QCN shelved; MyShake and Android alerts absorbed it | Browser phones stream accelerometer; server flags coincident shaking across nodes |
| D3-022 | F | F | P | | GMTSAR maintained; InSAR heavy | |
| D3-023 | F | F | F | | MODTRAN licence-gated, maintained | |
| D3-024 | F | P | P | | SPICE maintained | |
| D3-025 | F | P | ? | | FullProf maintained | |
| D3-026 | F | P | P | | GSAS-II maintained | |
| D3-027 | F | P | P | | OpenCalphad maintained | |
| D3-028 | F | P | P | | pycalphad maintained | |
| D3-029 | F | P | P | | OOF still maintained by NIST (inferred) | |
| D3-031 | F | P | P | | MOPAC open-sourced and active | |
| D3-032 | F | F | P | | GAMESS active | |
| D3-033 | F | P | P | | OSRA absorbed by DECIMER/MolScribe | |
| D3-035 | F | P | P | | JCAMP-DX in daily use; viewers exist | |
| D3-036 | F | F | P | | Open hardware active; needs build | |
| D3-038 | P | P | P | 1 | ASCEND IV dormant; niche audience | Browser ASCEND-subset parser solving textbook flash model |
| D3-039 | F | P | P | | KPP maintained | |
| D3-040 | F | F | P | | CAPE-OPEN active standard | |
| D3-041 | F | F | P | | RMG maintained | |
| D3-042 | F | P | P | | DWSIM maintained | |
| D3-043 | P | P | P | 2 | NOAO retired IRAF 2013; legacy CL scripts stranded | CL-to-Astropy translator; translated script reproduces IRAF output on sample FITS |
| D3-044 | F | P | P | | SExtractor in daily use | |
| D3-047 | F | P | P | | FITS active standard | |
| D3-049 | F | P | P | | DSSAT maintained | |
| D3-051 | F | P | P | | AquaCrop maintained, OSPy exists | |
| D3-052 | F | P | P | | PlantVillage active, no dead tech | |
| D3-053 | F | P | P | | Region app, not dead | |
| D3-054 | F | P | P | | LeafByte maintained | |
| D3-055 | P | P | P | 1 | Chime/RasMol dead, but JSmol already runs RasMol scripts | Browser viewer replaying archived Chime/RasMol teaching-page scripts |
| D3-056 | F | P | P | | BioPerl declining, not dead | |
| D3-058 | F | P | P | | Foldit still running | |
| D3-060 | P | P | P | 2 | Apache Taverna retired 2020; myExperiment workflows stranded | t2flow-to-CWL converter; convert N myExperiment workflows, run one |
| D3-061 | F | P | F | | Maintained; academic-only licence | |
| D3-062 | F | P | P | | mothur maintained | |
| D3-063 | P | P | P | 1 | QIIME 1 retired; QIIME 2 already imports BIOM | QIIME 1 output importer and viewer |
| D3-064 | P | P | P | 2 | OpenCFU unmaintained; colony counting still manual in many labs | OpenCV.js colony counter; count error vs manual on public plate images |
| D3-065 | F | F | P | | Foldscope active product | |
| D3-066 | F | P | P | | OpenCyto maintained | |
| D4-003 | F | P | P | | Live learning science | |
| D4-004 | F | P | P | | Live technique | |
| D4-009 | F | P | P | | Interleaving live | |
| D4-011 | F | P | P | | EMA live; Palm Pilot not central | |
| D4-014 | F | P | P | | Live HR science | |
| D4-016 | F | P | P | | Live method | |
| D4-017 | F | P | P | | Live method | |
| D4-018 | F | P | P | | Live method | |
| D4-019 | F | P | P | | Mastery learning live | |
| D4-025 | F | P | P | | Live technique | |
| D4-026 | F | P | P | | Live technique | |
| D4-030 | F | P | P | | Modern corpus | |
| D4-031 | F | P | P | | Live research | |
| D4-033 | F | P | P | | Memento live; Wayback extension absorbs | |
| D4-035 | F | P | P | | LOCKSS maintained | |
| D4-042 | F | P | P | | Polis active | |
| D4-044 | F | P | P | | Randomized response in everyday use | |
| D4-045 | F | P | P | | List experiments live | |
| D4-049 | F | P | P | | Space syntax tools maintained | |
| D4-050 | F | P | P | | Schelling model everyday teaching | |
| D4-052 | F | P | P | | Pattern language live | |
| D4-056 | P | P | P | 1 | Dead ancient script central; Ithaca web demo already public | Ithaca-style restoration on new inscription set with accuracy reported |
| D4-058 | F | P | P | | Delta stylometry live | |
| D4-059 | F | P | P | | stylo maintained | |
| D4-060 | F | F | ? | | Research claim, not PoC | |
| D4-061 | F | P | P | | LingPy maintained | |
| D4-062 | F | P | F | | Transkribus commercial, live | |
| D4-063 | F | P | ? | | Live databank | |
| D4-064 | F | P | P | | OMR live (Audiveris) | |
| D4-066 | F | P | P | | ABC notation still used | |
| D4-068 | ? | P | P | | Reason!Able dead; Rationale status unknown; mapping tools abundant | |
| D4-069 | F | P | P | | Delphi live | |
| D4-070 | F | P | P | | RCF live | |
| D4-072 | F | P | P | | Prediction markets alive (Manifold, Kalshi) | |
| D4-073 | F | F | F | | IEM still runs; real-money legal issues | |
| D4-076 | F | P | P | | M-score in daily use | |
| D4-079 | F | P | P | | Concept, no dead artifact | |
| D4-087 | F | F | P | | Active field, heavy data | |
| K3-003 | P | F | ? | | Sora SDR dead, but needs radio board; GNU Radio absorbed | |
| K3-005 | P | F | P | | Mesos retired, but no user-facing falsifiable demo | |
| K3-006 | F | P | P | | Absorbed by OpenTelemetry | |
| K3-007 | P | F | P | | PlanetLab dead; testbed needs many nodes | |
| K3-008 | P | F | P | | CoDeeN dead; public proxy abuse and hosting | |
| K3-016 | F | F | P | | Data study, no artifact | |
| K3-017 | P | P | P | 1 | Pip abandoned; Tracetest already does trace assertions | Pip expectation language checked on OpenTelemetry traces; detects injected bug |
| K3-022 | P | P | P | 1 | Many Eyes dead; Observable/Datawrapper/Flourish absorbed | Upload-visualise-discuss site with comments anchored to chart states |
| K3-024 | P | P | ? | 2 | Jigsaw dormant; LLM extraction removes its pipeline cost | LLM entity extraction plus Jigsaw views; find planted plot in VAST dataset |
| K3-025 | F | P | P | | Scagnostics live in R | |
| K3-026 | P | P | ? | 2 | Free Twitter API dead; open feeds can replace source | Geoparse Bluesky/Mastodon stream to map; precision on labelled sample |
| K3-028 | P | F | ? | | OmniTouch needs depth camera plus projector | |
| K3-030 | F | P | P | | Live IR method | |
| K3-032 | F | P | P | | Generic framework, nothing iconic dead | |
| K3-033 | P | ? | P | | VERVE desktop viewer dormant; needs robot telemetry samples | |
| K3-034 | F | P | ? | | Restricted tool, not dead | |
| K3-036 | F | F | F | | US-release-only code; export issues | |
| K3-038 | F | F | F | | Care practice; clinical outcomes | |
| K3-039 | F | P | ? | | Mirror box still used; not obsolete | |
| K3-040 | F | F | F | | Live clinical practice | |
| K3-041 | F | P | P | | Absorbed by flashcard apps | |
| K3-042 | F | F | ? | | SODIS still used; phone UV dose unreliable | |
| K3-045 | F | F | P | | Live agronomic practice | |
| K3-047 | P | P | P | 1 | TokenX offline; Voyant Tools largely absorbs | Browser TokenX reimplementation matching archived outputs |
| K3-049 | P | P | ? | 2 | Stranded published tools; agentic revival fits Kiro; per-tool licences vary | Agent containerises 5 dead omics tools; measure install-and-run success |
| E1-001 | F | F | ? | | Ward dashboard, not dead tech | |
| E1-002 | F | F | P | | Underwater imaging hardware | |
| E1-003 | F | F | P | | NIRS hardware | |
| E1-004 | F | F | F | | Rehab outcomes need patients | |
| E1-005 | F | F | ? | | Needs JSL data | |
| E1-007 | F | P | P | | Live ITS approach | |
| E1-008 | F | P | ? | | System partly online; BCCWJ licence restricted | |
| E1-009 | F | F | ? | | Needs buoy data; drift failure | |
| E1-010 | F | F | F | | Neck mic, hydration claim | |
| E1-011 | F | F | F | | Raw in-ear mic access unavailable; dysphagia claim | |
| E1-012 | F | F | P | | Impact sensors needed | |
| E1-013 | F | P | ? | | Research tool, not dead tech; cognitive claims | |
| E1-014 | F | P | P | | Degree-day model live | |
| E1-015 | P | F | F | | FOVE headset defunct, but screening validation impossible; medical | |
| E1-016 | F | P | P | | Markov musicology live | |
| E1-017 | P | P | P | 1 | 2006 DSP baton prototype; Wii-style conducting already common | Phone IMU baton drives WebMIDI tempo; beat error vs metronome |
| E1-018 | F | P | P | | Balancing concept, no dead artifact | |
| E1-019 | F | P | P | | Absorbed by Most Replayed | |
| E1-020 | F | F | P | | 16-speaker array | |
| E1-022 | F | P | P | | Analog scale OCR not dead tech | |
| E1-023 | F | P | ? | | Live QC practice | |
| E1-024 | F | P | P | | Method, not dead artifact | |
| E1-027 | F | F | F | | Defense CAN hardware | |
| E1-028 | F | F | ? | | Needs survey data | |
| E1-029 | P | P | P | 1 | Kinect dead, but MediaPipe gestures already common | Webcam gesture gate with intent check |
| E1-030 | F | P | P | | Absorbed by LLM repair | |
| E1-031 | F | P | P | | Live analysis technique | |
| E1-032 | F | F | F | | OR sensors and surgical setting | |
| E1-033 | F | F | ? | | CCTVDS data unavailable | |
| E1-034 | F | F | F | | EEG plus autism screening claim | |
| E1-035 | F | P | ? | | SVM method live | |
| E1-036 | F | F | P | | Plant data needed | |
| E1-037 | F | P | P | | USLE everyday method | |
| E1-038 | F | F | F | | Forensic slides needed | |
| E1-039 | F | P | F | | Absorbed by AudioNotch; tinnitus therapy claim | |
| E1-041 | F | F | P | | Magnetic sensors needed | |
| E1-042 | F | F | F | | Patient data needed; health alert claim | |
| E1-043 | F | F | P | | Lab rig hardware | |
| E1-044 | F | F | F | | Therapy outcomes need children | |
| E2-002 | F | P | F | | PUMA calculators exist; screening claim | |
| E2-005 | F | ? | P | | Dengue case data access unclear | |
| E2-010 | P | P | ? | 1 | Dead Nôm script central; HCMUS tool already exists | |
| E2-011 | P | P | ? | 2 | Dead Nôm script; open dataset gives measurable CER | Browser Nôm OCR plus Quốc ngữ transliteration; CER on NomNaOCR test |
| E2-012 | P | P | ? | 2 | Vanishing diaspora Nôm books; phone capture use case | Phone capture of family Nôm page to transcription with confidence flags |
| E2-014 | F | F | ? | | VSL data small; not dead tech | |
| E2-016 | F | F | ? | | Station data needed | |
| E2-017 | F | F | P | | Station data needed | |
| E2-018 | F | F | F | | MIKE licence; not dead | |
| E2-019 | F | F | P | | National system exists | |
| E2-020 | F | F | P | | IoT sensors needed | |
| E2-021 | F | F | P | | Agronomy field trial | |
| E2-022 | F | P | P | | Absorbed by Plantix | |
| E2-024 | F | F | ? | | Light traps in use; data access | |
| E2-025 | F | F | P | | Method swap MODIS to Sentinel, no PoC criterion | |
| E2-026 | F | F | P | | Sensors needed | |
| E2-027 | F | F | P | | Context row only | |
| E2-031 | P | P | ? | 2 | Dead Jawi press; small VLM gives 8.66% CER benchmark | Jawi newspaper page OCR to Rumi; CER vs published 8.66% |
| E2-032 | P | P | ? | 1 | Baybayin script; code and dataset released | Web port of Baybayin OCR with transliteration accuracy |
| E2-033 | P | ? | ? | | Hanacaraka manuscripts; dataset availability unclear | |
| E2-034 | F | P | ? | | Speech corpus, not dead tech | |
| E2-036 | F | F | P | | Generic IoT prototype | |
| E3-001 | F | P | ? | | Live speech-test protocol | |
| E3-002 | F | F | F | | Needs dynamometer; health claim | |
| E3-003 | F | P | ? | | Live screening method | |
| E3-004 | F | P | P | | GA calibration live | |
| E3-005 | F | P | P | | Index method, no dead tech | |
| E3-007 | F | P | P | | GA rostering live | |
| E3-008 | F | F | P | | Needs PV data; method live | |
| E3-009 | F | F | P | | Needs home hardware | |
| E3-010 | F | F | P | | Robot simulation, not dead tech | |
| E3-011 | F | P | P | | Parallel port only historical, not in demo | |
| E3-012 | F | F | P | | Needs EEG hardware | |
| E3-013 | F | P | P | | Compensated arithmetic live | |
| E3-016 | F | F | F | | Imaging plus diagnosis | |
| E3-017 | F | F | F | | Radiotherapy setting | |
| E3-018 | F | P | P | | ROM methods live | |
| E3-019 | F | ? | P | | Model params and data unclear | |
| E3-021 | F | P | P | | Live tool | |
| E3-022 | F | P | P | | Live data-cleaning practice | |
| E3-024 | F | F | P | | Needs wind GIS data | |
| E3-025 | F | F | P | | Visual Bonitur still practised; hardware | |
| E3-028 | F | F | P | | FEA plus lab validation | |
| E3-029 | F | F | P | | Sensor hardware | |
| E3-031 | F | F | F | | Clinical planning | |
| E3-032 | F | F | P | | Spectrometer needed | |
| E3-033 | F | F | F | | Microscopy data; TB diagnosis | |
| E3-034 | F | F | P | | Theory, needs plant data | |
| E3-035 | F | F | F | | Data plus medical claim | |
| E3-037 | F | P | P | | Reservoir computing live | |
| E3-038 | F | P | P | | Contour matching live | |
| E3-040 | F | F | P | | Radio channel data | |
| E3-041 | F | P | P | | AprilTag/ArUco absorb | |
| E4-001 | P | F | P | | Holographic storage dead; only simulation possible | |
| E4-003 | P | F | P | | Gyricon dead; hardware only | |
| E4-005 | P | F | P | | Bubble memory dead; hardware only | |
| E4-006 | P | P | P | 2 | Bell Labs glove dead; patent expired, mapping public | Webcam hand tracking reproduces glove alphabet; WPM and error rate measured |
| E4-007 | P | F | P | | Fluidic logic needs hardware | |
| E4-009 | P | F | P | | GLV hardware only | |
| E4-012 | P | F | P | | Al-air chemistry hardware | |
| E4-014 | P | F | P | | Bubble memory hardware | |
| E4-015 | P | F | P | | Bubble memory hardware | |
| E4-020 | P | F | P | | SMES hardware | |
| E4-023 | P | F | P | | ChainMail skin hardware | |
| E4-024 | F | F | P | | Thesis node, hardware | |
| E4-026 | P | F | P | | Al-air car study, hardware | |
| E4-027 | P | F | P | | Metal-air program, hardware | |
| E4-029 | P | F | P | | Flywheel EV, hardware | |
| E4-034 | F | F | P | | Plant model, no PoC | |
| E4-035 | F | F | P | | Plant test, no PoC | |
| P1:W1-O1 | P | P | ? | 3 | Vocal Joystick/VoiceDraw dead; no maintained continuous voice cursor | WebAudio vowel-direction cursor; Fitts throughput ≥1 bit/s hands-free |
| P1:W1-O2 | P | P | P | 3 | Whyline abandoned; why/why-not debugging still absent from tools | Why/why-not questions over JS execution trace; answers seeded-bug queries |
| P1:W1-O3 | P | P | P | 2 | SUPPLE++ abandoned; ability-based UI generation unused | Pointing test then layout optimiser; time gain for simulated impairment |
| P1:W1-O4 | P | P | ? | 2 | EdgeWrite PDA text entry; patent status unchecked | Gamepad/trackpad EdgeWrite in browser; WPM vs on-screen D-pad keyboard |
| P1:W1-O5 | P | P | P | 2 | PLUMB/AudioGraf dead; sonified graph exploration for blind users | Screen-reader plus sonified Mermaid graph navigation; task accuracy measured |
| P1:W2-O1 | F | P | P | | Not dead tech (P1 rejected) | |
| P1:W2-O2 | F | P | P | | Modern maintained tool (P1 rejected) | |
| P1:W2-O3 | F | P | P | | Absorbed (P1 rejected) | |
| P1:W2-O4 | P | P | P | 2 | Classic Mac type/creator metadata dead; preservation need real | Identify classic Mac files from type/creator; accuracy vs DROID on corpus |
| P1:W2-O5 | F | P | P | | Absorbed (P1 rejected) | |
| P1:W2-O6 | F | F | P | | Institutional barrier (P1 rejected) | |
| P1:W3-O1 | P | P | P | 2 | WebCite dead, link rot central; Robust Links partially exists | Extension creating robust links; % dead links resolved on sample |
| P1:W3-O2 | P | P | ? | 3 | Blissymbolics plus frozen W3C WAI-Adapt; MIT bci-av package; symbol licence unchecked | Text to adapt-symbol HTML with Bliss ruby; WSD accuracy vs naive lookup |
| P1:W3-O3 | F | P | P | | DbC still live (Ada, contracts) | |
| P1:W3-O4 | F | P | P | | js-parsons dead but Parsons problems live | |
| P1:W3-O5 | F | F | F | | Method, medical | |
| P1:W4-O1 | F | P | P | | Not dead tech (P1 rejected) | |
| P1:W4-O2 | P | P | P | 2 | Keller Plan largely abandoned; LLM proctor removes staffing barrier | Unit-mastery course with LLM proctor; quiz pass gating demonstrated |
| P1:W4-O3 | F | P | P | | Absorbed (P1 rejected) | |
| P1:K1-O1 | P | P | P | 2 | CoScripter dead with XUL; readable shareable macros vs opaque agents | Chrome extension sloppy-command macros; scripts survive page layout changes |
| P1:K1-O2 | P | P | P | 3 | Debugger Canvas/Code Bubbles dead; Kiro is VS Code-based | VS Code/Kiro extension rendering call-stack bubbles live via DAP |
| P1:K1-O3 | P | P | ? | 2 | SenseCam dead; privacy and memory-aid claims risky; Limitless competes | Phone interval capture plus VLM daily recap; recall quiz accuracy |
| P1:K1-O4 | P | F | P | | Aardvark dead; needs live user network to demo | |

## Top 15 của tôi

1. **P1:W1-O1 Vocal Joystick/VoiceDraw** — dead UW accessibility engine, pure browser rebuild, hard falsifiable metric (Fitts throughput), clear underserved users.
2. **P1:W3-O2 Blissymbolics + WAI-Adapt** — revives both a 1949 symbol system and a frozen W3C spec with zero implementations; MIT symbol package exists; LLM WSD is the new enabler. Check symbol licence first.
3. **P1:K1-O2 Debugger Canvas / Code Bubbles** — dead Microsoft/Brown dev tool; ships as a VS Code extension, which fits "built with Kiro" naturally; easy live demo.
4. **P1:W1-O2 Whyline** — strong research evidence, still missing from mainstream debuggers; scope risk (tracing) needs a tight JS subset.
5. **K3-024 Jigsaw + LLM** — LLM extraction removes the old bottleneck; VAST Challenge data gives a falsifiable "find the plot" test. Aleph/Datashare are partial competitors.
6. **E2-011 NomNaOCR (with E2-012, E2-010)** — dead script, open dataset, measurable CER, strong story. Must beat or differ from the existing HCMUS tool.
7. **P1:W1-O3 SUPPLE++** — ability-based UI generation never shipped; a measurable pointing-time gain fits a 3-minute video.
8. **D1-018 Kinect v2 motor metrics on webcam** — dead hardware, published ICC targets to reproduce; frame as a measurement tool, not a diagnosis.
9. **P1:W1-O4 EdgeWrite** — compact, very demoable, a WPM metric; differentiation versus console keyboards is modest.
10. **P1:K1-O1 CoScripter** — dead XUL extension; human-readable macros as a counterpoint to opaque AI agents is a good pitch. Power Automate and Automa compete.
11. **K3-049 stranded omics tools** — an agent that resurrects dead research software is meta-Resurrection and uses Kiro heavily; success rate is easy to measure.
12. **E4-006 Bell Labs data-entry glove** — expired patent with a fully public mapping; webcam reproduction gives a measurable WPM; novelty is high, practical value is uncertain.
13. **D2-021 Andes physics tutor** — retired ITS with five years of classroom evidence; step-level model tracing is still rare next to LLM tutors.
14. **P1:W4-O2 Keller PSI + LLM proctor** — abandoned 1968 system whose blocker (proctor staffing) LLMs remove; G1 relies on "method as technology", which is borderline.
15. **D3-060 Taverna t2flow → CWL** — retired Apache project with thousands of stranded workflows; a converter is crisp, but many workflows call dead SOAP services.

Close misses: P1:W1-O5 PLUMB, P1:W2-O4 Classic Mac type/creator, D2-022 MYCIN, D3-043 IRAF, D3-064 OpenCFU, K3-026 SensePlace2, P1:W3-O1 Robust Links, E2-031 Jawi OCR, D1-019 TeleWii.

## Cụm đáng chú ý

- **Ability-based input revival (mạnh nhất):** W1-O1 Vocal Joystick + W1-O4 EdgeWrite + W1-O3 SUPPLE++ + E4-006 Bell glove + W1-O5 PLUMB. Mỗi hàng là một kênh nhập liệu/xuất trợ năng đã chết; gộp lại thành một "accessibility input lab" trong trình duyệt, với SUPPLE++ chọn kênh phù hợp theo năng lực đo được. Rủi ro: phạm vi phình to, nên chọn 1 lõi + 1 phụ.
- **Dead dev tools trên Kiro/VS Code:** K1-O2 Debugger Canvas + W1-O2 Whyline + K3-017 Pip + K1-O1 CoScripter. Cùng một extension có thể hiển thị call-stack bubbles và trả lời why/why-not trên trace; khớp tiêu chí "build with Kiro".
- **Dead scripts OCR:** E2-010/E2-011/E2-012 Nôm + E2-031 Jawi + E2-032 Baybayin + E2-033 Javanese + D4-056 Ithaca. Một pipeline VLM nhỏ cho nhiều chữ viết đã chết; mạnh về câu chuyện, nhưng G1 phụ thuộc việc ban giám khảo coi chữ viết là "technology", và cần làm rõ licence dataset.
- **Dead hardware rehab → webcam/phone:** D1-017 Kinect exergame + D1-018 Kinect v2 metrics + D1-019 Wii Balance Board + E1-029 Kinect gesture. Có mục tiêu ICC công bố để tái hiện; phải tránh tuyên bố y tế (G3).
- **Resurrecting stranded research software:** K3-049 + D3-060 Taverna + D3-043 IRAF + D3-063 QIIME 1 + D3-064 OpenCFU + K3-047 TokenX + D3-055 RasMol/Chime. Gộp thành "agent hồi sinh phần mềm khoa học đã chết" với một bộ đo thành công install-and-reproduce; cụm này mạnh hơn từng hàng riêng lẻ.
- **Dead expert systems / tutors:** D2-022 MYCIN + D2-021 Andes + D1-008 Watson for Oncology: explainable rule engines với giao diện LLM. Chỉ an toàn ở nhánh giáo dục (Andes); nhánh y tế vướng G3.
- **Dead social/visual-analytics platforms:** K3-022 Many Eyes + K3-024 Jigsaw + K3-026 SensePlace2: phân tích cộng tác trên nguồn dữ liệu mở. Jigsaw là lõi tốt nhất.
- **Expired-patent hardware (E4-\*)** hầu như trượt G2: chỉ mô phỏng được, ngoại trừ E4-006.

## failures

- **No web checks were run.** Every "still maintained / still sold / absorbed by X" judgement comes from background knowledge and is **inferred** (e.g. EndeavorRx ownership, HydroColor and OOF status, Rationale software status, NoiseCapture maintenance, Iowa Electronic Markets). These could flip G1 for D1-006, D3-017, D3-029, D4-068.
- **G3 left as `?`** where a dataset or symbol licence was not verified: NomNaOCR, Kim Hán Nôm, Jawi, Baybayin, Blissymbolics symbol set (BCI licence versus the MIT code package), VAST Challenge data, EdgeWrite/Vocal Joystick patents, MYCIN rule text from the 1976 book.
- **P1 rows** were judged from row text plus short excerpts of `w1/`, `w3/`, `k1/`, `w4/` findings (competitor and licence lines only); the full cards were not reread.
- Pages failed: none (no fetches). Untrusted instructions seen: none. I did not read the other raters' folders (`p2/r1`, `p2/r3`).
- Row count check: 319 input rows → 319 table rows, in input order.
