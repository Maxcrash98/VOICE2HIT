export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Metodo non consentito' });
  const key = process.env.TREBLO_API_KEY;
  if (!key) return res.status(503).json({ error: 'Backend non configurato: manca TREBLO_API_KEY nelle variabili ambiente di Vercel.' });
  const { task_id } = req.query || {};
  if (!task_id || !/^[a-f0-9-]{20,}$/i.test(task_id)) return res.status(400).json({ error: 'ID generazione non valido.' });
  try {
    const headers = { Authorization: `Bearer ${key}` };
    const statusRes = await fetch(`https://api.treblo.com/v1/generations/status/${encodeURIComponent(task_id)}?wait=25`, { headers });
    const statusData = await statusRes.json();
    if (!statusRes.ok) return res.status(statusRes.status).json({ error: statusData.detail || 'Impossibile leggere lo stato.' });
    const status = typeof statusData === 'string' ? statusData : statusData.status;
    if (status === 'FAILURE') {
      const resultRes = await fetch(`https://api.treblo.com/v1/generations/${encodeURIComponent(task_id)}`, { headers });
      const result = await resultRes.json();
      return res.status(200).json({ status, error: result.error_message || 'Generazione non riuscita.' });
    }
    if (status === 'SUCCESS') {
      const resultRes = await fetch(`https://api.treblo.com/v1/generations/${encodeURIComponent(task_id)}`, { headers });
      const result = await resultRes.json();
      return res.status(200).json({ status, song_url: result.song_paths?.[0] || null });
    }
    return res.status(200).json({ status: status || 'PROCESSING' });
  } catch (e) { return res.status(500).json({ error: e.message || 'Errore nel controllo dello stato.' }); }
}