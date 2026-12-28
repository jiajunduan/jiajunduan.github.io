(() => {
  const canvas=document.getElementById('orb'),ctx=canvas.getContext('2d');
  const root=document.documentElement,theme=document.getElementById('theme');
  const motionButton=document.getElementById('motion');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let running=!reduce.matches, visible=true, frame=0, last=0;
  let yaw=.24,pitch=-.12,drag=null,phase=0,scroll=0,light=false;
  const {sin,cos,PI,hypot}=Math;
  const unit=v=>v.map(n=>n/hypot(...v));
  const mix=(a,b,t)=>unit(a.map((n,i)=>n*(1-t)+b[i]*t));
  // Twelve icosahedral vertices form the star centres. Adjacent stars share tips.
  const vertices=[[0,0,1],[0,0,-1]];
  for(let i=0;i<10;i++){
    const a=i*PI/5-PI/2;
    vertices.push(unit([2*cos(a),2*sin(a),i%2?-1:1]));
  }
  const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
  const stars=vertices.map(v=>{
    const u=unit([v[2],0,-v[0]]);
    const w=[v[1]*u[2],v[2]*u[0]-v[0]*u[2],-v[1]*u[0]];
    const angle=p=>Math.atan2(dot(p,w),dot(p,u));
    const tips=vertices.filter(p=>Math.abs(dot(v,p)-1/Math.sqrt(5))<.001)
      .sort((a,b)=>angle(a)-angle(b)).map(p=>mix(v,p,.5));
    const corners=tips.flatMap((p,i)=>[p,mix(v,mix(p,tips[(i+1)%5],.5),.5)]);
    const curve=corners.flatMap((p,i)=>Array.from({length:12},(_,j)=>mix(p,corners[(i+1)%10],j/12)));
    return {v,curve};
  });
  const dust=Array.from({length:270},()=>[Math.random()*2*PI,175+Math.random()*270,Math.random()]);
  function gradient(x,y,r,colors){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    colors.forEach(([t,c])=>g.addColorStop(t,c));return g;
  }
  function disc(x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();
  }
  function orbit(front){
    ctx.save();ctx.rotate(-.41);
    for(let i=0;i<3;i++){
      const rx=400-i*23,ry=97+i*26;
      ctx.strokeStyle=light?'#3057a957':'#84afff66';ctx.lineWidth=i===0?1.7:.75;
      ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,front?0:PI,front?PI:2*PI);ctx.stroke();
      const a=phase*(.6+i*.18)+i*2.5;
      if((sin(a)>0)===front){
        const x=rx*cos(a),y=ry*sin(a);
        disc(x,y,16,gradient(x,y,16,[[0,'#78acff'],[1,'#598bff00']]));
        disc(x,y,4.5,light?'#1743d0':'#ecfaff');
      }
    }
    ctx.restore();
  }
  function draw(now){
    frame=0;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(running&&!drag)phase+=dt*.55;
    const a=yaw+phase*.36+scroll*1.7,b=pitch+.17*sin(phase)+scroll*.54;
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    function rotate([x,y,z]){
      const depth=z*ca-x*sa;
      return [x*ca+z*sa,y*cb-depth*sb,y*sb+depth*cb];
    }
    ctx.setTransform(1,0,0,1,450,450);ctx.clearRect(-450,-450,900,900);
    for(const [angle,d,k] of dust){
      const distance=d*(1+scroll*k*.55);
      const q=angle+phase*.045*k;
      disc(distance*cos(q),distance*sin(q),.5+1.35*k,light?'#386bdd77':'#aacaff99');
    }
    const scale=1+scroll*.26;
    ctx.scale(scale,scale);
    orbit(false);
    const R=268;
    ctx.save();
    ctx.shadowColor=light?'#25438555':'#315fdcaa';ctx.shadowBlur=55;
    disc(0,0,R,'#c7d7f6');ctx.restore();
    ctx.save();ctx.clip();
    ctx.fillStyle=gradient(-105,-125,423,[[0,'#fff'],[.45,'#e1edff'],[.8,'#819bc9'],[1,'#243c72']]);
    ctx.fillRect(-R,-R,2*R,2*R);
    const blue=gradient(-110,-160,466,[[0,'#639fff'],[.4,'#2251d0'],[.75,'#0c2262'],[1,'#020b25']]);
    for(const {v,curve} of stars){
      if(rotate(v)[2]<-.54)continue;
      ctx.beginPath();
      for(const pt of curve){
        const [x,y,z]=rotate(pt);
        const k=z<0?R/hypot(x,y):R;
        ctx.lineTo(x*k,y*k);
      }
      ctx.closePath();ctx.fillStyle=blue;ctx.fill();
      ctx.strokeStyle='#05194a8c';ctx.lineWidth=2;ctx.stroke();
      ctx.strokeStyle='#fff6';ctx.lineWidth=.7;ctx.stroke();
    }
    disc(0,0,R,gradient(0,0,R,[[0,'#00000000'],[.78,'#0d1d4200'],[.95,'#16245c50'],[1,'#9ed7ffdf']]));
    disc(-95,-145,140,gradient(-95,-145,140,[[0,'#ffffff70'],[1,'#ffffff00']]));
    ctx.restore();orbit(true);
    if(running&&visible&&!drag)schedule();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
  function setTheme(value){
    light=value==='light';root.classList.toggle('light',light);
    theme.setAttribute('aria-pressed',String(light));schedule();
  }
  let saved;
  try{saved=localStorage.getItem('academic-theme')}catch{}
  setTheme(saved||'dark');
  theme.onclick=()=>{
    setTheme(light?'dark':'light');
    try{localStorage.setItem('academic-theme',light?'light':'dark')}catch{}
  };
  function update(){
    root.classList.toggle('paused',!running);
    window.dispatchEvent(new Event('motionchange'));
    motionButton.textContent=running?'Ⅱ':'▶';
    motionButton.ariaLabel=running?'Pause animation':'Play animation';
    document.querySelector('.scroll i').style.visibility=running?'visible':'hidden';schedule();
  }
  motionButton.onclick=()=>{running=!running;update()};
  reduce.onchange=()=>{running=!reduce.matches;update()};
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw+=(e.clientX-drag[0])*.009;pitch-=(e.clientY-drag[1])*.009;
    drag=[e.clientX,e.clientY];schedule();
  };
  canvas.onlostpointercapture=()=>{drag=null;schedule()};
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    yaw+=({ArrowLeft:-.2,ArrowRight:.2}[e.key]||0);
    pitch+=({ArrowUp:.2,ArrowDown:-.2}[e.key]||0);schedule();
  };
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)schedule()}).observe(canvas);
  addEventListener('scroll',()=>{
    if(!running||reduce.matches)return;
    scroll=Math.min(1,Math.max(0,scrollY/innerHeight));if(visible)schedule();
  },{passive:true});
  update();
})();
