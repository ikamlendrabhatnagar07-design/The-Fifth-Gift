export function createHospitalAudio(ctx){

    const bus=ctx.createGain();
    const filter=ctx.createBiquadFilter();

    filter.type='lowpass';
    filter.frequency.value=280;
    bus.gain.value=.65;

    bus.connect(filter);
    filter.connect(ctx.destination);

    

    const voices=import.meta.glob(
        './audio/hospital-*.m4a',
        {eager:true,query:'?url',import:'default'}
    );

    async function voice(name,at){
        const avaniHospital=import.meta.glob('./audio/voices/avani/hospital-*.wav',{eager:true,query:'?url',import:'default'});
        const path=avaniHospital['./audio/voices/avani/hospital-'+name.toLowerCase()+'.wav'] || voices[
            './audio/hospital-'+name.toLowerCase()+'.m4a'
        ];

        if(!path){
            console.warn('Missing hospital voice:',name);
            return;
        }

        try{
            const response=await fetch(path);
            const decoded=await ctx.decodeAudioData(
                await response.arrayBuffer()
            );

            const speech=ctx.createBufferSource();
            speech.buffer=decoded;

            const gain=ctx.createGain();
            gain.gain.value=.75;

            const pan=ctx.createStereoPanner();
            pan.pan.value={
                Dev:-.55,Kabir:0,Isha:.55,"Avani-Dev":0,"Avani-Kabir":0,"Avani-Isha":0,"Isha-Rest":.55
            }[name];

            speech.connect(gain);
            gain.connect(pan);
            pan.connect(bus);

            speech.start(Math.max(
                ctx.currentTime,at
            ));
        }catch(error){
            console.warn(error);
        }
    }

    return {
        start(){
            const now=ctx.currentTime;

            

bus.gain.setValueAtTime(.65,now);
bus.gain.setValueAtTime(.65,now+20.6);
bus.gain.linearRampToValueAtTime(0,now+21.4);

filter.frequency.setValueAtTime(14000,now+20.6);
filter.frequency.exponentialRampToValueAtTime(220,now+21.4);

            filter.frequency.setValueAtTime(280,now);
            filter.frequency.exponentialRampToValueAtTime(
                14000,now+6
            );

            
            voice('Dev',now+11.4);
            
            voice('Avani-Dev',now+14.6);
            voice('Avani-Kabir',now+16);
            voice('Avani-Isha',now+17.4);
            voice('Isha-Rest',now+19);
        }
    };
}





