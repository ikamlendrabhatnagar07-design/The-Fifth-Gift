// Original Avani voice recordings: scoped by scene to distinguish repeated text.
const clips = import.meta.glob('./audio/voices/avani/*.wav', {eager:true, query:'?url', import:'default'});
const cues = {"dialogue": [["avani-01-01.wav", "It feels strange being here again."], ["avani-01-02.wav", "I'm okay. Just a little overwhelmed."], ["avani-01-03.wav", "I've missed this. All of us together."], ["avani-01-04.wav", "Wait... there are five presents."], ["avani-01-05.wav", "Who is this fifth gift for?"], ["avani-04-01.wav", "I'm tired. Maybe I should wash my face."], ["avani-04-02.wav", "Sorry, I was thinking about something. You scared me."], ["avani-04-03.wav", "By the way, where did you find that box with Tara's scarf and the photograph?"], ["avani-04-04.wav", "Wait, there's an attic in this house?"]], "scarf": [["avani-02-01.wav", "Kabir, look! Remember this scarf?"], ["avani-02-02.wav", "Hmm... he's acting a little strange. What's the matter with him?"]], "recovery": [["avani-02-03.wav", "I feel a little better now. I should probably go back downstairs."]], "celebration": [["avani-02-04.wav", "Yeah, a little. Thanks."], ["avani-02-05.wav", "Merry Christmas!"]], "cafe": [["avani-03-01.wav", "Tara… are you crying?"], ["avani-03-02.wav", "What happened?"], ["avani-03-03.wav", "Hey. Take your time. I’m right here."], ["avani-03-04.wav", "Could it have been someone from work?"], ["avani-03-05.wav", "Did he say her name?"], ["avani-03-06.wav", "If you need somewhere to stay, you can come to mine."], ["avani-03-07.wav", "Maybe it’s time to ask him, Tara."], ["avani-03-08.wav", "Give yourself a little time. You don’t have to decide today."], ["avani-03-09.wav", "Of course."], ["avani-pickup-cafe-return.wav", "Yeah… I think I will."]], "attic": [["avani-attic-01.wav", "Isha showed me this earlier. We were so happy back then."], ["avani-attic-02.wav", "She always remembered my birthday."], ["avani-attic-03.wav", "I wonder what used to be in here."], ["avani-attic-letter.wav", "A folded letter..."], ["avani-attic-04.wav", "Kabir loved Tara? How did I not know about this?"], ["avani-attic-05.wav", "Isha told me about the box. I was just looking through some old things."], ["avani-attic-06.wav", "Why?"], ["avani-attic-07.wav", "What was that?"], ["avani-attic-08.wav", "Wait... this is my old journal. What happened to it?"], ["avani-attic-09.wav", "Maybe this can tell me why I keep forgetting things. I should read it in my room."]], "journal": [["avani-05-01.wav", "Why was Tara avoiding me?"], ["avani-05-02.wav", "What did I do to her?"], ["avani-05-03.wav", "And why can't I remember any of this?"], ["avani-05-04.wav", "Who tried to burn this?"]], "argument": [["avani-06-01.wav", "What's going on down there?"], ["avani-06-02.wav", "What are they talking about?"], ["avani-06-03.wav", "What are you guys doing?"], ["avani-06-04.wav", "Kabir... did you love Tara?"], ["avani-06-05.wav", "Then why did she reject you?"], ["avani-06-06.wav", "Did you feel mad when she rejected you?"], ["avani-06-07.wav", "Did you hurt her?"]], "kabir": [["avani-07-01.wav", "Oh my God."], ["avani-07-02.wav", "Tara... please pick up."], ["avani-07-03.wav", "Pick up, please!"], ["avani-07-04.wav", "I need some fresh air."]], "dev": [["avani-08-01.wav", "Why did you yell at me that day?"], ["avani-08-02.wav", "You said it was all my fault. Why?"], ["avani-08-03.wav", "What are you talking about, Dev?"], ["avani-08-04.wav", "Please don't tell me you hurt Tara."], ["avani-08-05.wav", "This is all my fault..."], ["avani-08-06.wav", "Why did I do this? Why?!"], ["avani-08-07.wav", "I feel so sick..."]], "wedding": [["avani-09-01.wav", "It all started when Tara got married."], ["avani-09-02.wav", "Tara and I had been best friends since childhood."], ["avani-09-03.wav", "And then Dev came along. Everything changed."], ["avani-09-04.wav", "Even Kabir loved Tara, but she chose Dev."], ["avani-09-05.wav", "I tried talking her out of it. She wouldn't listen."]], "past": [["avani-10-01.wav", "Where... where am I?"], ["avani-10-02.wav", "Wait... is that me?"], ["avani-10-03.wav", "Christmas Eve... 2024?"], ["avani-10-04.wav", "Tara, remember when we used to spend Christmas together? Just us?"], ["avani-10-05.wav", "We should do that again sometime."], ["avani-10-06.wav", "I remember that feeling."], ["avani-10-07.wav", "I missed her."], ["avani-10-08.wav", "Ever since she got married, everything has changed."], ["avani-10-09.wav", "I wanted my Tara back. The way we used to be."], ["avani-10-10.wav", "And I knew she'd come back to me if things fall apart between them."], ["avani-10-11.wav", "So I called him."]], "affair": [["avani-11-01.wav", "Hey, Dev. Are you busy?"], ["avani-11-02.wav", "I would like that."], ["avani-11-03.wav", "The calls became longer. More frequent."], ["avani-11-04.wav", "Are you sure?"], ["avani-11-05.wav", "What happened?"], ["avani-11-06.wav", "Tara, maybe you're overthinking it."], ["avani-11-07.wav", "Maybe he had a meeting there."], ["avani-11-08.wav", "Did you see him with someone?"], ["avani-11-09.wav", "Have you spoken to him about it?"], ["avani-11-10.wav", "Hey, don't say that. I'm here for you, okay?"], ["avani-11-11.wav", "Me too, Tara. Me too."]], "confront": [["avani-12-01.wav", "Who could that be?"], ["avani-12-02.wav", "Tara?!"], ["avani-12-03.wav", "Oh my God, you’re here!"], ["avani-12-04.wav", "What happened?"], ["avani-12-05.wav", "Tara, I can explain."], ["avani-12-06.wav", "I never wanted Dev. I just wanted my best friend back."], ["avani-12-07.wav", "Please, Tara. Don’t let him get between us. We can go back to normal."], ["avani-12-08.wav", "Please, just listen to me."], ["avani-12-09.wav", "Please don’t leave me."], ["avani-12-10.wav", "Tara, please!"], ["avani-12-11.wav", "Don’t say that."], ["avani-12-12.wav", "No! You can’t just leave me!"], ["avani-12-13.wav", "Why are you doing this to me?!"], ["avani-12-14.wav", "I just wanted you to stay."], ["avani-13-01.wav", "Tara…?"], ["avani-13-02.wav", "I’m sorry… I’m so sorry."], ["avani-13-03.wav", "I love you. I really do."], ["avani-13-04.wav", "I’m so sorry, Tara."], ["avani-13-05.wav", "Tara… please."], ["avani-13-06.wav", "What have I done?"], ["avani-13-07.wav", "Kabir… what should we do?"], ["avani-13-08.wav", "I'll take care of her."], ["avani-13-09.wav", "I wrote down what happened."], ["avani-13-10.wav", "Kabir..."]], "breakdown": [["avani-14-01.wav", "Stupid brain... just remember!"], ["avani-14-02.wav", "Was I really that stupid?"], ["avani-14-03.wav", "Why did I do it?"], ["avani-14-04.wav", "She was my best friend..."], ["avani-14-05.wav", "How could I do that to her?"], ["avani-14-06.wav", "Tara... I'm so sorry."]], "final": [["avani-15-01.wav", "All this time, I wanted to know what happened to her."], ["avani-15-02.wav", "And now I wish I'd never remembered."], ["avani-15-03.wav", "I'm sorry, Tara."]], "gift": [["avani-pickup-scarf.wav", "Tara's scarf! I can't believe Isha found it!"]], "distress": [["avani-pickup-distress.wav", "I don't feel good."]]};
cues.reflection = [["avani-reflection-01.wav", "I never wanted Dev. I just wanted my Tara back."], ["avani-reflection-02.wav", "I wanted her all to myself."], ["avani-reflection-03.wav", "I thought it was love. But I was just obsessed with her."]];

const norm = s => String(s ?? '').normalize('NFKC').replace(/[’‘]/g,"'").replace(/…/g,'...').replace(/\s+/g,' ').trim().toLowerCase();
const lookup = {};
for (const [group, entries] of Object.entries(cues)) lookup[group] = Object.fromEntries(entries.map(([file,text])=>[norm(text),file]));
// The Fifth Gift | Avani playback clock v2
let fx = null;
const after = {
  'avani-pickup-distress.wav':'avani-sfx-anxious-breathing.wav',
  'avani-07-04.wav':'avani-sfx-panting.wav',
  'avani-attic-07.wav':'avani-sfx-gasp.wav',
  'avani-08-06.wav':'avani-sfx-quiet-sobbing.wav',
  'avani-14-06.wav':'avani-sfx-exhausted-breathing.wav'
};
function stopFx(){ if(fx){fx.pause();fx=null;} }

// Protect only this scene's advance. A silent or missing cue keeps its original pacing.
const seconds = {
    "avani-reflection-01.wav": 4.88499,
    "avani-reflection-02.wav": 3.18265,
    "avani-reflection-03.wav": 5.98921,
  "avani-01-01.wav": 3.87279,
  "avani-01-02.wav": 4.19485,
  "avani-01-03.wav": 5.16102,
  "avani-01-04.wav": 3.73476,
  "avani-01-05.wav": 3.32068,
  "avani-02-01.wav": 4.01082,
  "avani-02-02.wav": 6.90939,
  "avani-02-03.wav": 6.12723,
  "avani-02-04.wav": 5.20705,
  "avani-02-05.wav": 3.64274,
  "avani-03-01.wav": 3.87279,
  "avani-03-02.wav": 2.76857,
  "avani-03-03.wav": 8.01361,
  "avani-03-04.wav": 5.48308,
  "avani-03-05.wav": 3.09063,
  "avani-03-06.wav": 5.25306,
  "avani-03-07.wav": 5.39109,
  "avani-03-08.wav": 5.43707,
  "avani-03-09.wav": 2.86059,
  "avani-04-01.wav": 5.98921,
  "avani-04-02.wav": 6.03519,
  "avani-04-03.wav": 5.52912,
  "avani-04-04.wav": 4.60893,
  "avani-05-01.wav": 3.82678,
  "avani-05-02.wav": 2.76857,
  "avani-05-03.wav": 3.68875,
  "avani-05-04.wav": 4.51288,
  "avani-06-01.wav": 3.68875,
  "avani-06-02.wav": 3.04463,
  "avani-06-03.wav": 3.27467,
  "avani-06-04.wav": 4.01082,
  "avani-06-05.wav": 4.01989,
  "avani-06-06.wav": 4.79297,
  "avani-06-07.wav": 3.78077,
  "avani-07-01.wav": 4.24086,
  "avani-07-02.wav": 4.47091,
  "avani-07-03.wav": 4.34533,
  "avani-07-04.wav": 5.83605,
  "avani-08-01.wav": 4.0973,
  "avani-08-02.wav": 5.13456,
  "avani-08-03.wav": 4.01082,
  "avani-08-04.wav": 4.24086,
  "avani-08-05.wav": 4.0568,
  "avani-08-06.wav": 5.5102,
  "avani-08-07.wav": 4.4249,
  "avani-09-01.wav": 4.56293,
  "avani-09-02.wav": 5.20705,
  "avani-09-03.wav": 5.7098,
  "avani-09-04.wav": 5.29905,
  "avani-09-05.wav": 5.43707,
  "avani-10-01.wav": 3.59587,
  "avani-10-02.wav": 3.59673,
  "avani-10-03.wav": 5.11812,
  "avani-10-04.wav": 5.73211,
  "avani-10-05.wav": 3.04463,
  "avani-10-06.wav": 2.95261,
  "avani-10-07.wav": 2.9066,
  "avani-10-08.wav": 4.88499,
  "avani-10-09.wav": 4.931,
  "avani-10-10.wav": 5.16102,
  "avani-10-11.wav": 2.95261,
  "avani-11-01.wav": 5.34508,
  "avani-11-02.wav": 2.67655,
  "avani-11-03.wav": 4.51689,
  "avani-11-04.wav": 3.27467,
  "avani-11-05.wav": 3.04463,
  "avani-11-06.wav": 4.14884,
  "avani-11-07.wav": 4.56293,
  "avani-11-08.wav": 2.81458,
  "avani-11-09.wav": 3.45871,
  "avani-11-10.wav": 5.89717,
  "avani-11-11.wav": 3.96481,
  "avani-12-01.wav": 2.81458,
  "avani-12-02.wav": 3.25395,
  "avani-12-03.wav": 4.19132,
  "avani-12-04.wav": 2.99862,
  "avani-12-05.wav": 2.44651,
  "avani-12-06.wav": 7.23145,
  "avani-12-07.wav": 6.44034,
  "avani-12-08.wav": 3.79048,
  "avani-12-09.wav": 3.73476,
  "avani-12-10.wav": 3.38424,
  "avani-12-11.wav": 3.87279,
  "avani-12-12.wav": 4.0568,
  "avani-12-13.wav": 3.68875,
  "avani-12-14.wav": 5.29905,
  "avani-13-01.wav": 2.35449,
  "avani-13-02.wav": 4.4249,
  "avani-13-03.wav": 4.70095,
  "avani-13-04.wav": 4.19485,
  "avani-13-05.wav": 5.11501,
  "avani-13-06.wav": 5.43707,
  "avani-13-07.wav": 4.4249,
  "avani-13-08.wav": 3.09063,
  "avani-13-09.wav": 3.22866,
  "avani-13-10.wav": 2.44651,
  "avani-14-01.wav": 4.10283,
  "avani-14-02.wav": 3.45871,
  "avani-14-03.wav": 3.13664,
  "avani-14-04.wav": 4.60893,
  "avani-14-05.wav": 4.65494,
  "avani-14-06.wav": 5.06902,
  "avani-15-01.wav": 4.74696,
  "avani-15-02.wav": 4.97698,
  "avani-15-03.wav": 4.28687,
  "avani-attic-01.wav": 4.97698,
  "avani-attic-02.wav": 3.87279,
  "avani-attic-03.wav": 4.0568,
  "avani-attic-04.wav": 5.16102,
  "avani-attic-05.wav": 6.58732,
  "avani-attic-06.wav": 2.58454,
  "avani-attic-07.wav": 2.58454,
  "avani-attic-08.wav": 5.5751,
  "avani-attic-09.wav": 7.32966,
  "avani-attic-letter.wav": 4.0568,
  "avani-pickup-cafe-return.wav": 5.04485,
  "avani-pickup-distress.wav": 3.96481,
  "avani-pickup-scarf.wav": 5.39109,
  "avani-sfx-anxious-breathing.wav": 8.79592,
  "avani-sfx-exhausted-breathing.wav": 5.43039,
  "avani-sfx-gasp.wav": 1.42664,
  "avani-sfx-panting.wav": 16.01195,
  "avani-sfx-quiet-sobbing.wav": 8.61172,
  "confession-avani.wav": 6.58732,
  "hospital-avani-dev.wav": 1.66435,
  "hospital-avani-isha.wav": 1.94907,
  "hospital-avani-kabir.wav": 1.5737,
  "opening.wav": 34.46882,
  "silence-avani.wav": 11.09621
};
const tail = 180;
let current = null;
function stopVoice(group) {
    if (current && (!group || current.group===group)) current.close(false);
}
export function avaniBusy(group) {
    return current?.group===group;
}
export function stopAvani(group) { stopVoice(group); }
function path(file){return clips['./audio/voices/avani/'+file];}
function startFx(file){
    stopFx();
    const url=path(file);
    if(!url)return;
    fx=new Audio(url);fx.volume=.35;fx.play().catch(()=>{});
}
export function avaniPlay(group,file,voice,identity=group){
    stopVoice();
    stopFx();
    let watch, gap, last=0, finished=false;
    const cue={group,file,voice,identity,close};
    current=cue;
    function close(natural){
        if(finished)return;
        finished=true;
        clearTimeout(watch);
        clearTimeout(gap);
        voice.onended=voice.onerror=null;
        if(!natural)voice.pause();
        if(current!==cue)return;
        current=null;
        if(natural && after[file])startFx(after[file]);
    }
    function fail(reason){
        if(current!==cue || finished)return;
        console.warn('[Avani] Using subtitle timing for',file,reason);
        close(false);
    }
    function ended(){
        if(finished || cue.ended)return;
        clearTimeout(watch);
        cue.ended=true;
        gap=setTimeout(()=>close(true),tail);
    }
    function checkProgress(){
        if(finished || cue.ended)return;
        if(voice.ended){ended();return;}
        if(voice.currentTime<=last && !document.hidden){fail('no playback progress');return;}
        last=voice.currentTime;
        watch=setTimeout(checkProgress,6500);
    }
    voice.onended=ended;
    voice.onerror=()=>fail(voice.error || 'load error');
    watch=setTimeout(checkProgress,6500);
    try {voice.play()?.catch(fail);} catch(err){fail(err);}
    return cue;
}
export function avaniLine(group,speaker,text,identity=group) {
    const who=norm(speaker),phrase=norm(text);
    if(!phrase)return;
    if(who && !['avani','present avani','thought','everyone'].includes(who)){
        if(current?.identity===identity)stopVoice();
        stopFx();
        return;
    }
    const file=lookup[group]?.[phrase];
    if(!file)return;
    if(current?.identity===identity && current?.file===file)return current;
    const url=path(file);
    if(!url){console.warn('[Avani] Missing file',file);return;}
    const voice=new Audio(url);
    voice.volume=1.0;
    return avaniPlay(group,file,voice,identity);
}
// Cancellable for pause, re-entry and scene cleanup. Never advance a second time.
export function avaniAfter(group, minimumMs, done){
    let cancelled=false;
    function advance(){
        if(cancelled)return;
        if(avaniBusy(group)){timer=setTimeout(advance,30);return;}
        cancelled=true;
        done();
    }
    let timer=setTimeout(advance,minimumMs);
    return ()=>{cancelled=true;clearTimeout(timer);};
}
// Stretch a long spoken shot across its existing animation. Delay only the local
// cut if buffering, decoding or a slow frame postpones the real 'ended' event.
export function avaniStep(group,time,dt,ends){
    if(!avaniBusy(group) || dt<=0)return dt;
    const cue=current;
    const end=ends.find(x=>x>time);
    if(end===undefined)return dt;
    if(cue.edge!==end){
        cue.edge=end;
        cue.from=time;
    }
    const span=end-cue.from;
    const length=Number.isFinite(cue.voice.duration) && cue.voice.duration>0
      ? cue.voice.duration : seconds[cue.file] || 0;
    const speed=length>0 ? Math.min(1,span/(length+tail/1000)) : 1;
    return Math.min(dt*speed,Math.max(0,end-time-0.00001));
}
export function watchAvani(node,group) {
  if(!node)return;
  let previous='';
  const check=()=>{
    const raw=(node.hidden || node.style.display==='none' || node.isConnected===false)
      ? '' : (node.textContent?.trim()||'');
    if(raw===previous)return;
    previous=raw;
    if(!raw)return;
    const pref=raw.match(/^(Avani|Present Avani|Everyone|Dev|Kabir|Tara|Isha)\s*:\s*(.*)$/is);
    avaniLine(group,pref?.[1]||'',pref?.[2]||raw,node);
  };
  new MutationObserver(check).observe(node,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['hidden']});
}
window.addEventListener('pagehide',()=>{stopVoice();stopFx();});

const watchedOnce=new WeakSet();
export function watchAvaniOnce(node,group){if(node&&!watchedOnce.has(node)){watchedOnce.add(node);watchAvani(node,group);}}
