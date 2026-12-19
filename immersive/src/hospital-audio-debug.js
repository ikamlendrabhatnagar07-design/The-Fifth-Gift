export function installHospitalAudioDebug(){

    if(!import.meta.env.DEV)return;

    let testing=false;

    window.addEventListener('keydown',async event=>{

        if(event.code!=='KeyM' || event.repeat || testing){
            return;
        }

        testing=true;

        const ctx=new AudioContext();

        try{

            await ctx.resume();

            console.log(
                '[Audio Test] Context:',ctx.state
            );

            const master=ctx.createGain();

            master.gain.value=.7;
            master.connect(ctx.destination);

            function play(at,hz,duration,volume){

                const oscillator=ctx.createOscillator();
                const gain=ctx.createGain();

                oscillator.frequency.value=hz;

                gain.gain.setValueAtTime(.0001,at);

                gain.gain.exponentialRampToValueAtTime(
                    volume,at+.015
                );

                gain.gain.exponentialRampToValueAtTime(
                    .0001,at+duration
                );

                oscillator.connect(gain);
                gain.connect(master);

                oscillator.start(at);
                oscillator.stop(at+duration+.02);
            }

            const now=ctx.currentTime+.05;

            console.log('[Audio Test] Heartbeat test');

            for(let i=0;i<3;i++){

                const t=now+i*.833;

                play(t,65,.19,.45);
                play(t+.21,55,.16,.30);
                play(t,125,.11,.10);
            }

            console.log('[Audio Test] Monitor beep test');

            for(let i=0;i<3;i++){
                play(now+3+i*.833,920,.115,.20);
            }

            setTimeout(async()=>{
                await ctx.close();
                testing=false;

                console.log('[Audio Test] Complete');
            },5800);

        }catch(error){

            console.error('[Audio Test] Failed:',error);

            await ctx.close();
            testing=false;
        }
    });

    console.log('[Hospital Audio] Press M to test sounds');
}
