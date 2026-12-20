import * as THREE from 'three';
export const HOSPITAL_AUDIO_CONFIG={
    heartbeat:true,
    monitor:true,
    voices:true,
    underwaterFilter:true,
    heartbeatPulse:true,
    roomTone:true,
    ivDrip:true,
    corridorMurmur:true,
    winterWind:true,
    bedroomRoomTone:true,
    debug:true,

    heartbeatBPM:72,
    masterVolume:.85,
    heartbeatVolume:.65,
    monitorVolume:.19,
    voiceVolume:.85,
    roomToneVolume:.025,
    ivDripVolume:.035,
    corridorVolume:.012,
    windVolume:.12,
    bedroomToneVolume:.018
};

const C=HOSPITAL_AUDIO_CONFIG;

let context=null;
let loading=null;
let buffers=null;
let debugInstalled=false;

const voiceFiles={
    "Avani-Dev": new URL("./audio/voices/avani/hospital-avani-dev.wav",import.meta.url).href,
    "Avani-Kabir": new URL("./audio/voices/avani/hospital-avani-kabir.wav",import.meta.url).href,
    "Avani-Isha": new URL("./audio/voices/avani/hospital-avani-isha.wav",import.meta.url).href,
};

const windURL=new URL(
    '../../web/assets/audio/sfx/winter-wind.mp3',
    import.meta.url
).href;

const dialogue=[
    ['Dev',11.4,12.8,-.35],
    ['Avani-Dev',14.6,15.5,0],
    ['Avani-Kabir',16,16.9,0],
    ['Avani-Isha',17.4,18.3,0],
    ['Isha-Rest',19,20.6,.35]
];

function log(...args){
    if(C.debug)console.log('[Hospital Audio]',...args);
}

function getContext(){
    if(!context || context.state==='closed'){
        context=THREE.AudioContext.getContext();
        loading=null;
        buffers=null;
    }

    return context;
}

export async function unlockHospitalSound(){
    const ctx=getContext();

    log('Before resume:',ctx.state);

    await ctx.resume();

    log('After resume:',ctx.state);

    return ctx;
}

async function decode(ctx,url,name){
    if(!url){
        console.warn('[Hospital Audio] Missing asset:',name);
        return null;
    }

    try{
        const response=await fetch(url);

        if(!response.ok){
            throw new Error('HTTP '+response.status);
        }

        const buffer=await ctx.decodeAudioData(
            await response.arrayBuffer()
        );

        log('Loaded:',name,'Duration:',buffer.duration);

        return buffer;

    }catch(error){
        console.error('[Hospital Audio] Load failed:',name,error);
        return null;
    }
}

function generate(ctx,name,duration,fn){

    const rate=ctx.sampleRate;

    const buffer=ctx.createBuffer(
        1,Math.ceil(duration*rate),rate
    );

    const data=buffer.getChannelData(0);

    for(let i=0;i<data.length;i++){
        data[i]=fn(i/rate,i);
    }

    log('Generated:',name,'Duration:',duration);

    return buffer;
}

function envelope(t,duration,attack=.015,release=.06){

    if(t<0 || t>=duration)return 0;

    return Math.min(
        1,t/attack,(duration-t)/release
    );
}

function heartbeatBuffer(ctx){

    return generate(ctx,'Heartbeat',.48,t=>{

        function thump(x,f,d){

            if(x<0 || x>=d)return 0;

            return (
                Math.sin(2*Math.PI*f*x)*.7+
                Math.sin(2*Math.PI*f*2*x)*.22
            )*
            Math.exp(-x*16)*
            envelope(x,d,.012,.04);
        }

        return thump(t,65,.18)*.85+
            thump(t-.19,52,.17)*.55;
    });
}

function monitorBuffer(ctx){

    return generate(ctx,'Monitor',.17,t=>
        Math.sin(2*Math.PI*1050*t)*
        envelope(t,.17,.012,.065)
    );
}

function noiseBuffer(ctx,name,duration,smoothing){

    let previous=0;

    return generate(ctx,name,duration,t=>{

        previous=
            previous*smoothing+
            (Math.random()*2-1)*(1-smoothing);

        return previous*
            envelope(t,duration,.15,.15);
    });
}

export async function preloadHospitalSound(){

    const ctx=getContext();

    if(loading)return loading;

    loading=(async()=>{

        const result={};

        result.originalHospital=await decode(
    ctx,
    new URL(
        '../../web/assets/audio/sfx/hospital-awakening.mp3',
        import.meta.url
    ).href,
    'Original hospital soundtrack'
);

result.heartbeat=heartbeatBuffer(ctx);
        result.monitor=monitorBuffer(ctx);

        result.room=noiseBuffer(
            ctx,'Room tone',5,.96
        );

        result.corridor=noiseBuffer(
            ctx,'Distant corridor',4,.985
        );

        result.drip=generate(
            ctx,'IV drip',.16,t=>
                Math.sin(
                    2*Math.PI*(950*t-1600*t*t)
                )*
                Math.exp(-t*35)*
                envelope(t,.16,.004,.04)
        );

        await Promise.all([

            ...dialogue.map(async([name])=>{

                const url=voiceFiles[name];
                result[name]=url ? await decode(ctx,url,name) : null;
            }),

            (async()=>{
                result.wind=await decode(
                    ctx,windURL,'Winter wind'
                );
            })()
        ]);

        buffers=result;

        log('Preloading complete');

        return result;

    })();

    return loading;
}

export async function startHospitalSound(){

    const ctx=await unlockHospitalSound();

    const b=await preloadHospitalSound();

    const start=ctx.currentTime+.12;
    // Resolve the real schedule after decoding. Warp only voiced intervals.
    // Existing camera cues, eye animation and subtitle markers share this clock.
    let extra=0;
    const schedule=dialogue.map(([name,at,end,pan])=>{
        const basic=end-at;
        const duration=Math.max(basic,C.voices ? (b[name]?.duration||0) : 0);
        const from=at+extra;
        extra+=duration-basic;
        return {name,at,end,pan,from,duration};
    });
    function sceneTime(real){
        let offset=0;
        for(const s of schedule){
            if(real<s.from)break;
            if(real<s.from+s.duration)
                return s.at+(real-s.from)*(s.end-s.at)/s.duration;
            offset+=s.duration-(s.end-s.at);
        }
        return real-offset;
    }

    const master=ctx.createGain();

    master.gain.value=C.masterVolume;
    master.connect(ctx.destination);

    const medical=ctx.createGain();

    medical.gain.setValueAtTime(1,start);
    medical.gain.setValueAtTime(1,start+20.6+extra);
    medical.gain.linearRampToValueAtTime(
        0,start+21.4+extra
    );

    medical.connect(master);

    const filter=ctx.createBiquadFilter();

    filter.type='lowpass';
    filter.Q.value=.2;

    filter.frequency.setValueAtTime(
        C.underwaterFilter?280:14000,start
    );

    filter.frequency.exponentialRampToValueAtTime(
        14000,start+6
    );

    filter.connect(medical);

    const sources=[];

    function play(
        name,buffer,at,duration,volume,
        destination=filter,pan=0,loop=false
    ){

        if(!buffer || volume<=0 || duration<=0)return;

        const source=ctx.createBufferSource();

        source.buffer=buffer;
        source.loop=loop;

        const gain=ctx.createGain();
        const stereo=ctx.createStereoPanner();

        stereo.pan.value=pan;

        source.connect(gain);
        gain.connect(stereo);
        stereo.connect(destination);

        const when=start+at;

        const length=loop
            ?duration
            :Math.min(duration,buffer.duration);

        const fade=Math.min(.035,length/3);

        gain.gain.setValueAtTime(0,when);

        gain.gain.linearRampToValueAtTime(
            volume,when+fade
        );

        gain.gain.setValueAtTime(
            volume,when+length-fade
        );

        gain.gain.linearRampToValueAtTime(
            0,when+length
        );

        source.start(when);
        source.stop(when+length);

        sources.push(source);

        source.onended=()=>{
            source.disconnect();
            gain.disconnect();
            stereo.disconnect();
        };

        log(
            'Scheduled:',name,
            'Timeline:',at.toFixed(3),
            'Audio clock:',when.toFixed(3),
            'Gain:',volume
        );
    }

    const interval=60/C.heartbeatBPM;

    if(C.heartbeat || C.monitor){
        if(!b.originalHospital){
            console.error('[Hospital Audio] Original soundtrack unavailable');
        }else{
            play(
                'Original hospital soundtrack',
                b.originalHospital,
                0,21.4+extra,1,medical,0,true
            );
        }
    }

    if(C.roomTone){

        play(
            'Hospital room',b.room,0,21.4+extra,
            C.roomToneVolume,filter,0,true
        );
    }

    if(C.ivDrip){

        for(let t=3.1;t<20+extra;t+=2.7){

            play(
                'IV drip',b.drip,t,.16,
                C.ivDripVolume,filter,-.4
            );
        }
    }

    if(C.corridorMurmur){

        play(
            'Corridor ambience',b.corridor,2,18.6+extra,
            C.corridorVolume,filter,.55,true
        );
    }

    if(C.voices){

        for(const {name,from,duration,pan} of schedule){

            play(
                name,b[name],from,duration,
                C.voiceVolume,filter,pan
            );
        }
    }

    if(C.winterWind){

        play(
            'Winter wind',b.wind,21.7+extra,.9,
            C.windVolume,master,0,true
        );
    }

    if(C.bedroomRoomTone){

        play(
            'Cold bedroom tone',b.room,21.7+extra,.9,
            C.bedroomToneVolume,master,0,true
        );
    }

    log(
        'Timeline scheduled',
        'Context:',ctx.state,
        'Master gain:',master.gain.value
    );

    let stopped=false;

    function stop(){

        if(stopped)return;
        stopped=true;

        const now=ctx.currentTime;

        master.gain.cancelScheduledValues(now);

        master.gain.setTargetAtTime(
            0,now,.015
        );

        for(const source of sources){
            try{source.stop(now+.08);}catch{}
        }

        setTimeout(()=>{
            master.disconnect();
            medical.disconnect();
            filter.disconnect();
        },120);
    }

    return {
        elapsed:()=>sceneTime(ctx.currentTime-start),
        stop,
        context:ctx
    };
}

export function installHospitalSoundDebug(){

    if(debugInstalled)return;
    debugInstalled=true;

    window.addEventListener('keydown',async event=>{

        if(event.code!=='KeyM' || event.repeat)return;

        try{

            const ctx=await unlockHospitalSound();

            const b=await preloadHospitalSound();

            const start=ctx.currentTime+.05;

            for(let i=0;i<3;i++){

                for(const [name,buffer,volume,offset] of [
                    ['Heartbeat',b.heartbeat,.7,0],
                    ['Monitor',b.monitor,.22,.48]
                ]){

                    const source=ctx.createBufferSource();
                    const gain=ctx.createGain();

                    source.buffer=buffer;

                    gain.gain.value=volume;

                    source.connect(gain);
                    gain.connect(ctx.destination);

                    source.start(start+i*.8333+offset);

                    source.onended=()=>{
                        source.disconnect();
                        gain.disconnect();
                    };

                    log('Debug:',name,'Gain:',volume);
                }
            }

        }catch(error){

            console.error(
                '[Hospital Audio] Debug failed',error
            );
        }
    });
}

// Unlock during a genuine game interaction, before
// the integrated hospital cinematic is reached.
function unlockFromGesture(){

    unlockHospitalSound().catch(console.error);
}

window.addEventListener(
    'pointerdown',unlockFromGesture,{once:true}
);

window.addEventListener(
    'keydown',unlockFromGesture,{once:true}
);

installHospitalSoundDebug();
