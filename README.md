# VOICE2HIT

VOICE2HIT is a mobile-first vocal production studio. Record or upload an a cappella take, choose a genre and mood, then generate a music cover with ACE-Step 1.5 or use HeartMuLa as a manual fallback.

## Direct generation with ACE-Step 1.5

The app includes an optional ACE-Step HTTP API connector. It is not enabled by default because it requires a separately hosted and configured server:
1. Start an ACE-Step 1.5 API server on a computer or GPU host.
2. Open VOICE2HIT and select **ACE-Step diretto**.
3. Enter the public HTTPS server URL. `localhost` only works when the browser and ACE-Step server run on the same computer; it does not point to the Vercel server or to a GPU host.
4. Upload/record the vocal take, choose the style and press generate.
5. VOICE2HIT uploads the original audio as a `cover` task, polls the job, then displays and downloads the returned MP3.

ACE-Step is open source (MIT) and supports cover generation. The app does not impose a per-song credit counter; compute is performed by the machine or host running ACE-Step. A GPU host may charge for compute. A local server requires a computer with compatible hardware. The official ACE-Step API's default CORS configuration only permits localhost origins, so a remote deployment must be configured with a secure reverse proxy or a customized CORS policy allowing the VOICE2HIT domain. Do not expose an unauthenticated API publicly.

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

The app defaults to the manual HeartMuLa workflow so users are not sent to a non-existent local server. If you do not have a running ACE-Step server, try the public demo:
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


## Deployment status and limitations

Vercel hosts only the web frontend. It does not host the ACE-Step model or provide GPU compute. The ACE-Step direct mode will not generate music until a separate ACE-Step 1.5 server is deployed, initialized, secured, and configured with HTTPS and suitable CORS/reverse-proxy access. The public Hugging Face demo is a separate manual experience, not an unlimited API endpoint. No GPU backend or paid compute has been provisioned by this repository.


## Free online generation workflow (no API key)

For users without a self-hosted GPU server, the default workflow prepares and downloads the user's voice as a WAV, then opens the official ACE Music ACE-Step page: https://acemusic.ai/ace-step/ . In ACE Music, complete the welcome flow, open Create, and explicitly choose **ACE-Step v1.5 XL**. The provider currently documents zero base generation credits for ACE-Step, free supported MP3 downloads, and free Cover/Edit generation. This is a manual handoff: the VOICE2HIT website does not call ACE Music automatically and cannot receive the generated file back automatically.

Important limitations: the provider's free account has a shared queue and an uploaded-audio storage allowance (currently 10 minutes total on Free); other operations such as stem separation and some analysis tools may cost extra or require a paid plan. Always check the selected model and displayed cost before generating. This workflow is free to use but is not an unlimited, always-on API/backend. See https://acemusic.ai/pricing/ and https://acemusic.ai/help/articles/make-songs-for-free/ .
