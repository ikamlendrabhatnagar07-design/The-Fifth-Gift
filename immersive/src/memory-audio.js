export function createMemoryAudio(){

    let ctx,master,ringGain,earGain,padGain;

    function start(){

        if(ctx)return;

        ctx=new AudioContext();

        master=ctx.createGain();
        master.gain.value=.45;
        master.connect(ctx.destination);

        function tone(frequency,type,gain){

            const osc=ctx.createOscillator();

            osc.type=type;
            osc.frequency.value=frequency;
            osc.connect(gain);
            osc.start();
        }

        function channel(){
            const g=ctx.createGain();
            g.gain.value=0;
            g.connect(master);
            return g;
        }

        ringGain=channel();
        earGain=channel();
        padGain=channel();

        tone(400,'sine',ringGain);
        tone(450,'sine',ringGain);

        tone(2850,'sine',earGain);

        for(const hz of [146.83,220,349.23]){
            tone(hz,'sine',padGain);
        }

        ctx.resume().catch(()=>{});
    }

    function level(g,value){
        if(g)g.gain.setTargetAtTime(
            value,ctx.currentTime,.10
        );
    }

    function update(t){

        if(!ctx)return;

        const age=t-18;

        const calling=age>=0&&(
            age<4 || (age>=5.5&&age<10)
        );

        const cycle=(age<4?age:age-5.5)%3;

        const ringing=calling&&(
            cycle<.4 ||
            (cycle>.6&&cycle<1)
        );

        level(ringGain,ringing?.075:0);


        let tinnitus=0;

        if(t>=14 && t<18){
            tinnitus=.012*((t-14)/4);
        }
        else if(t>=18 && t<28){
            tinnitus=.012+.006*((t-18)/10);
        }
        else if(t>=28 && t<34){
            tinnitus=.018+.008*((t-28)/6);
        }
        else if(t>=34){
            tinnitus=.026;
        }

        level(earGain,tinnitus);

        level(padGain,0);
    }

    function stop(){
        if(!ctx)return;

        const old=ctx;
        ctx=null;
        old.close().catch(()=>{});
    }

    return {start,update,stop};
}
