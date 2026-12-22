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
  const [prompt,setPrompt] = useState('');
  const [phase,setPhase] = useState('idle'), [preparedUrl,setPreparedUrl] = useState(''), [stylePrompt,setStylePrompt] = useState('');
  const [error,setError] = useState(''), [status,setStatus] = useState('');
  const [analysis,setAnalysis] = useState(null);
  const [engine,setEngine] = useState('heart');
  const [apiBase,setApiBase] = useState('');
  const [generatedUrl,setGeneratedUrl] = useState('');
  const [generatedName,setGeneratedName] = useState('VOICE2HIT-brano.mp3');
  const mediaRecorder = useRef(null), chunks = useRef([]), timer = useRef(null), audioRef = useRef(null), fileInput = useRef(null);

  useEffect(()=>()=>{ if(url) URL.revokeObjectURL(url); if(preparedUrl) URL.revokeObjectURL(preparedUrl); clearInterval(timer.current); },[url,preparedUrl]);
  const loadFile = f => {
    if(!f) return;
    if(!f.type.startsWith('audio/')) { setError('Scegli un file audio valido.'); return; }
    if(f.size > 100*1024*1024){ setError('Il file supera il limite di 100 MB.'); return; }
    setError(''); setFile(f); setUrl(URL.createObjectURL(f)); setPreparedUrl(''); setStylePrompt(''); setAnalysis(null); setPhase('ready');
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
      timer.current=setInterval(()=>setRecordSecs(s=>{ if(s>=359){ clearInterval(timer.current); mr.stop(); setRecording(false); return 360;} return s+1;}),1000);
    }catch(e){setError('Non riesco ad accedere al microfono. Controlla i permessi del browser.');}
  };
  const stopRecording=()=>{clearInterval(timer.current); if(mediaRecorder.current?.state==='recording') mediaRecorder.current.stop(); setRecording(false);};
  const generate=async()=>{
    if(engine==='ace'){
      if(!file){setError('Prima registra o carica la tua voce.');return;}
      if(duration && duration<10){setError('La registrazione deve durare almeno 10 secondi.');return;}
      if(duration>360){setError('La registrazione supera i 6 minuti.');return;}
      const trimmed=apiBase.trim();const base=trimmed.endsWith('/')?trimmed.slice(0,-1):trimmed;
      if(!base){setError('ACE-Step non è ancora collegato. Inserisci l’indirizzo HTTPS di un server ACE-Step 1.5 attivo oppure usa ACE Music manualmente.');return;} if(!/^https:\/\//i.test(base) && !/^http:\/\/localhost(:\d+)?$/i.test(base)){setError('Per un server remoto usa un indirizzo HTTPS sicuro.');return;}
      setError('');setGeneratedUrl('');setPhase('uploading');setStatus('Invio della voce al motore ACE-Step…');
      try{
        const form=new FormData();
        form.append('src_audio',file,file.name||'voce-a-cappella.wav');
        form.append('task_type','cover');
        form.append('prompt',genre+' '+mood.toLowerCase()+', '+(prompt||'arrangiamento completo, beat moderno, batteria e basso definiti, lascia spazio alla voce originale'));
        form.append('model','acestep-v15-turbo');form.append('audio_format','mp3');form.append('audio_cover_strength','0.9');form.append('batch_size','1');form.append('thinking','false');
        const started=await fetch(base+'/release_task',{method:'POST',body:form});
        if(!started.ok) throw new Error('ACE-Step non raggiungibile ('+started.status+'). Controlla indirizzo, server e CORS.');
        const startJson=await started.json();
        if(startJson.code && startJson.code!==200) throw new Error(startJson.error||'ACE-Step ha rifiutato la richiesta.');
        const taskId=startJson.data?.task_id;if(!taskId) throw new Error(startJson.error||'Il server non ha restituito un task ID.');
        let result=null;
        for(let i=0;i<240;i++){
          setStatus('Creazione della base musicale… '+Math.min(99,Math.round((i+1)/240*100))+'%');
          await new Promise(resolve=>setTimeout(resolve,3000));
          const poll=await fetch(base+'/query_result',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task_id_list:[taskId]})});
          if(!poll.ok) throw new Error('Errore durante il controllo della generazione.');
          const pollJson=await poll.json();const item=pollJson.data?.[0];
          if(item?.status===2) throw new Error(item.error||'ACE-Step non è riuscito a generare il brano.');
          if(item?.status===1){let parsed=item.result;if(typeof parsed==='string'){try{parsed=JSON.parse(parsed);}catch(e){}}result=Array.isArray(parsed)?parsed[0]:parsed;break;}
        }
        if(!result?.file) throw new Error('La generazione sta impiegando troppo tempo. Controlla il server ACE-Step e riprova.');
        setGeneratedUrl(new URL(result.file,base).href);setGeneratedName('VOICE2HIT-'+Date.now()+'.mp3');setPhase('done');setStatus('Base musicale generata. Puoi ascoltarla e scaricarla qui.');
      }catch(e){setError((e.message||'Errore di generazione.')+' Se usi il sito pubblico, apri ACE-Step dal pulsante alternativo.');setPhase('ready');}
      return;
    }
    if(!file){setError('Prima registra o carica la tua voce.');return;}
    if(duration && duration<10){setError('La registrazione deve durare almeno 10 secondi.');return;}
    if(duration>360){setError('Il flusso web ACE Music può avere limiti di durata e caricamento: verifica quelli mostrati nell’account prima di inviare.');return;}
    const handoff=window.open('about:blank','_blank');
    setError(''); setPhase('uploading'); setStatus('Preparo il file audio in WAV…');
    try{
      const wav=await toWavFile(file);
      if(wav.size>100*1024*1024) throw new Error('Il WAV supera 100 MB. Prova una registrazione più breve.');
      const nextUrl=URL.createObjectURL(wav);
      setPreparedUrl(nextUrl);
      const link=document.createElement('a'); link.href=nextUrl; link.download='VOICE2HIT-voce.wav'; document.body.appendChild(link); link.click(); link.remove();
      const style=`${genre} ${mood.toLowerCase()}, ${prompt||'arrangiamento musicale completo, moderno e professionale'}. Usa la registrazione caricata come riferimento e mantieni la melodia e il testo originali.`;
      setStylePrompt(style); try{await navigator.clipboard.writeText(style);}catch(e){}
      if(handoff) handoff.location.href='https://acemusic.ai/ace-step/';
      setPhase('done'); setStatus('File WAV pronto. Caricalo su ACE Music, seleziona ACE-Step v1.5 XL e verifica se la modalità Cover/Edit accetta il tuo audio.');
    }catch(e){if(handoff) handoff.close();setError(e.message||'Non riesco a preparare il file audio.');setPhase('ready');}
  };
  const reset=()=>{setFile(null);setUrl('');setDuration(0);setAnalysis(null);setPreparedUrl('');setStylePrompt('');setGeneratedUrl('');setPhase('idle');setError('');setStatus('');};
  const busy=phase==='uploading';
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
      <div className="field-label">MOTORE MUSICALE</div><div className="chips"><button className={engine==='ace'?'chip selected':'chip'} onClick={()=>setEngine('ace')}>ACE-Step diretto</button><button className={engine==='heart'?'chip selected':'chip'} onClick={()=>setEngine('heart')}>ACE Music manuale</button></div>{engine==='ace'&&<><label className="field-label" htmlFor="apiBase">INDIRIZZO SERVER ACE-STEP</label><input id="apiBase" className="server-input" value={apiBase} onChange={e=>setApiBase(e.target.value)} placeholder="https://tuo-server-ace-step.example"/><p className="engine-help">Questa modalità funziona solo con un server ACE-Step 1.5 già installato e raggiungibile via HTTPS. Non inserire localhost se usi il sito online: serve l’indirizzo pubblico del server e il server deve autorizzare il dominio VOICE2HIT nelle impostazioni CORS.</p><a className="demo-link" href="https://huggingface.co/spaces/ACE-Step/Ace-Step-v1.5" target="_blank" rel="noreferrer">Prova la demo online di ACE-Step ↗</a></>}
      <div className="section-head"><div><span className="step">02</span><h2>Costruiamo il sound</h2></div><span className="hint">PERSONALIZZA IL BRANO</span></div>
      <label className="field-label">GENERE</label><div className="chips">{genres.map(g=><button key={g} className={genre===g?'chip selected':'chip'} onClick={()=>setGenre(g)}>{g}</button>)}</div>
      <label className="field-label">ATMOSFERA</label><div className="chips">{moods.map(m=><button key={m} className={mood===m?'chip selected':'chip'} onClick={()=>setMood(m)}>{m}</button>)}</div>
      <label className="field-label" htmlFor="idea">LA TUA IDEA <span className="optional">· FACOLTATIVO</span></label><textarea id="idea" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Es. Beat scuro e cinematografico, 808 profonde, piano malinconico, ritornello esplosivo…"/>

    </section>
    {error&&<div className="error"><X size={17}/>{error}</div>}
    <section className="create-area"><button className="create-btn" onClick={generate} disabled={busy||!file}>{busy?<><LoaderCircle className="spin"/> {status}</>:<><WandSparkles size={20}/> PREPARA LA MIA VOCE <span>↗</span></>}</button><p>{engine==='ace'?'Richiede un server ACE-Step 1.5 esterno, già configurato e raggiungibile.':'VOICE2HIT prepara il WAV; completa la generazione su ACE Music selezionando ACE-Step v1.5 XL. La generazione base è gratuita, ma il flusso manuale non è un collegamento automatico.'}</p></section>
    {busy&&<section className="progress-card"><div className="progress-top"><Disc3 className="spin"/><b>{status}</b></div><div className="progress-bar"><i/></div><small>Non chiudere questa pagina mentre preparo il tuo brano.</small></section>}
    {phase==='done'&&engine==='ace'&&generatedUrl&&<section className="result-card"><div className="result-title"><div className="result-icon"><Music2/></div><div><span>GENERAZIONE COMPLETATA</span><h2>La tua base è pronta.</h2></div></div><audio controls src={generatedUrl}/><a className="download-btn" href={generatedUrl} download={generatedName}><Download size={17}/> Scarica la base MP3</a><button className="again-btn" onClick={reset}><RefreshCw size={15}/> Crea un altro brano</button></section>}
    {phase==='done'&&engine==='heart'&&<section className="result-card"><div className="result-title"><div className="result-icon"><Music2/></div><div><span>FILE PRONTO</span><h2>La tua voce è pronta per ACE Music.</h2></div></div><p>Il WAV è stato scaricato sul telefono e ACE Music si è aperto in una nuova scheda. Carica il WAV e seleziona ACE-Step v1.5 XL. Se disponibile, usa Cover/Edit per seguire l’audio di riferimento. Lo stile qui sotto è stato copiato negli appunti: se necessario, copialo manualmente.</p>{stylePrompt&&<textarea readOnly value={stylePrompt} aria-label="Stile musicale da copiare su ACE Music"/>}{preparedUrl&&<a className="download-btn" href={preparedUrl} download="VOICE2HIT-voce.wav"><Download size={17}/> Scarica di nuovo il WAV</a>}<a className="download-btn" href="https://acemusic.ai/ace-step/" target="_blank" rel="noreferrer"><WandSparkles size={17}/> Apri ACE Music</a><button className="again-btn" onClick={reset}><RefreshCw size={15}/> Prepara un'altra voce</button></section>}
    <footer><span>VOICE2HIT</span><span>MAKE YOUR VOICE A HIT.</span></footer>
  </main>
}
createRoot(document.getElementById('root')).render(<App/>);