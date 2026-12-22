import formidable from 'formidable';
import fs from 'node:fs';
import { Readable } from 'node:stream';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metodo non consentito' });
  const key = process.env.TREBLO_API_KEY;
  if (!key) return res.status(503).json({ error: 'Backend non configurato: manca TREBLO_API_KEY nelle variabili ambiente di Vercel.' });
  try {
    const form = formidable({ maxFileSize: 40 * 1024 * 1024, multiples: false });
    const [fields, files] = await form.parse(req);
    const item = Array.isArray(files.file) ? files.file[0] : files.file;
    if (!item) return res.status(400).json({ error: 'Nessun file audio ricevuto.' });
    const bytes = await fs.promises.readFile(item.filepath);
    const data = new FormData();
    data.append('file', new Blob([bytes], { type: item.mimetype || 'audio/mpeg' }), item.originalFilename || 'voice-audio');
    const upstream = await fetch('https://api.treblo.com/v1/uploads', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: data });
    const result = await upstream.json();
    await fs.promises.unlink(item.filepath).catch(()=>{});
    if (!upstream.ok) return res.status(upstream.status).json({ error: result.detail || 'Il provider non ha accettato il file.' });
    return res.status(200).json(result);
  } catch (e) {
    return res.status(400).json({ error: e.message || 'Errore durante il caricamento.' });
  }
}