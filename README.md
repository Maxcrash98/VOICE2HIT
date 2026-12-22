# VOICE2HIT

VOICE2HIT is a mobile-first vocal production studio. Record or upload an a cappella take, choose a genre and mood, then generate a music cover with ACE-Step 1.5 or use HeartMuLa as a manual fallback.

## Direct generation with ACE-Step 1.5

The app now supports the ACE-Step HTTP API:
1. Start an ACE-Step 1.5 API server on a computer or GPU host.
2. Open VOICE2HIT and select **ACE-Step diretto**.
3. Enter the server URL (for a server running on the same computer, use `http://localhost:8001`).
4. Upload/record the vocal take, choose the style and press generate.
5. VOICE2HIT uploads the original audio as a `cover` task, polls the job, then displays and downloads the returned MP3.

ACE-Step is open source (MIT) and supports cover generation. The app does not impose a per-song credit counter; compute is performed by the machine or host running ACE-Step. A GPU host may charge for compute. A local server requires a computer with compatible hardware and its API must allow browser CORS requests from the deployed VOICE2HIT domain.

### Start the ACE-Step API server

Follow the official installation guide and requirements:
- https://github.com/ACE-Music/ACE-Step-1.5
- https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md

Typical installation on a computer with Python 3.11:
```bash
git clone https://github.com/ACE-Music/ACE-Step-1.5.git
cd ACE-Step-1.5
uv sync
uv run acestep-api
```

The API normally listens on `http://localhost:8001`. The app needs browser access to `/release_task` and `/query_result`; the generated audio is retrieved from `/v1/audio`. For remote hosting, use the HTTPS public API URL and protect it with authentication/network restrictions. Do not expose an unauthenticated GPU server to the public internet.

**Important:** ACE-Step's cover task reinterprets the uploaded recording as a cover; it is not guaranteed to produce a purely instrumental accompaniment while preserving every original vocal detail. Listen to the result and check alignment.

## Online fallback

If you do not have a running ACE-Step server, try the public demo:
https://huggingface.co/spaces/ACE-Step/Ace-Step-v1.5

The public demo may have queues, availability limits, or manual upload steps; it is not a guaranteed unlimited API. HeartMuLa remains available as another manual workflow at https://heartmula.com/mulacover.

## Stack
- React + Vite
- Browser-side recording and audio upload
- ACE-Step 1.5 asynchronous API integration
- HeartMuLa manual fallback

## Deploy
Vercel builds the frontend with `npm run build` and serves `dist`. No Vercel secret or API key is required for the frontend. The music generation server is separate and must be running at the URL entered in the app.

Upload only recordings you own or have permission to use.
