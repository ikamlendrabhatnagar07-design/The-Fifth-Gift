export function createHospitalEffects(context){

    let source=null;

    const gain=context.createGain();
    gain.gain.value=1;
    gain.connect(context.destination);

    return {
        async start(){

            if(context.state!=='running'){
                await context.resume();
            }

            const url=new URL(
                '../../web/assets/audio/sfx/hospital-awakening.mp3',
                import.meta.url
            ).href;

            const response=await fetch(url);

            if(!response.ok){
                throw new Error('Hospital soundtrack failed to load');
            }

            const buffer=await context.decodeAudioData(
                await response.arrayBuffer()
            );

            source=context.createBufferSource();
            source.buffer=buffer;
            source.connect(gain);

            const now=context.currentTime;

            gain.gain.setValueAtTime(1,now);
            gain.gain.setValueAtTime(1,now+20.6);
            gain.gain.linearRampToValueAtTime(0,now+21.4);

            source.start(now);
            source.stop(now+21.4);

            console.log('[Hospital Audio] Original MP3 restored');
            console.log('[Hospital Audio] Context:',context.state);
            console.log('[Hospital Audio] Duration:',buffer.duration);
        },

        stop(){
            try{source?.stop();}catch{}
        }
    };
}
