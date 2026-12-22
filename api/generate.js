export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metodo non consentito' });
  const key = process.env.TREBLO_API_KEY;
  if (!key) return res.status(503).json({ error: 'Backend non configurato: manca TREBLO_API_KEY nelle variabili ambiente di Vercel.' });
  try {
    const { audio_upload_id, genre='Rap', mood='Energico', prompt='', lyrics='', instrumental=false, keep_voice=true } = req.body || {};
    if (!audio_upload_id) return res.status(400).json({ error: 'Carica prima una registrazione vocale.' });
    const description = [`Create an original ${genre} song with a ${mood.toLowerCase()} mood.`, 'Build the arrangement around the provided singer recording. Keep the vocal identity natural and prominent. Create a coherent beat, bass, harmony and professional production.', prompt].filter(Boolean).join(' ');
    const body = { audio_upload_id, reference_mode: keep_voice ? 'voice' : 'style', prompt: description, output_format: 'mp3', reference_scale: 5 };
    if (instrumental) body.instrumental = true;
    if (lyrics.trim() && !instrumental) body.lyrics = lyrics.trim();
    const upstream = await fetch('https://api.treblo.com/v1/generations/v3/reference', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await upstream.json();
    if (!upstream.ok) return res.status(upstream.status).json({ error: typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail || data) });
    return res.status(200).json(data);
  } catch (e) { return res.status(500).json({ error: e.message || 'Errore di generazione.' }); }
}