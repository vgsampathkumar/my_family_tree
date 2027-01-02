# Paramparai demo video — script & storyboard

**File:** `demo/paramparai-demo.mp4` — 77.5s, 1280×720, H.264/AAC, ~2.8 MB.
Captions are burned in; `demo/paramparai-demo.srt` is the same text as a sidecar.
Poster frame: `demo/paramparai-demo-poster.jpg`.

**How it was produced:** the production build (`viewer/dist`) was served locally and
driven headless (Chromium via playwright-core, `recordVideo` at 1280×720) through the
real UI — no mock-ups. A caption bar and cursor ring were injected into the page so
they are part of the recording. The raw WebM was trimmed (1.5s of page load) and
encoded with ffmpeg (libx264 CRF 23, faststart). Background music (Phase 11, remixed louder/catchier after Sampath reported
hearing no music on iPhone): continuous repeating hook in Raga
Hamsadhwani/Mohanam colour (Sa Ri Ga Pa Ni Sa) on veena-style plucks with
call-response answering voice, tanpura Sa-Pa-Sa drone, soft mridangam-like
thom/nam pulse and manjira — 100% originally synthesised by
`scripts/generate-demo-music.py` (no samples, royalty-free), loudness-
normalised to mean -15.0 dB / max -2.4 dB (volumedetect; -12.3 LUFS
integrated), AAC-LC stereo 48 kHz 128 kbps, faststart, 1.2s fade-in /
3s fade-out. No TTS narration: no local speech engine was available in the build environment
(espeak/piper absent, edge-tts endpoint unreachable), so the video is captioned —
the caption lines below double as the narration script if a voiceover is recorded later.

The family shown is the fictional Devanathan sample notebook from Phase 10; the
"reading" step uses the bundled sample extraction, exactly as the app labels it.

## Scenes

| Time | On screen | Caption / narration line |
| :--- | :--- | :--- |
| 0:00–0:08 | Landing page; cursor moves to the "Have a handwritten tree?" card | Paramparai — your family notebook, become a living tree. |
| 0:08–0:16 | Sample notebook page (Devanathan family, Tamil + English names, hand-drawn lines), gentle scroll | It starts with a handwritten page — Tamil and English names, lines drawn by hand. |
| 0:16–0:22 | Click "👀 Watch Paramparai read it"; reading steps walk through | Watch Paramparai read it — on your device. Nothing is uploaded. |
| 0:22–0:29 | Review screen beside the notebook: editable names, Tamil names, confidence badges | Nothing is trusted silently — every name carries a confidence. You check, fix, confirm. |
| 0:29–0:34 | Scroll to Shruthi (⚠ 62%, "Sruthi crossed out, rewritten Shruthi?"); click Confirm | "Shruthi" was crossed out and rewritten — flagged at 62%. You decide. |
| 0:34–0:41 | Scroll to the bottom; click "🌳 Build my tree (15 people)" | Happy with the review? Build the tree. |
| 0:41–0:48 | Interactive tree, fit-to-view: 4 generations, 3 gothrams, red dashed marriage bridges | Fifteen people, four generations — now an interactive tree. |
| 0:48–0:56 | Open 💬 Ask; type "How is Karthikeyan related to K. Devanathan?" and send | Now ask it a question — the way you would ask family. |
| 0:56–1:06 | Answer: "K. Devanathan is Karthikeyan's grandparent — in Tamil, Karthikeyan's Thatha. Path: …" | K. Devanathan is Karthikeyan's Thatha — Tamil kinship, with the path to prove it. |
| 1:06–1:11 | ✨ Insights panel: "6 insights: 2 discoveries, 1 to review, 3 for information" — 4 generations connected, 4 cross-gothram marriages | Insights: 4 generations in one connected tree — plus what still needs review. |
| 1:11–1:17 | End card: Paramparai · Vamsavali, live-demo URL, fictional-sample / on-device note | — |

## Regenerating

Serve `viewer/dist`, drive the flow above in a headless browser with video recording,
inject the caption overlay, then encode with ffmpeg as described. Keep the total at
60–90s and the file under ~15 MB so it can live in the repo.
