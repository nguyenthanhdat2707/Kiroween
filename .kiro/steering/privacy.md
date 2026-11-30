---
inclusion: fileMatch
fileMatchPattern: ["apps/**", "packages/**"]
---
# Privacy

Audio, MFCC frames and voice models never leave the browser. No fetch/XHR/WebSocket/beacon carries audio-derived data; no analytics. Voice profiles live only in browser storage and can be deleted by the user. Microphone is requested only after an explicit user action and the UI shows when it is live.
