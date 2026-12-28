(() => {
  const root=document.documentElement;
  const stage=document.querySelector('.stage'),journey=stage.parentElement;
  const opening=document.querySelector('.opening'),art=document.querySelector('.art');
  const title=opening.querySelector('h1'),bio=document.querySelector('.bio');
  const hints=opening.querySelectorAll('.signature,.scroll,.controls');
  const articles=[...document.querySelectorAll('.row article')];
  const canvas=document.getElementById('flight'),ctx=canvas.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.max(0,Math.min(x,1));
  function ease(a,b,x){
    const t=clamp((x-a)/(b-a));
    return t*t*(3-2*t);
  }
  let width,height,dpr,range,raf,enabled;
  const stars=Array.from({length:1450},()=>[
    Math.random()*Math.PI*2,.05+Math.random()*.65,Math.random(),Math.random()
  ]);
  const panels=[
    ['JLU','Changchun',-1,-.32],['HUST','Wuhan',1,.44],
    ['Jiajun Duan','段家骏',-.83,.72],['Software','Engineering',.92,-.65],
    ['吉林大学','Jilin University',-1,-.62],['华中科技大学','HUST',1,.15],
    ['段家骏','Jiajun Duan',-.95,.35]
  ];
  const hi=['100010010','100010000','100010110','111110010','100010010','100010010','100010111'];
  const welcome=[
    '10001 00000 110 00000 00000 00000 00000',
    '10001 00000 010 00000 00000 00000 00000',
    '10001 01110 010 01111 01110 11010 01110',
    '10101 10001 010 10000 10001 10101 10001',
    '10101 11111 010 10000 10001 10101 11111',
    '10101 10000 010 10000 10001 10101 10000',
    '01010 01111 001 01111 01110 10101 01111'
  ];
  // Perspective division keeps the stars and typography on the same camera path.
  function fly(p){
    const t=clamp((p-.24)/.65);
    const x=width*(.5+.055*Math.sin(2*Math.PI*t)),y=height*(.5-.05*Math.sin(4*Math.PI*t));
    const span=Math.min(width,height);
    ctx.save();ctx.translate(x,y);
    const halo=ctx.createRadialGradient(0,0,0,0,0,span*.85);
    halo.addColorStop(0,'#223a73');halo.addColorStop(.37,'#080e21');halo.addColorStop(1,'#010207');
    ctx.fillStyle=halo;ctx.fillRect(-width,-height,width*2,height*2);
    for(const [angle,radius,depth,luma] of stars){
      const z=.02+(depth+4-3.4*t)%1;
      const r=span*radius*.32/z;
      if(r>width+height)continue;
      const a=angle+t*.34,dx=Math.cos(a),dy=Math.sin(a);
      const tail=r*z/(z+.027);
      ctx.beginPath();ctx.moveTo(dx*tail,dy*tail);ctx.lineTo(dx*r,dy*r);
      ctx.strokeStyle=luma>.65?'#a6ceff':'#fff';
      ctx.globalAlpha=(1-z)*(.25+.7*luma);ctx.lineWidth=.45+luma*1.25;ctx.stroke();
    }
    panels.forEach(([name,sub,dx,dy],i)=>{
      const z=.21+i*.12-t;
      if(z<=0||z>.62)return;
      const distance=.115*span/z;
      ctx.save();ctx.translate(dx*distance,dy*distance);ctx.rotate(.07*dx);
      ctx.globalAlpha=(1-ease(.35,.62,z))*ease(.04,.1,z);
      const size=distance*.115;
      ctx.scale(size,size);
      ctx.fillStyle=i%2?'#2f56df':'#edf4ff';
      ctx.fillRect(-4.8,-2,9.6,4);
      ctx.fillStyle=i%2?'#fff':'#0a1733';
      ctx.font='bold 1.16px Arial, sans-serif';ctx.fillText(name,-4,.04,8);
      ctx.font='.65px monospace';ctx.fillText(sub,-4,1.2,8);
      ctx.restore();
    });
    ctx.globalAlpha=1;
    const radius=span*(.004+.078*ease(.6,.8,p))+Math.hypot(width,height)*.72*Math.pow(ease(.77,.95,p),4);
    ctx.rotate(.38);
    const planet=ctx.createLinearGradient(0,-radius,0,radius);
    planet.addColorStop(0,'#fff');planet.addColorStop(.45,'#c8d6ff');planet.addColorStop(1,'#7185ba');
    ctx.strokeStyle='#d3e1ffad';ctx.lineWidth=radius*.13;
    ctx.beginPath();ctx.ellipse(0,0,radius*1.93,radius*.32,0,Math.PI,2*Math.PI);ctx.stroke();
    ctx.fillStyle=planet;
    ctx.shadowBlur=30;ctx.shadowColor='#aaccff';
    ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
    ctx.shadowBlur=0;
    ctx.beginPath();ctx.ellipse(0,0,radius*1.93,radius*.32,0,0,Math.PI);ctx.stroke();
    ctx.restore();
    // LED greeting at the threshold of the flight.
    if(p>=.32)return;
    ctx.save();
    ctx.globalAlpha=1-ease(.274,.32,p);
    ctx.fillStyle='#040509';ctx.fillRect(0,0,width,height);
    ctx.translate(width/2,height/2);
    const step=Math.min(width/45,height/27)*(.65+.35*ease(.20,.30,p));
    const cols=Math.ceil(width/(2*step)),rows=Math.ceil(height/(2*step));
    for(let j=-rows;j<=rows;j++)for(let i=-cols;i<=cols;i++){
      const lit=hi[j+8]?.[i+4]==='1'||welcome[j-2]?.[i+19]==='1';
      ctx.fillStyle=lit?'#ff8041':'#241819';
      ctx.shadowColor='#ff5921';ctx.shadowBlur=lit?step*.53:0;
      ctx.beginPath();ctx.arc(i*step,j*step,step*.34,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function render(){
    raf=0;
    if(!enabled)return;
    const p=clamp(-journey.getBoundingClientRect().top/range);
    const approach=clamp(p/.35),fade=1-ease(.015,.155,p);
    const landing=ease(.875,.995,p);
    title.style.opacity=fade;
    title.style.scale=1+approach*.65;
    for(const el of hints)el.style.opacity=fade;
    art.style.transform='translate(-50%,-50%) scale('+(1+approach**2.5*7)+')';
    opening.style.visibility=p>.36?'hidden':'visible';
    opening.inert=p>.17;
    canvas.style.opacity=ease(.17,.235,p)*(1-ease(.855,.94,p));
    root.classList.toggle('in-space',p>.24&&p<.88);
    if(p>.17&&p<.94)fly(p);
    bio.style.opacity=landing;
    bio.style.transform='translateY('+(1-landing)*27+'vh)';
    bio.inert=p<.95;
    bio.style.pointerEvents=p<.95?'none':'auto';
    for(const article of articles){
      const box=article.getBoundingClientRect();
      const pos=(box.top+article.querySelector('h3').offsetHeight*.5)/height;
      const emphasis=ease(1,.65,pos)*ease(-.15,.24,pos);
      article.style.opacity=.42+.58*emphasis;
      article.style.transform='translateY('+(1-emphasis)*22+'px)';
    }
  }
  function request(){if(!raf)raf=requestAnimationFrame(render)}
  function resize(){
    enabled=!reduce.matches&&!root.classList.contains('paused')&&innerHeight>=360;
    root.classList.toggle('flying',enabled);
    width=stage.clientWidth;height=stage.clientHeight;
    range=Math.max(1,journey.offsetHeight-height);
    if(!enabled){
      for(const el of [title,art,opening,bio,...hints,...articles])el.removeAttribute('style');
      opening.inert=bio.inert=false;
      root.classList.remove('in-space');return;
    }
    dpr=Math.min(devicePixelRatio,1.6);
    canvas.width=width*dpr;canvas.height=height*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);render();
  }
  addEventListener('resize',resize);
  addEventListener('motionchange',resize);
  addEventListener('scroll',request,{passive:true});
  reduce.addEventListener('change',resize);
  resize();
})();
