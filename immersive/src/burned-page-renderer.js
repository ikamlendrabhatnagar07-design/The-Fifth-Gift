export function renderBurnedPage(index, lines=[], photo=null) {
    const canvas=document.createElement('canvas');
    canvas.width=1200;
    canvas.height=1600;

    const c=canvas.getContext('2d');
    const W=canvas.width,H=canvas.height;

    let seed=(index+1)*7817;
    function rand(){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/4294967296;
    }

    function outline(){
        const p=new Path2D();

        for(let i=0;i<480;i++){
            const a=i/480*Math.PI*2;
            const x=Math.cos(a),y=Math.sin(a);
            const r=1/Math.max(Math.abs(x),Math.abs(y));

            const notch=Math.pow(
                Math.max(0,Math.cos(a-index*1.37)),18
            );

            const damage=.96-notch*.34
                -rand()*.016
                -Math.sin(a*37)*.009;

            const px=W/2+x*r*(W/2-35)*damage;
            const py=H/2+y*r*(H/2-35)*damage;

            if(i===0)p.moveTo(px,py);
            else p.lineTo(px,py);
        }

        p.closePath();
        return p;
    }

    const edge=outline();

    c.save();
    c.clip(edge);

    const paper=c.createLinearGradient(0,0,W,H);
    paper.addColorStop(0,'#c5ad83');
    paper.addColorStop(.42,'#dfcca4');
    paper.addColorStop(.75,'#bba17a');
    paper.addColorStop(1,'#8c6b49');

    c.fillStyle=paper;
    c.fillRect(0,0,W,H);

    // Fine paper fibres and surface grain.
    for(let i=0;i<95000;i++){
        c.fillStyle=rand()>.5
            ? 'rgba(45,28,15,.09)'
            : 'rgba(255,238,201,.13)';

        c.fillRect(rand()*W,rand()*H,
            .5+rand()*3,1+rand()*6);
    }

    // Faded notebook ruling.
    c.strokeStyle='rgba(87,89,80,.17)';
    c.lineWidth=1.6;

    for(let y=220;y<H-100;y+=85){
        c.beginPath();
        c.moveTo(100,y);
        c.lineTo(W-100,y);
        c.stroke();
    }

    // Creases and raised paper fibres.
    for(let i=0;i<13;i++){
        const x=rand()*W,y=rand()*H;
        const dx=(rand()-.5)*450;
        const dy=(rand()-.5)*600;

        c.strokeStyle='rgba(60,39,22,.14)';
        c.lineWidth=2;
        c.beginPath();
        c.moveTo(x,y);
        c.lineTo(x+dx,y+dy);
        c.stroke();

        c.strokeStyle='rgba(255,232,188,.22)';
        c.beginPath();
        c.moveTo(x+3,y);
        c.lineTo(x+dx+3,y+dy);
        c.stroke();
    }

    // Original diary handwriting.
    c.textAlign='left';
    c.textBaseline='middle';

    lines.forEach((line,i)=>{
        c.save();
        c.translate(170,240+i*145);
        c.rotate((rand()-.5)*.035);
        c.font=i===0
            ? 'italic 48px Georgia'
            : '54px "Segoe Print","Bradley Hand",cursive';

        c.fillStyle='rgba(43,29,21,.86)';
        c.fillText(line,0,0,860);
        c.restore();
    });

    // Optional original photograph.
    if(photo && photo.complete && photo.naturalWidth){
        c.save();
        c.translate(W*.5,H*.49);
        c.rotate(-.065+index*.012);

        const pw=790,ph=650;

        c.shadowColor='rgba(30,18,8,.65)';
        c.shadowBlur=24;
        c.shadowOffsetY=12;

        c.fillStyle='#b9a78a';
        c.fillRect(-pw/2,-ph/2,pw,ph);

        c.shadowBlur=0;
        c.shadowOffsetY=0;

        c.filter='sepia(.45) saturate(.55) contrast(.87)';
        c.drawImage(photo,-pw/2+22,-ph/2+22,
            pw-44,ph-70);
        c.filter='none';

        for(let j=0;j<12;j++){
            const x=(rand()-.5)*pw;
            const y=(rand()-.5)*ph;
            const r=30+rand()*130;
            const g=c.createRadialGradient(x,y,0,x,y,r);

            g.addColorStop(0,'rgba(24,13,7,.65)');
            g.addColorStop(.5,'rgba(87,39,15,.35)');
            g.addColorStop(1,'rgba(87,39,15,0)');

            c.fillStyle=g;
            c.fillRect(x-r,y-r,r*2,r*2);
        }
        c.restore();
    }

    // Smoke deposits.
    for(let i=0;i<22;i++){
        const x=rand()*W,y=rand()*H;
        const r=65+rand()*230;
        const g=c.createRadialGradient(x,y,0,x,y,r);

        g.addColorStop(0,'rgba(48,28,15,.25)');
        g.addColorStop(1,'rgba(48,28,15,0)');

        c.fillStyle=g;
        c.fillRect(x-r,y-r,r*2,r*2);
    }

    // Layered heat damage along the silhouette.
    for(const [width,color] of [
        [145,'rgba(109,60,25,.13)'],
        [94,'rgba(101,49,20,.22)'],
        [55,'rgba(64,31,15,.45)'],
        [27,'#39251a'],
        [12,'#211713'],
        [4,'#0e0b09']
    ]){
        c.strokeStyle=color;
        c.lineWidth=width;
        c.lineJoin='round';
        c.stroke(edge);
    }

    // Actual transparent burnt holes.
    for(let j=0;j<2;j++){
        const x=j===0?W*.83:W*.13;
        const y=H*(.24+rand()*.52);
        const r=30+rand()*60;
        const hole=new Path2D();

        for(let i=0;i<90;i++){
            const a=i/90*Math.PI*2;
            const d=r*(.75+rand()*.35);

            const px=x+Math.cos(a)*d;
            const py=y+Math.sin(a)*d*.8;

            if(i===0)hole.moveTo(px,py);
            else hole.lineTo(px,py);
        }
        hole.closePath();

        c.strokeStyle='rgba(111,53,19,.45)';
        c.lineWidth=40;
        c.stroke(hole);

        c.strokeStyle='#2c1c12';
        c.lineWidth=15;
        c.stroke(hole);

        c.save();
        c.globalCompositeOperation='destination-out';
        c.fill(hole);
        c.restore();
    }

    c.restore();
    return canvas;
}
