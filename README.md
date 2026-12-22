# VOICE2HIT

A mobile-first vocal preparation studio. Record or upload an a cappella take, choose a genre and mood, and prepare a WAV file plus a style prompt for HeartMuLa MuLaCover.

## Free workflow
1. Record or upload your own vocal take in VOICE2HIT.
2. Choose a genre, mood and optional creative direction.
3. VOICE2HIT converts the audio to WAV, downloads it to your device and opens HeartMuLa MuLaCover.
4. Upload the downloaded WAV on HeartMuLa, select MuLaCover v1, and paste the style prompt copied by VOICE2HIT.
5. Generate using the daily free credits available on HeartMuLa.

HeartMuLa currently advertises 30 free credits per day; MuLaCover v1 costs 10 credits per cover. Free-plan outputs are for personal, non-commercial use. Check HeartMuLa's current terms and credits before generating.

## Stack
- React + Vite frontend
- Browser-side audio conversion to WAV
- HeartMuLa website for music generation; no API key or backend required

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Run `npm run dev`.

## Important limitation
VOICE2HIT cannot upload a file into another website's account automatically. After the WAV downloads, you must select it manually in HeartMuLa. The free HeartMuLa website is available without an API key; its developer API is a separate paid-plan feature. The cover model reinterprets the uploaded track and is not guaranteed to create a beat perfectly aligned to every breath or syllable.

Upload only recordings you own or have permission to use.