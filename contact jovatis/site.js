'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:760px)');
const labels = $$('[data-en]');
const years = $$('.years button');
const burger = $('#burger');
const menu = $('#menu');
const scene = $('.scene');
let lang = 'fr';
let selected = years.length - 1;
let refreshArt = () => {};
let refreshShape = () => {};

const stories = {
  fr:[
    ['Les premiers sites','J’ai onze ans. Je suis des tutos pour faire mes premières pages web. Changer une ligne, recharger la page et voir la différence, ça suffit pour me donner envie de continuer.'],
    ['De joueur à créateur','J’ouvre Roblox Studio. Pour la première fois, je peux décider des règles du jeu auquel je joue.'],
    ['Derrière le décor','Je découvre les scripts en Luau. Un objet peut réagir à ce que fait le joueur. Je commence à regarder les jeux autrement.'],
    ['Sous le capot','Avec les outils de développement de Chrome, je peux regarder une page se construire et suivre les échanges entre le navigateur et le serveur.'],
    ['Au-delà du jeu','Je sors de Roblox Studio pour explorer ce qu’on peut faire avec de petits scripts et des outils web.'],
    ['Du réseau au circuit','Je découvre la cybersécurité, les réseaux et l’électronique. Je veux comprendre par où passent les données et ce qu’il se passe dans la machine.'],
    ['L’IA sur ma machine','Je fais tourner des modèles à poids ouverts sur mon PC. Je teste aussi des agents IA pour voir jusqu’où je peux leur confier une idée et à quel moment je dois reprendre la main.']
  ],
  en:[
    ['My first websites','I’m eleven. I follow tutorials to build my first web pages. Changing one line, refreshing the page and seeing the difference is enough to get me hooked.'],
    ['From player to creator','I open Roblox Studio. For the first time, I get to decide the rules of the game I play.'],
    ['Behind the scenes','I discover Luau scripts. An object can respond to what the player does. I start looking at games differently.'],
    ['Under the hood','With Chrome DevTools, I can watch a page come together and follow the conversation between the browser and the server.'],
    ['Beyond games','I step outside Roblox Studio to explore what I can do with small scripts and web tools.'],
    ['Networks and circuits','I discover cybersecurity, networking and electronics. I want to understand how data travels and what happens inside the machine.'],
    ['AI on my machine','I run open-weight models on my PC. I also experiment with AI agents to see how far they can take an idea and when I need to step in.']
  ]
};

function showYear(i){
  selected = (i + years.length) % years.length;
  years.forEach((button,j) => button.setAttribute('aria-pressed',j===selected));
  $('#date').textContent = years[selected].textContent;
  [$('#topic').textContent,$('#entry').textContent] = stories[lang][selected];
  refreshShape();
}
years.forEach((button,i) => {
  button.onclick = () => showYear(i);
  button.onkeydown = event => {
    if(!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    showYear(i + (event.key === 'ArrowLeft' ? -1 : 1));
    years[selected].focus();
  };
});
$('.prev').onclick = () => showYear(selected-1);
$('.next').onclick = () => showYear(selected+1);

labels.forEach(el => el.dataset.fr = el.textContent);
function setLang(value){
  lang = document.documentElement.lang = value;
  document.title = lang==='fr' ? 'Jovatis — J’apprends en faisant.' : 'Jovatis — I learn by doing.';
  labels.forEach(el => el.textContent = el.dataset[lang]);
  $$('.langs button').forEach(button => button.setAttribute('aria-pressed',button.lang===lang));
  $('.prev').setAttribute('aria-label',lang==='fr'?'Année précédente':'Previous year');
  $('.next').setAttribute('aria-label',lang==='fr'?'Année suivante':'Next year');
  showYear(selected);
  refreshArt();
}
try{if(localStorage.getItem('jovatis-lang')==='en')lang='en'}catch{}
setLang(lang);
$$('.langs button').forEach(button=> button.onclick=()=>{
  setLang(button.lang);
  try{localStorage.setItem('jovatis-lang',lang)}catch{}
});

function toggleMenu(open){
  menu.classList.toggle('open',open);
  burger.setAttribute('aria-expanded',open);
}
burger.onclick = event => {
  toggleMenu(!menu.classList.contains('open'));
  if(menu.classList.contains('open') && event.detail===0)menu.querySelector('a').focus();
};
document.addEventListener('click',e=>{if(!burger.contains(e.target))toggleMenu(false)});
document.addEventListener('focusin',e=>{if(!menu.contains(e.target)&&!burger.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu.classList.contains('open')){toggleMenu(false); burger.focus()}
});
mobile.addEventListener('change',()=>toggleMenu(false));
const links=$$('nav a');
const chapters=$$('.chapter');
function scrollState(){
  document.body.classList.toggle('scrolled',scrollY>20);
  let current=chapters.findLastIndex(el=>el.getBoundingClientRect().top < innerHeight*.38);
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)current=chapters.length-1;
  links.forEach((a,i)=>{
    if(i===current)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('scroll',scrollState,{passive:true});
scrollState();
const paris=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',timeStyle:'medium'});
function tick(){$('#clock').textContent=paris.format(new Date())}
tick();
setInterval(tick,1000);

// Draw only while a scene is visible. A still frame is enough in reduced-motion mode.
function stage(element,paint){
  let visible=false, frame=0, last=0;
  function redraw(){
    if(!frame && visible)frame=requestAnimationFrame(loop);
  }
  function loop(now){
    frame=0;
    if(!visible)return;
    const dt=Math.min(.06,(now-last)/1000);
    last=now;
    paint(now*.001,dt);
    if(!reduced.matches)redraw();
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; redraw()}).observe(element);
  reduced.addEventListener('change',redraw);
  return redraw;
}
function fit(canvas,w,h){
  const ratio=Math.min(2,devicePixelRatio,2400/Math.max(w,h));
  canvas.width=Math.round(w*ratio);
  canvas.height=Math.round(h*ratio);
  canvas.getContext('2d').setTransform(ratio,0,0,ratio,0,0);
}

// The immutable scan stays on the GPU. Only a handful of uniforms change per frame.
function pointCloud(canvas, data){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false});
  if(!gl)return null;
  const program=gl.createProgram();
  function attach(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`
    precision highp float;
    attribute vec4 grain;
    uniform vec2 size, pointer, tip, axis, center;
    uniform float t, power, orbit, radius, ratio, pulse;
    varying vec4 tint;

    vec2 rotate(vec2 p,float a){
      float c=cos(a), s=sin(a);
      return mat2(c,s,-s,c)*p;
    }
    void main(){
      float seed=grain.z, z=grain.w;
      float angle=6.283185*seed;
      float flicker=sin(t*1.6+angle*7.);
      float intensity=.28+.38*seed;
      float dotSize=.86+seed*.91;
      vec2 p=tip+mat2(axis,vec2(-axis.y,axis.x))*grain.xy;
      float heat=0.;
      if(grain.x < -1.){
        // Pinpricks in the negative space.
        p=size*vec2(-grain.x-1.,grain.y);
        intensity=(.28+.17*flicker)*seed;
        heat=step(.93,seed);
      }else{
        float loose=step(.90,fract(121.71*seed));
        float mist=fract(t*.135+seed*3.);
        vec2 delta=p-pointer;
        float reach=1.-smoothstep(0.,104.,length(delta));
        float crest=pow(.5+.5*cos(.102*length(delta)-t*5.),4.)*reach;
        float ripple=1.-smoothstep(0.,.084,abs(length(grain.xy)-pulse));
        float trail=smoothstep(.57,.98,grain.x);
        vec2 velocity=vec2(sin(angle),cos(angle));
        p+=delta*(.75*crest+.19*reach);
        p+=velocity*((loose+trail)*mist*mist*radius*.24+ripple*ripple*radius*(.07+.24*loose));
        intensity=(.24+.15*flicker+crest*.69+ripple*.72)*(1.-loose*mist)*(1.-trail*.65);
        heat=clamp(crest*2.+reach*.45+loose*step(.89,seed)+ripple*1.6,0.,1.);
        dotSize+=ripple*.82;

        if(power>0.){
          // The grains unwind into a spiral and collapse onto the three logo rings.
          float r=sqrt(seed);
          float theta=11.*r+1.66*t+3.141593*step(0.,z)+z*.81+.21*sin(seed*1031.);
          vec2 swirl=rotate(vec2(r*1.13,z*.14),theta);
          float depth=sin(theta)*.48+z*.5;
          swirl.y=swirl.y*.42+z*.23;
          swirl=rotate(swirl,-.51);
          vec2 target=center+radius*swirl/(1.-depth*.29);
          float phase=angle*11.+t*(.26+z*.3);
          float band=fract(seed*37.);
          vec2 ring=band<.333?vec2(1.,.375):band<.666?vec2(.688,.594):vec2(.3125,.75);
          ring*=vec2(cos(phase),sin(phase))*(1.+z*.034);
          ring=rotate(ring,-.63+.18*sin(t*.9));
          float gather=orbit*(1.-loose*.64);
          target=mix(target,center+ring*radius,gather);
          float amount=smoothstep(0.,1.,power+z*.8*power*(1.-power));
          vec2 path=target-p;
          p+=path*amount+vec2(-path.y,path.x)*sin(amount*3.14159)*(.53+z);
          heat=mix(heat,smoothstep(.65,.94,seed+orbit*.8),power);
          intensity=mix(intensity,(.33+depth*.20)*(1.-gather*.44),power);
          dotSize*=1.+power*depth*.8;
        }
      }
      vec3 color=mix(vec3(.94,.96,1.),vec3(1.,.225,.057),heat);
      tint=vec4(color*intensity,intensity);
      gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      gl_PointSize=max(1.,dotSize*ratio);
    }`);
  attach(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec4 tint;
    void main(){
      vec2 uv=gl_PointCoord-.5;
      gl_FragColor=tint*(1.-smoothstep(.06,.27,dot(uv,uv)));
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'grain');
  gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0);
  gl.enableVertexAttribArray(loc);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE);
  const u={};
  for(const name of ['size','pointer','tip','axis','center','t','power','orbit','radius','ratio','pulse']){
    u[name]=gl.getUniformLocation(program,name);
  }
  return (view,t,power,orbit,mx,my)=>{
    const {w,h,ox,oy,c,s,cx,cy,radius}=view;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.size,w,h);
    gl.uniform2f(u.pointer,mx,my);
    gl.uniform2f(u.tip,ox,oy);
    gl.uniform2f(u.axis,c,s);
    gl.uniform2f(u.center,cx,cy);
    gl.uniform1f(u.t,t);
    gl.uniform1f(u.pulse,view.pulse);
    gl.uniform1f(u.power,power);
    gl.uniform1f(u.orbit,orbit);
    gl.uniform1f(u.radius,radius);
    gl.uniform1f(u.ratio,canvas.width/w);
    gl.drawArrays(gl.POINTS,0,power || view.pulse<1.1 ? data.length/4 : 8500);
  };
}

// A smaller CPU version keeps the interaction available without WebGL.
function canvasCloud(canvas,data){
  const ctx=canvas.getContext('2d');
  const ringX=[1,.688,.3125], ringY=[.375,.594,.75];
  return ({w,h,ox,oy,c,s,cx,cy,radius},t,power,orbit,mx,my)=>{
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    const count=power?8500:2100;
    ctx.fillStyle=orbit>.6?'#ff5425':'#f3f4ff';
    ctx.globalAlpha=.37;
    for(let i=0;i<count*4;i+=4){
      const u=data[i],v=data[i+1],a=data[i+2],z=data[i+3];
      if(u<-1){ctx.fillRect((-u-1)*w,v*h,a,a);continue}
      const angle=a*69+t*.35;
      const r=Math.sqrt(a);
      const spiral=r*9+t*2+(z<0?Math.PI:0);
      const band=i%3;
      const x1=(1-orbit)*r*Math.cos(spiral)+orbit*Math.cos(angle)*ringX[band];
      const y1=(1-orbit)*r*Math.sin(spiral)*.48+orbit*Math.sin(angle)*ringY[band];
      const x=ox+c*u-s*v,y=oy+s*u+c*v;
      const d=Math.max(0,1-((x-mx)**2+(y-my)**2)/8500);
      ctx.fillRect((x+(x-mx)*d)*(1-power)+(cx+radius*(x1*.81+y1*.59))*power,
        (y+(y-my)*d)*(1-power)+(cy+radius*(y1*.81-x1*.59))*power,1.3,1.3);
    }
  };
}
async function setupHand(){
  const image=$('#hand'), space=$('.space');
  let canvas=$('#dust');
  await image.decode();
  const source=document.createElement('canvas');
  const width=source.width=768, height=source.height=512;
  const samples=source.getContext('2d');
  samples.drawImage(image,0,0,width,height);
  const rgba=samples.getImageData(0,0,width,height).data;
  const data=new Float32Array(42000*4);
  let seed=9421;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<data.length;i+=4){
    if(i<2200){
      data[i]=-1-random(); data[i+1]=random();
    }else{
      let pixel=0;
      // Preserve the placement of the highlights without sampling individual
      // image pixels in the animation loop.
      for(let j=0;j<90;j++){
        pixel=Math.floor(random()*width*height);
        if(rgba[pixel*4]>12+random()*210)break;
      }
      data[i]=(pixel%width+random())/width-.026;
      data[i+1]=(Math.floor(pixel/width)+random()-height*.55)/width;
    }
    data[i+2]=random();
    data[i+3]=random()-.5;
  }
  let render;
  try{render=pointCloud(canvas,data)}catch(error){console.warn(error)}
  const view={};
  function fallback(){
    const replacement=canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas=replacement;
    render=canvasCloud(canvas,data);
  }
  if(!render)fallback();
  else canvas.addEventListener('webglcontextlost',()=>{fallback();layout()},{once:true});
  let held=false,pressure=0,orbit=0,pressedAt=0,releaseTimer;
  let mouseX=-1000,mouseY=-1000, pulseStart=-10;
  const trigger=$('#disperse');
  const invalidate=stage(scene,paint);
  function layout(){
    const anchor=$('#spark').getBoundingClientRect(), box=space.getBoundingClientRect();
    const w=box.width,h=box.height,frame=scene.clientWidth;
    const small=getComputedStyle(scene).alignItems==='start';
    const angle=small ? (lang==='fr'?94:87) : 0;
    const theta=angle*Math.PI/180;
    const scale=frame*(small?1.27:.617);
    const ox=anchor.right-box.left+scale*(small ? .006 : .021);
    const oy=anchor.top-box.top+anchor.height/2+scale*(small ? .028 : -.005);
    const ratio=Math.min(2,devicePixelRatio,2750/Math.max(w,h));
    const cw=Math.round(w*ratio),ch=Math.round(h*ratio);
    if(canvas.width!==cw || canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    Object.assign(view,{w,h,ox,oy,c:Math.cos(theta)*scale,s:Math.sin(theta)*scale,
      cx:w*.5+frame*(small?.12:.253),cy:h*(small?.686:.5),
      radius:small?frame*.3:Math.min(frame*.209,h*.34)});
    Object.assign(image.style,{width:scale+'px',left:ox-scale*.026+'px',top:oy-scale*.55*2/3+'px',transform:'rotate('+angle+'deg)'});
    invalidate();
  }
  function release(){
    held=false;
    pulseStart=performance.now()/1000+.36;
    scene.classList.remove('holding');
    invalidate();
  }
  function press(){
    clearTimeout(releaseTimer);
    pressedAt=performance.now();
    held=true;
    scene.classList.add('holding');
    invalidate();
  }
  function lift(){
    if(held)releaseTimer=setTimeout(release,Math.max(0,370-(performance.now()-pressedAt)));
  }
  scene.addEventListener('pointerdown',e=>{
    if(e.isPrimary && e.button===0 && !e.target.closest('a'))press();
  });
  scene.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'){
      const rect=space.getBoundingClientRect();
      mouseX=e.clientX-rect.left;
      mouseY=e.clientY-rect.top;
      const now=performance.now()/1000;
      if(!held && now-pulseStart>1.3 && Math.hypot(mouseX-view.ox,mouseY-view.oy)<70)pulseStart=now;
    }
  });
  scene.addEventListener('pointerleave',()=>{mouseX=mouseY=-1000});
  addEventListener('pointerup',lift);
  addEventListener('pointercancel',release);
  addEventListener('blur',release);
  trigger.onkeydown=e=>{
    if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)press()}
  };
  trigger.onkeyup=lift;
  trigger.onblur=release;
  trigger.onclick=e=>{if(e.detail===0&&!held){press();lift()}};
  scene.oncontextmenu=e=>{if(!e.target.closest('a'))e.preventDefault()};
  refreshArt=layout;
  new ResizeObserver(layout).observe(space);
  document.fonts.ready.then(layout);
  layout();

  function paint(time,dt){
    if(reduced.matches){time=0;pressure=held?1:0;orbit=pressure}
    else {
      const reveal=held && performance.now()-pressedAt>1600;
      pressure+=((held?1:0)-pressure)*(1-Math.exp(-dt*(held?4.6:5)));
      orbit+=((reveal?1:0)-orbit)*(1-Math.exp(-dt*(reveal?3.5:6)));
      if(pressure<.002&&!held)pressure=0;
    }
    const opacity=String(Math.max(0,Math.round(1000-pressure*1650))/1000);
    if(image.style.opacity!==opacity)image.style.opacity=opacity;
    view.pulse=held||reduced.matches?2:Math.min(2,(time-pulseStart)*.97);
    render(view,time,pressure,orbit,mouseX,mouseY);
  }
}
setupHand().catch(error=>{console.warn(error);scene.classList.add('static')});

// Seven point distributions share a parameter space, so switching years
// moves the same grains from one object to another.
function setupAtlas(){
  const canvas=$('#form'), ctx=canvas.getContext('2d');
  const {sin,cos,PI}=Math, tau=2*PI;
  const rows=55, cols=153, count=rows*cols;
  const xyz=new Float32Array(count*3), target=new Float32Array(count*3);
  let w,h,turn=0,tilt=0,desired=0,initialized=false;
  const redraw=stage(canvas,render);
  function shape(){
    let i=0;
    for(let row=0; row<rows; row++){
      const v=tau*row/rows;
      for(let col=0; col<cols; col++){
        const u=tau*col/cols;
        let x,y,z;
        switch(selected){
          case 0:{
            x=(u-PI)/3; z=(v-PI)/3;
            y=.24*sin(4*x+z*2)+.18*cos(z*5);
            break;
          }
          case 1:{
            const r=.93/Math.max(Math.abs(cos(u)),Math.abs(sin(u)));
            x=r*cos(u);z=r*sin(u);y=(v-PI)*.286;
            break;
          }
          case 2:{
            const a=u*2+(row%2)*PI;
            x=(.62+.19*cos(v))*cos(a); y=(u-PI)*.36+.2*sin(v); z=(.62+.19*cos(v))*sin(a);
            break;
          }
          case 3:{
            const r=.93+.18*cos(6*u+2*v);
            x=r*sin(u)*cos(v); y=r*cos(u); z=r*sin(u)*sin(v);
            break;
          }
          case 4:{
            const r=.82+.4*cos(v);
            x=r*cos(u); y=.38*sin(v)+.27*sin(u*3); z=r*sin(u);
            break;
          }
          case 5:{
            const a=u*2, r=.85+.27*cos(v+u*5);
            x=r*cos(a); y=.35*sin(u*3)+.21*sin(v+u*5); z=r*sin(a);
            break;
          }
          case 6:{
            const r=.76+.3*cos(u*3)+.19*cos(v);
            x=r*cos(2*u); y=r*sin(2*u); z=.45*sin(3*u)+.2*sin(v);
          }
        }
        target[i++]=x; target[i++]=y; target[i++]=z;
      }
    }
    if(!initialized || reduced.matches)xyz.set(target);
    initialized=true;
    redraw();
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    fit(canvas,w,h);
    render(0,0);
    redraw();
  }
  canvas.addEventListener('pointermove',e=>{
    desired=(e.clientX-canvas.getBoundingClientRect().left)/w-.5;
  });
  canvas.onpointerleave=()=>{desired=0};
  function render(t,dt){
    if(reduced.matches)xyz.set(target);
    else {turn+=dt*.21;tilt+=(desired-tilt)*dt*5}
    const a=turn+tilt*2, b=.46+sin(turn)*.23;
    const c=cos(a), s=sin(a), d=cos(b), f=sin(b);
    const scale=h*.345, rate=1-Math.exp(-dt*5);
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#ff5629';
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i]+=(target[i]-xyz[i])*rate;
      const y=xyz[i+1]+=(target[i+1]-xyz[i+1])*rate;
      const z=xyz[i+2]+=(target[i+2]-xyz[i+2])*rate;
      const depth=z*c-x*s, distance=1/(1-(depth*d+y*f)*.18);
      const size=Math.max(1,w/390)*distance;
      ctx.globalAlpha=Math.min(.92,.56*distance*distance);
      ctx.fillRect(w*.5+(x*c+z*s)*scale*distance,h*.5+(y*d-depth*f)*scale*distance,size,size);
    }
  }
  refreshShape=shape;
  new ResizeObserver(resize).observe(canvas);
  resize();
  shape();
}
setupAtlas();
