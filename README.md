# VOICE2HIT

A mobile-first AI music studio: record or upload an a cappella take, choose a genre and mood, and generate a new song using the uploaded singer recording as a voice reference.

## Stack
- React + Vite frontend
- Vercel serverless API routes (API key stays on the server)
- Treblo generation API, using `reference_mode: "voice"`

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Add a `.env.local` file containing `TREBLO_API_KEY=your_key`.
4. Run `npm run dev` for the frontend. For local serverless API routes, use Vercel CLI: `npx vercel dev`.

## Deploy
1. Import this repository into Vercel.
2. In Vercel → Project Settings → Environment Variables, add `TREBLO_API_KEY` with your Treblo API key. Never put this key in frontend code or commit it to GitHub.
3. Deploy. The app uses the same origin for its `/api` routes.

## Current flow
- Record in the browser or upload an audio file (up to 40 MB).
- Upload the audio to Treblo.
- Start a generation with `reference_mode: "voice"`, genre/mood prompt and optional lyrics.
- Poll the generation status and play/download the MP3 when ready.

Voice-reference recordings should contain singing and be 10–75 seconds for the selected voice segment. The external provider charges credits for successful generations; check its current pricing before use.

## Important product limitation
The provider uses the recording as a singer/voice reference. This is not a promise of exact beat-by-beat accompaniment, automatic transcription of every breath, or a stem-separated instrumental synchronized perfectly to the original take. Those advanced capabilities need a dedicated vocal-analysis/alignment and mixing pipeline.
