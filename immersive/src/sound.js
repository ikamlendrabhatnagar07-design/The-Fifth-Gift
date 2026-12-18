import * as THREE from 'three';

export function createSound(camera,scene) {
    const listener=new THREE.AudioListener();
    camera.add(listener);

    const distressFilter=listener.context.createBiquadFilter();

    distressFilter.type='lowpass';
    distressFilter.frequency.value=20000;
    distressFilter.Q.value=.45;

    listener.setFilter(distressFilter);

    const loader=new THREE.AudioLoader();
    const music=new THREE.Audio(listener);
    const fire=new THREE.PositionalAudio(listener);
    const wind=new THREE.PositionalAudio(listener);

    const fireSource=new THREE.Object3D();
    fireSource.position.set(0,0.8,-6);
    fireSource.add(fire);
    scene.add(fireSource);

    const windSource=new THREE.Object3D();
    windSource.position.set(5.8,2,0);
    windSource.add(wind);
    scene.add(windSource);

    const tracks=[
        [music,'bgm/christmas.mp3',0.22],
        [fire,'sfx/fireplace.mp3',0.65],
        [wind,'sfx/winter-wind.mp3',0.35]
    ];

    fire.setRefDistance(2);
    wind.setRefDistance(1.5);

    let started=false, memoryMix=1, cabinLevel=1;
    let distressed=false, amountNow=0, paused=false;
    const cue=createUneaseScore(listener);
    const scoreGain=listener.context.createGain();
    music.setFilter(scoreGain);

    const ctx=listener.context;

    const atticGain=ctx.createGain();
    atticGain.gain.value=0;
    atticGain.connect(listener.getInput());

    let atticSource=null;
    let atticMode=false;

    function createAtticScore(){

        const sr=22050;
        const duration=32;
        const buffer=ctx.createBuffer(
            1,sr*duration,sr
        );

        const data=buffer.getChannelData(0);

        for(let i=0;i<data.length;i++){

            const t=i/sr;
            const w=t*Math.PI*2;

            const swell=
                .65+.25*Math.sin(w/16);

            const drone=
                .085*Math.sin(w*55)
                +.042*Math.sin(w*82.5)
                +.022*Math.sin(w*58.25);

            const distant=
                .018*Math.sin(w*165+
                    .8*Math.sin(w/8));

            const tension=
                .012*Math.sin(w*174.625)
                *(.5+.5*Math.sin(w/32));

            const edge=Math.min(
                1,t/1.5,(duration-t)/1.5
            );

            data[i]=(drone*swell+
                distant+tension)*edge;
        }

        return buffer;
    }

    function setAtticMode(value){

        if(atticMode===value)return;

        atticMode=value;

        const now=ctx.currentTime;

        scoreGain.gain.setTargetAtTime(
            value || distressed ? 0 : 1,
            now,.7
        );

        if(value && !atticSource){

            atticSource=ctx.createBufferSource();
            atticSource.buffer=createAtticScore();
            atticSource.loop=true;
            atticSource.connect(atticGain);
            atticSource.start();
        }

        atticGain.gain.setTargetAtTime(
            value?.8:0,now,.8
        );
    }



    function start() {
        if(started)return;
        started=true;

        listener.context.resume();

        for(const [audio,path,volume] of tracks) {
            loader.load(
                '/assets/original/audio/'+path,
                buffer=>{
                    audio.setBuffer(buffer);
                    audio.setLoop(true);
                    audio.setVolume(audio === music ? volume * memoryMix : volume * cabinLevel);
                    audio.play();
                },
                undefined,
                error=>console.warn(path,error)
            );
        }
    }

    return {
        start,
        setAtticMode,

        pauseScore(value) {
            paused=value;
            cue(amountNow,paused);
        },
        setDistress(value){
            const amount=THREE.MathUtils.clamp(value,0,1);
            amountNow=amount;
            cue(amount,paused);
            if(distressed !== (amount>0)) {
                distressed=amount>0;
                scoreGain.gain.setTargetAtTime((distressed || atticMode)?0:1,listener.context.currentTime,distressed?.19:.65);
            }

            const frequency=20000*
                Math.pow(650/20000,amount);

            distressFilter.frequency.setTargetAtTime(
                frequency,
                listener.context.currentTime,
                .15
            );
        },

        setCabinLevel(value) {
            cabinLevel=value;
            for(const [track,,volume] of tracks) if(track!==music) track.setVolume(volume*value);
        },
        setMemoryMix(factor) {
        memoryMix = factor;
        if (music.buffer) music.setVolume(.22 * factor);
    }};
}

// Original D minor cue and two-part heartbeat. Generated once, no audio downloads.
function createUneaseScore(listener) {
    const ctx = listener.context;
    const sr = 22050, tau = 2 * Math.PI;
    const make = seconds => ctx.createBuffer(1, Math.round(seconds * sr), sr);
    const pad = make(24), pulse = make(.8);
    const a = pad.getChannelData(0), b = pulse.getChannelData(0);
    // A slow bowed fifth, with a close minor second in the upper voice.
    for (let i=0; i<a.length; i++) {
        const t=i/sr, w=t*tau, swell=.66-.24*Math.cos(w/8);
        a[i]=swell*(.075*Math.sin(73.4166666667*w+.22*Math.sin(w/6))
             +.043*Math.sin(110*w)+.026*Math.sin(146.875*w))
             +.013*(1-Math.cos(w/12))*Math.sin(155.5833333333*w);
    }
    for (const [start,hz] of [[0,293.66],[3,220],[6,349.23],[8,329.63],
                                [12,293.66],[16,233.08],[19,220],[21,277.18]]) {
        for(let i=0;i<sr*6;i++) {
            const t=i/sr, p=t*tau*hz;
            a[(start*sr+i)%a.length]+=.05*(1-Math.exp(-12*t))*Math.exp(-1.1*t)*
                (1-t/6)*(Math.sin(p)+.24*Math.sin(2.003*p)+.09*Math.sin(3.01*p));
        }
    }
    for (const [at,hz,g] of [[0,56,.28],[.195,76,.18]]) {
        for(let i=0;i<sr*.18;i++) {
            const t=i/sr, p=tau*(hz*t+.75*(1-Math.exp(-48*t)));
            b[Math.round(at*sr)+i]+=g*(1-Math.exp(-290*t))*Math.exp(-28*t)*
                (1-t/.18)*(Math.sin(p)+.34*Math.sin(2*p));
        }
    }
    const bus=ctx.createGain();
    bus.gain.value=0;
    bus.connect(listener.getInput());
    function loop(buffer) {
        const src=ctx.createBufferSource();
        src.buffer=buffer;
        src.loop=true;
        src.connect(bus);
        src.start();
        return src;
    }
    let bed,beat,last=-1;
    return (amount,paused) => {
        if(amount>0 && !beat) {
            bed=loop(pad);
            beat=loop(pulse);
        }
        if(!beat) return;
        const value=paused ? 0 : amount;
        if(value===last && amount>0) return;
        last=value;
        const now=ctx.currentTime;
        bus.gain.setTargetAtTime(value>0 ? .44+.46*value : 0,now,value>0?.25:.055);
        beat.playbackRate.setTargetAtTime(1+.55*value,now,.24);
        if(amount===0) {
            bed.stop(now+.45);
            beat.stop(now+.45);
            bed=beat=null;
        }
    };
}
