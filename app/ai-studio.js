/* JARVIS AI STUDIO — multimodal files, local library, analysis and free-tier generation launchers. */
(() => {
  'use strict';
  const $ = (s, r=document) => r.querySelector(s);
  const root = $('#aiStudio');
  if (!root) return;
  const input = $('#aiFiles');
  const list = $('#aiFileList');
  const status = $('#aiFileStatus');
  const prompt = $('#aiPrompt');
  const MAX_FILE = 250 * 1024 * 1024;
  const dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open('jarvis-ai-studio', 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('files')) req.result.createObjectStore('files', { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
  const db = async (mode, action) => {
    const d = await dbp;
    return new Promise((resolve, reject) => {
      const tx = d.transaction('files', mode), req = action(tx.objectStore('files'));
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
  };
  const toast = (s, bad=false) => { status.textContent=s; status.classList.toggle('error',bad); };
  const id = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2);
  const bytes = n => n < 1024*1024 ? (n/1024).toFixed(0)+' KB' : (n/1024/1024).toFixed(1)+' MB';
  const safe = s => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const readData = f => new Promise((resolve,reject) => { const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(f); });
  const ext = f => (f.name.split('.').pop() || '').toLowerCase();
  const isImage = f => f.type.startsWith('image/');
  const isVideo = f => f.type.startsWith('video/');
  const isAudio = f => f.type.startsWith('audio/');
  const isText = f => f.type.startsWith('text/') || /^(txt|md|csv|json|xml|html|js|ts|py|css|yaml|yml|log|sql)$/.test(ext(f));
  const isPdf = f => f.type === 'application/pdf' || ext(f)==='pdf';
  const models = {
    image: [['FLUX.1-schnell','https://huggingface.co/black-forest-labs/FLUX.1-schnell'],['Qwen-Image','https://huggingface.co/Qwen/Qwen-Image'],['Stable Diffusion 3.5','https://huggingface.co/stabilityai/stable-diffusion-3.5-large']],
    video: [['Wan 2.2','https://huggingface.co/Wan-AI'],['LTX-Video','https://github.com/Lightricks/LTX-Video'],['HunyuanVideo','https://github.com/Tencent-Hunyuan/HunyuanVideo']],
    audio: [['Whisper','https://github.com/openai/whisper'],['Kokoro TTS','https://huggingface.co/hexgrad/Kokoro-82M'],['Piper','https://github.com/rhasspy/piper']],
    3d: [['TripoSR','https://github.com/VAST-AI-Research/TripoSR'],['Stable Fast 3D','https://github.com/Stability-AI/stable-fast-3d']]
  };
  let active='image', selected=null, mediaRecorder=null, recording=[], micStream=null;
  async function render() {
    const files=await db('readonly', s=>s.getAll());
    list.replaceChildren();
    if (!files.length) { const p=document.createElement('p');p.className='ai-empty';p.textContent='No files yet. Upload images, videos, audio or documents to begin.';list.append(p);return; }
    files.sort((a,b)=>b.created-a.created).forEach(item=>{
      const card=document.createElement('article');card.className='ai-file-card'+(selected===item.id?' selected':'');
      const info=document.createElement('button');info.type='button';info.className='ai-file-info';
      const name=document.createElement('b');name.textContent=item.name;
      const meta=document.createElement('small');meta.textContent=(item.type||'Unknown file')+' · '+bytes(item.size);
      info.append(name,meta);info.onclick=()=>{selected=item.id;preview(item);render();};
      const actions=document.createElement('div');actions.className='ai-file-actions';
      const save=document.createElement('button');save.type='button';save.textContent='Download';save.onclick=()=>download(item);
      const del=document.createElement('button');del.type='button';del.textContent='Remove';del.onclick=async()=>{await db('readwrite',s=>s.delete(item.id));if(selected===item.id)selected=null;await render();$('#aiPreview').replaceChildren();};
      actions.append(save,del);card.append(info,actions);list.append(card);
    });
  }
  function download(item) { const u=URL.createObjectURL(item.blob),a=document.createElement('a');a.href=u;a.download=item.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000); }
  function preview(item) {
    const box=$('#aiPreview');box.replaceChildren();
    const title=document.createElement('b');title.textContent=item.name;box.append(title);
    const u=URL.createObjectURL(item.blob);let el;
    if(item.type.startsWith('image/')){el=document.createElement('img');el.alt=item.name;el.src=u;}
    else if(item.type.startsWith('video/')){el=document.createElement('video');el.controls=true;el.playsInline=true;el.src=u;}
    else if(item.type.startsWith('audio/')){el=document.createElement('audio');el.controls=true;el.src=u;}
    else if(item.type==='application/pdf'){el=document.createElement('iframe');el.title=item.name;el.src=u;}
    else {el=document.createElement('p');el.className='ai-preview-note';el.textContent='Ready to extract text and analyze.';}
    el.className='ai-preview-media';box.append(el);
    const sub=document.createElement('small');sub.textContent=bytes(item.size)+' · stored in this browser on this device';box.append(sub);
  }
  async function addFiles(files) {
    let ok=0;
    for(const f of files) {
      if(!f) continue;
      if(f.size>MAX_FILE){toast(f.name+' exceeds 250 MB. Choose a smaller file.',true);continue;}
      try { const item={id:id(),name:f.name,type:f.type||'application/octet-stream',size:f.size,created:Date.now(),blob:f};await db('readwrite',s=>s.put(item));selected=item.id;ok++; }
      catch(e){toast('Could not store '+f.name+': '+e.message,true);}
    }
    await render();
    if(selected){const item=await db('readonly',s=>s.get(selected));if(item)preview(item);}
    toast(ok ? ok+' file(s) added. Files stay in this browser until removed or cleared.' : 'No files added.',!ok);
  }
  root.querySelectorAll('[data-ai-category]').forEach(b=>b.addEventListener('click',()=>{
    active=b.dataset.aiCategory;root.querySelectorAll('[data-ai-category]').forEach(x=>x.classList.toggle('on',x===b));
    $('#aiGenTitle').textContent='Create '+active+' with open models';
    $('#aiModelLinks').replaceChildren();
    (models[active]||models.image).forEach(([name,url])=>{const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=name+' ↗';$('#aiModelLinks').append(a);});
  }));
  $('#aiUpload').onclick=()=>input.click();
  input.addEventListener('change',()=>{addFiles([...input.files]);input.value='';});
  const drop=$('#aiDrop');
  ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('drag');}));
  ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('drag');}));
  drop.addEventListener('drop',e=>addFiles([...e.dataTransfer.files]));
  $('#aiCamera').onclick=()=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.capture='environment';i.onchange=()=>addFiles([...i.files]);i.click();};
  $('#aiVideo').onclick=()=>{const i=document.createElement('input');i.type='file';i.accept='video/*';i.capture='environment';i.onchange=()=>addFiles([...i.files]);i.click();};
  $('#aiRecord').onclick=async()=>{
    try{
      if(mediaRecorder?.state==='recording'){mediaRecorder.stop();$('#aiRecord').textContent='Record audio';return;}
      micStream=await navigator.mediaDevices.getUserMedia({audio:true});recording=[];
      mediaRecorder=new MediaRecorder(micStream);mediaRecorder.ondataavailable=e=>{if(e.data.size)recording.push(e.data);};
      mediaRecorder.onstop=async()=>{const blob=new Blob(recording,{type:mediaRecorder.mimeType||'audio/webm'});await addFiles([new File([blob],'JARVIS-recording-'+new Date().toISOString().replace(/[:.]/g,'-')+'.webm',{type:blob.type})]);micStream?.getTracks().forEach(t=>t.stop());micStream=null;};
      mediaRecorder.start();$('#aiRecord').textContent='Stop recording';toast('Recording… tap Stop recording when finished.');
    }catch(e){toast('Microphone unavailable: '+e.message,true);}
  };
  async function textFromFile(f) {
    if(isText(f))return (await f.text()).slice(0,50000);
    if(isPdf(f)){
      const pdfjs=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
      const doc=await pdfjs.getDocument({data:await f.arrayBuffer()}).promise;let out='';
      for(let p=1;p<=Math.min(doc.numPages,40);p++){const page=await doc.getPage(p),c=await page.getTextContent();out+=c.items.map(x=>x.str).join(' ')+'\n';}
      return out.slice(0,50000);
    }
    if(ext(f)==='docx'){
      const m=await import('https://cdn.jsdelivr.net/npm/mammoth@1.9.0/+esm');const r=await m.extractRawText({arrayBuffer:await f.arrayBuffer()});return r.value.slice(0,50000);
    }
    if(['xlsx','xls'].includes(ext(f))){
      const x=await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm');const wb=x.read(await f.arrayBuffer(),{type:'array'});return wb.SheetNames.map(n=>'SHEET '+n+'\n'+x.utils.sheet_to_csv(wb.Sheets[n])).join('\n\n').slice(0,50000);
    }
    if(ext(f)==='pptx')return 'PowerPoint text extraction is not yet available in this browser build. Convert to PDF or upload slide images.';
    return '';
  }
  async function groqTranscribe(f) {
    const key=J.S.settings.key;if(!key)throw new Error('Add your free Groq API key in JARVIS Settings to transcribe audio.');
    if(f.size>25*1024*1024)throw new Error('Audio exceeds the 25 MB transcription limit. Compress or split it first.');
    const fd=new FormData();fd.append('file',f,f.name);fd.append('model','whisper-large-v3-turbo');fd.append('response_format','verbose_json');
    const lang=J.S.settings.lang;if(lang)fd.append('language',lang);
    const r=await fetch('https://api.groq.com/openai/v1/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+key},body:fd});
    if(!r.ok)throw new Error('Transcription failed ('+r.status+'): '+(await r.text()).slice(0,240));
    return (await r.json()).text||'';
  }
  async function analyze() {
    const item=selected?await db('readonly',s=>s.get(selected)):null;
    if(!item){toast('Select a file first.',true);return;}
    const f=item.blob;let answer='';
    try{
      toast('Preparing '+item.name+'…');
      if(isAudio(f)){answer=await groqTranscribe(f);}
      else if(isImage(f)){
        if(!J.groqRaw)throw new Error('AI brain is not ready.');
        const data=await readData(f);
        const r=await J.groqRaw({model:J.S.settings.visionModel||'qwen/qwen3.8-27b',max_completion_tokens:1200,messages:[{role:'user',content:[{type:'text',text:(prompt.value.trim()||'Describe this image in detail, read visible text and identify important objects.')},{type:'image_url',image_url:{url:data}}]}]});
        answer=r.choices?.[0]?.message?.content||'No analysis returned.';
      } else if(isVideo(f)){
        const u=URL.createObjectURL(f),v=document.createElement('video');v.src=u;v.muted=true;v.playsInline=true;
        await new Promise((resolve,reject)=>{v.onloadedmetadata=resolve;v.onerror=()=>reject(new Error('Could not read this video.'));});
        const duration=Math.min(v.duration||0,3600),times=[0,Math.max(0,duration*.33),Math.max(0,duration*.66),Math.max(0,duration-.2)].filter((x,i,a)=>a.indexOf(x)===i);
        const frames=[];
        for(const t of times){v.currentTime=t;await new Promise((resolve,reject)=>{v.onseeked=resolve;v.onerror=reject;});const c=document.createElement('canvas');c.width=Math.min(768,v.videoWidth);c.height=Math.round(v.videoHeight*c.width/v.videoWidth);c.getContext('2d').drawImage(v,0,0,c.width,c.height);frames.push(c.toDataURL('image/jpeg',.72));}
        URL.revokeObjectURL(u);
        const content=[{type:'text',text:(prompt.value.trim()||'Analyze this video. Describe the scene, actions, sequence, on-screen text and key moments.')}];
        frames.forEach((url,i)=>{content.push({type:'text',text:'Frame '+(i+1)});content.push({type:'image_url',image_url:{url}});});
        const r=await J.groqRaw({model:J.S.settings.visionModel||'qwen/qwen3.8-27b',max_completion_tokens:1400,messages:[{role:'user',content}]});
        answer=r.choices?.[0]?.message?.content||'No video analysis returned.';
      } else {
        const text=await textFromFile(f);if(!text)throw new Error('This file type can be previewed and stored, but its text format is not supported yet.');
        const ask=(prompt.value.trim()||'Summarize this file, explain its important details and identify useful actions.')+'\n\nFILE: '+f.name+'\n\n'+text;
        answer=await J.llmText(ask);
      }
      J.add('u','Analyze file: '+f.name+(prompt.value.trim()?' — '+prompt.value.trim():''));
      J.add('a',answer);J.say(answer);toast('Analysis complete. JARVIS has spoken the result.');
    }catch(e){toast(e.message||'Analysis failed.',true);}
  }
  $('#aiAnalyze').onclick=analyze;
  $('#aiClearFiles').onclick=async()=>{if(!confirm('Delete all files stored in this browser?'))return;await db('readwrite',s=>s.clear());selected=null;$('#aiPreview').replaceChildren();await render();toast('Local file library cleared.');};
  $('#aiCopyPrompt').onclick=async()=>{try{await navigator.clipboard.writeText(prompt.value);toast('Prompt copied.');}catch{toast('Clipboard unavailable.',true);}};
  $('#aiColab').onclick=()=>{const urls={image:'https://colab.research.google.com/#create=true',video:'https://colab.research.google.com/#create=true',audio:'https://colab.research.google.com/#create=true','3d':'https://colab.research.google.com/#create=true'};window.open(urls[active],'_blank','noopener');};
  $('#aiHf').onclick=()=>window.open('https://huggingface.co/spaces','_blank','noopener');
  $('#btnAIStudio').onclick=()=>{document.querySelectorAll('.sheet').forEach(x=>x.classList.remove('open'));document.querySelectorAll('.drawer').forEach(x=>x.classList.remove('open'));root.classList.add('open');};
  $('#aiStudioClose').onclick=()=>root.classList.remove('open');
  root.querySelectorAll('[data-ai-category]').forEach(b=>{if(b.dataset.aiCategory===active)b.click();});
  render().catch(e=>toast('File library unavailable: '+e.message,true));
})();