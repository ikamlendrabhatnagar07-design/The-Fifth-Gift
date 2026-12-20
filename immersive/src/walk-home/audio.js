import isha from './scene/isha.mp3?url';
import wind from './scene/winter-wind.mp3?url';
import music from './scene/music.mp3?url';
import laugh from './scene/childhood-laugh.mp3?url';
import tara from '../audio/voices/tara/tara-walk-behind.mp3?url';
import kabir from './scene/return-voice.mp3?url';

// Decode only local assets. The Web Audio clock pauses with pointer lock.
export function createWalkAudio(){
    let ctx,vol,playing=false,muted=false;
    const buffers={},tracks=new Map(),files={isha,wind,music,laugh,tara,kabir};
    function prime(){
        if(!window.AudioContext)return;
        if(!ctx){
            ctx=new AudioContext();vol=ctx.createGain();vol.connect(ctx.destination);
            for(const [name,url] of Object.entries(files))
                buffers[name]=fetch(url).then(r=>r.arrayBuffer()).then(d=>ctx.decodeAudioData(d)).catch(()=>null);
            for(const key of ['wood','snow']){
                const clip=ctx.createBuffer(1,6300,24000),d=clip.getChannelData(0);let n=0;
                for(let j=0;j<d.length;j++){
                    const t=j/24000,x=Math.random()*2-1;n+=.19*(x-n);
                    const f=key==='wood'?144:68;
                    const thud=.38*Math.sin(t*6.28*f)*Math.exp(-42*t);
                    const scuff=key==='wood'?n*.22:(.9*n+x*.12)*(.25+.75*Math.random());
                    d[j]=Math.min(1,j/104)*(thud+scuff*(Math.exp(-20*t)+.42*Math.exp(-36*Math.abs(t-.08))));
                }
                buffers[key]=clip;
            }
        }
        if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }
    function gain(level){
        if(ctx)vol.gain.setTargetAtTime(muted?0:level,ctx.currentTime,.025);
    }
    async function play(name,amount,loop=false,rate=1,offset=0,panning=0){
        if(!ctx||!playing)return;
        const key=(name==='snow'||name==='wood')?Symbol():name;
        const marker={};tracks.set(key,marker);
        const buf=await buffers[name];
        if(!buf||!playing||tracks.get(key)!==marker)return;
        const src=ctx.createBufferSource(),amp=ctx.createGain();
        src.buffer=buf;src.loop=loop;src.playbackRate.value=rate;src.connect(amp);
        amp.gain.value=['isha','kabir'].includes(name)?0:amount;
        if(panning&&ctx.createStereoPanner){const pan=ctx.createStereoPanner();pan.pan.value=panning;amp.connect(pan);pan.connect(vol)}
        else amp.connect(vol);
        tracks.set(key,{src,amp});
        src.onended=()=>{if(tracks.get(key)?.src===src)tracks.delete(key)};
        src.start(0,offset);
    }
    function stop(){
        for(const {src} of tracks.values())if(src)src.stop();
        tracks.clear();playing=false;
    }
    function stopLine(name){
        const track=tracks.get(name);
        tracks.delete(name);
        track?.src?.stop();
    }
    return {prime,play,stop,stopLine,
        start(){stop();prime();playing=true;gain(1);play('isha',.89)},
        get muted(){return muted},
        mute(){muted=!muted;gain(1)},
        pause(){if(ctx)ctx.suspend().catch(()=>{})},resume(){if(ctx)ctx.resume().catch(()=>{})},
        level(name,amount){if(['isha','kabir'].includes(name))amount=0;const amp=tracks.get(name)?.amp;if(amp)amp.gain.setTargetAtTime(amount,ctx.currentTime,.072)},
        step(i,wood){play(wood?'wood':'snow',i?.38:.30,false,(i?1:.94)+.07*Math.random(),0,i?.25:-.34)}
    };
}
