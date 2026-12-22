import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AudioLines, Mic, Upload, Play, Pause, WandSparkles, Music2, Download, RefreshCw, Headphones, Sparkles, CheckCircle2, LoaderCircle, X, Disc3 } from 'lucide-react';
import './style.css';

const genres = ['Rap','Trap','Drill','Pop','Rock','R&B','Reggaeton','Dance','Indie'];
const moods = ['Carico','Malinconico','Aggressivo','Romantico','Notturno','Energico'];
const prettyTime = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

async function toWavFile(blob){
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());
  const channels=decoded.numberOfChannels, frames=decoded.length, rate=decoded.sampleRate;
  const buffer=new ArrayBuffer(44+frames*channels*2), view=new DataView(buffer);
  const write=(offset,str)=>{for(let i=0;i<str.length;i++)view.setUint8(offset+i,str.charCodeAt(i));};
  write(0,'RIFF');view.setUint32(4,36+frames*channels*2,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);view.setUint32(24,rate,true);view.setUint32(28,rate*channels*2,true);view.setUint16(32,channels*2,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,frames*channels*2,true);
  const data=Array.from({length:channels},(_,i)=>decoded.getChannelData(i));let offset=44;
  for(let i=0;i<frames;i++)for(let ch=0;ch<channels;ch++){const sample=Math.max(-1,Math.min(1,data[ch][i]));view.setInt16(offset,sample<0?sample*32768:sample*32767,true);offset+=2;}
  await ctx.close();return new File([buffer],'registrazione-voce.wav',{type:'audio/wav'});
}

function App(){
  const [file,setFile] = useState(null), [url,setUrl] = useState(''), [duration,setDuration] = useState(0);
  const [recording,setRecording] = useState(false), [recordSecs,setRecordSecs] = useState(0);
  const [genre,setGenre] = useState('Rap'), [mood,setMood] = useState('Energico');
  const [prompt,setPrompt] = useState(''); const [lyrics,setLyrics] = useState('');
  const [keepVoice,setKeepVoice] = useState(true), [instrumental,setInstrumental] = useState(false);
  const [phase,setPhase] = useState('idle'), [preparedFile,setPreparedFile] = useState(null), [preparedUrl,setPreparedUrl] = useState('');
  const [error,setError] = useState(''), [status,setStatus] = useState('');
  const [analysis,setAnalysis] = useState(null);
  const mediaRecorder = useRef(null), chunks = useRef([]), timer = useRef(null), audioRef = useRef(null), fileInput = useRef(null);

  useEffect(()=>()=>{ if(url) URL.revokeObjectURL(url); if(preparedUrl) URL.revokeObjectURL(preparedUrl); clearInterval(timer.current); },[url,preparedUrl]);
  const loadFile = f => {
    if(!f) return;
    if(!f.type.startsWith('audio/')) { setError('Scegli un file audio valido.'); return; }
    if(f.size > 100*1024*1024){ setError('Il file supera il limite di 100 MB.'); return; }
    setError(''); setFile(f); setUrl(URL.createObjectURL(f)); setPreparedFile(null); setPreparedUrl(''); setAnalysis(null); setPhase('ready');
    const a = new Audio(URL.createObjectURL(f));
    a.onloadedmetadata = ()=>{ setDuration(a.duration); setAnalysis({duration:a.duration, size:(f.size/1024/1024).toFixed(1)}); };
  };
  const startRecording = async()=>{
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const mr=new MediaRecorder(stream); mediaRecorder.current=mr; chunks.current=[];
      mr.ondataavailable=e=>{ if(e.data.size) chunks.current.push(e.data); };
      mr.onstop=async()=>{ try{ const blob=new Blob(chunks.current,{type:mr.mimeType||'audio/webm'}); const wav=await toWavFile(blob); loadFile(wav); }catch(e){setError('Non riesco a convertire la registrazione. Prova a caricare un file WAV o MP3.');} finally{stream.getTracks().forEach(t=>t.stop());} };
      mr.start(); setRecording(true); setRecordSecs(0);
      timer.current=setInterval(()=>setRecordSecs(s=>{ if(s>=74){ clearInterval(timer.current); mr.stop(); setRecording(false); return 75;} return s+1;}),1000);
    }catch(e){setError('Non riesco ad accedere al microfono. Controlla i permessi del browser.');}
  };
  const stopRecording=()=>{clearInterval(timer.current); if(mediaRecorder.current?.state==='recording') mediaRecorder.current.stop(); setRecording(false);};
  const generate=async()=>{
    if(!file){setError('Prima registra o carica la tua voce.');return;}
    if(duration && duration<10){setError('La registrazione deve durare almeno 10 secondi.');return;}
    if(duration>75){setError('Per questa modalità usa una registrazione di massimo 75 secondi.');return;}
    setError(''); setPhase('uploading'); setStatus('Caricamento della voce…');
    try{
      const form=new FormData(); form.append('file',file);
      const up=await fetch('/api/upload',{method:'POST',body:form}); const ud=await up.json();
      if(!up.ok) throw new Error(ud.error||'Caricamento non riuscito');
      setStatus('La tua voce è pronta. Creo il brano…'); setPhase('generating');
      const body={audio_upload_id:ud.audio_upload_id,genre,mood,prompt,lyrics,instrumental,keep_voice:keepVoice};
      const res=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data=await res.json(); if(!res.ok) throw new Error(data.error||'Generazione non riuscita');
      setTaskId(data.task_id); poll(data.task_id);
    }catch(e){setError(e.message);setPhase('ready');}
  };
  const poll=async id=>{
    try{
      const r=await fetch('/api/status?task_id='+encodeURIComponent(id)); const d=await r.json();
      if(!r.ok) throw new Error(d.error||'Errore durante la generazione');
      if(d.status==='SUCCESS'){setSongUrl(d.song_url);setPhase('done');setStatus('Il tuo brano è pronto.');}
      else if(d.status==='FAILURE'){throw new Error(d.error||'Il modello non è riuscito a generare il brano.');}
      else {setStatus(d.status==='GENERATING_STREAMING_READY'?'La traccia sta prendendo forma…':'Sto componendo la tua canzone…');setTimeout(()=>poll(id),7000);}
    }catch(e){setError(e.message);setPhase('ready');}
  };
  const reset=()=>{setFile(null);setUrl('');setDuration(0);setAnalysis(null);setSongUrl('');setTaskId('');setPhase('idle');setError('');setStatus('');};
  const busy=['uploading','generating'].includes(phase);
  return <main className="shell">
    <header className="top"><a className="brand" href="#"><span className="brand-icon"><AudioLines size={22}/></span>VOICE<span>2</span>HIT</a><div className="top-note"><span className="live-dot"/> AI MUSIC STUDIO</div></header>
    <section className="hero"><div className="eyebrow"><Sparkles size={14}/> IL TUO STUDIO MUSICALE AI</div><h1>La tua voce.<br/><em>Il tuo prossimo hit.</em></h1><p>Carica una take a cappella. Scegli il mood. Lascia che la musica nasca intorno alla tua voce.</p></section>
    <section className="workspace">
      <div className="section-head"><div><span className="step">01</span><h2>La tua voce</h2></div><span className="hint">MP3 · WAV · M4A · WEBM · max 100 MB · 6 min max</span></div>
      {!file ? <div className="dropzone">
        <div className="mic-orb"><Mic size={27}/></div>
        <h3>{recording?'Sto ascoltando…':'Parti dalla tua take'}</h3>
        <p>{recording?'Registra la tua voce, poi premi stop.':'Registra direttamente qui oppure scegli un audio dal telefono.'}</p>
        {recording?<><div className="record-time"><span className="record-dot"/>{prettyTime(recordSecs)}</div><button className="btn danger" onClick={stopRecording}>Ferma registrazione</button></>:<div className="actions"><button className="btn primary" onClick={startRecording}><Mic size={17}/> Registra voce</button><button className="btn secondary" onClick={()=>fileInput.current?.click()}><Upload size={17}/> Carica audio</button></div>}
        <input ref={fileInput} hidden type="file" accept="audio/*" onChange={e=>loadFile(e.target.files?.[0])}/>
      </div>:<div className="audio-card"><div className="track-icon"><AudioLines/></div><div className="track-info"><strong>{file.name}</strong><span>{duration?prettyTime(duration):'Audio caricato'} · {analysis?.size||'—'} MB</span><div className="wave">{Array.from({length:42},(_,i)=><i key={i} style={{height:(12+((i*17+11)%31))+'px'}}/>)}</div></div><button className="icon-btn" onClick={reset} aria-label="Rimuovi audio"><X size={18}/></button><audio ref={audioRef} src={url} controls/></div>}
      {analysis&&<div className="analysis-note"><CheckCircle2 size={15}/> Audio acquisito · {prettyTime(analysis.duration)} · pronto per la produzione</div>}
    </section>
    <section className="workspace options">
      <div className="section-head"><div><span className="step">02</span><h2>Costruiamo il sound</h2></div><span className="hint">PERSONALIZZA IL BRANO</span></div>
      <label className="field-label">GENERE</label><div className="chips">{genres.map(g=><button key={g} className={genre===g?'chip selected':'chip'} onClick={()=>setGenre(g)}>{g}</button>)}</div>
      <label className="field-label">ATMOSFERA</label><div className="chips">{moods.map(m=><button key={m} className={mood===m?'chip selected':'chip'} onClick={()=>setMood(m)}>{m}</button>)}</div>
      <label className="field-label" htmlFor="idea">LA TUA IDEA <span className="optional">· FACOLTATIVO</span></label><textarea id="idea" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Es. Beat scuro e cinematografico, 808 profonde, piano malinconico, ritornello esplosivo…"/>
      <label className="field-label" htmlFor="lyrics">TESTO / LYRICS <span className="optional">· FACOLTATIVO</span></label><textarea id="lyrics" className="lyrics" value={lyrics} onChange={e=>setLyrics(e.target.value)} placeholder="Scrivi qui il testo, oppure lascia che l'AI ti sorprenda…"/>
      <div className="toggles"><label className="toggle"><input type="checkbox" checked={keepVoice} onChange={e=>setKeepVoice(e.target.checked)}/><span className="switch"/><span><b>Usa la mia voce</b><small>La registrazione guida la voce del brano</small></span></label><label className="toggle"><input type="checkbox" checked={instrumental} onChange={e=>setInstrumental(e.target.checked)}/><span className="switch"/><span><b>Solo strumentale</b><small>Niente voce generata nel risultato</small></span></label></div>
    </section>
    {error&&<div className="error"><X size={17}/>{error}</div>}
    <section className="create-area"><button className="create-btn" onClick={generate} disabled={busy||!file}>{busy?<><LoaderCircle className="spin"/> {status}</>:<><WandSparkles size={20}/> CREA IL MIO BRANO <span>↗</span></>}</button><p>VOICE2HIT prepara gratis il tuo WAV. La generazione avviene su HeartMuLa con i suoi crediti gratuiti giornalieri.</p></section>
    {busy&&<section className="progress-card"><div className="progress-top"><Disc3 className="spin"/><b>{status}</b></div><div className="progress-bar"><i/></div><small>Non chiudere questa pagina mentre preparo il tuo brano.</small></section>}
    {phase==='done'&&<section className="result-card"><div className="result-title"><div className="result-icon"><Music2/></div><div><span>FILE PRONTO</span><h2>La tua voce è pronta per HeartMuLa.</h2></div></div><p>Il WAV è stato scaricato sul telefono e HeartMuLa si è aperto in una nuova scheda. Carica lì il file scaricato, seleziona MuLaCover v1 e incolla lo stile copiato negli appunti.</p>{preparedUrl&&<a className="download-btn" href={preparedUrl} download="VOICE2HIT-voce.wav"><Download size={17}/> Scarica di nuovo il WAV</a>}<a className="download-btn" href="https://heartmula.com/mulacover" target="_blank" rel="noreferrer"><WandSparkles size={17}/> Apri HeartMuLa</a><button className="again-btn" onClick={reset}><RefreshCw size={15}/> Prepara un'altra voce</button></section>}
    <footer><span>VOICE2HIT</span><span>MAKE YOUR VOICE A HIT.</span></footer>
  </main>
}
createRoot(document.getElementById('root')).render(<App/>);