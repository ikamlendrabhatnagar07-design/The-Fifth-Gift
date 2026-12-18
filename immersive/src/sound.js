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

    let started=false, memoryMix=1;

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
                    audio.setVolume(audio === music ? volume * memoryMix : volume);
                    audio.play();
                },
                undefined,
                error=>console.warn(path,error)
            );
        }
    }

    return {
        start,

        setDistress(value){
            const amount=THREE.MathUtils.clamp(value,0,1);

            const frequency=20000*
                Math.pow(650/20000,amount);

            distressFilter.frequency.setTargetAtTime(
                frequency,
                listener.context.currentTime,
                .15
            );
        },

        setMemoryMix(factor) {
        memoryMix = factor;
        if (music.buffer) music.setVolume(.22 * factor);
    }};
}
