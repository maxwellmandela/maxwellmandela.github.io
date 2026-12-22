import * as THREE from 'three';

const canvas=document.querySelector('#world');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile=matchMedia('(max-width: 650px)').matches;
const clamp=THREE.MathUtils.clamp;
let renderer,scene,camera,clock,raf=0,scrollTarget=0,scrollEase=0,worldPath;
const palette={forest:0x263b29,deep:0x172b20,moss:0x536b3d,olive:0x829453,lime:0xd9e58b,sand:0xe9dfb9,stone:0xc9c99b};

function mat(color,roughness=.72,metalness=.04){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function box(parent,w,h,d,x,y,z,material,rx=0,ry=0,rz=0){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);parent.add(mesh);return mesh}
function addPlant(parent,x,z,scale=1){const group=new THREE.Group();group.position.set(x,-2.05,z);group.scale.setScalar(scale);parent.add(group);const stem=mat(0x536b3d);const leaf=mat(0x9cae63);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.035,.06,.85,7),stem);trunk.position.y=.4;group.add(trunk);for(let i=0;i<5;i++){const blade=new THREE.Mesh(new THREE.SphereGeometry(.22,9,7),leaf);blade.scale.set(.55,1.8,.45);blade.position.set(Math.sin(i*1.25)*.23,.7+i*.1,Math.cos(i*1.25)*.2);blade.rotation.z=(i-2)*.34;group.add(blade)}return group}

const wallCards=[];
const wallProjects=[
 {title:'AIFit Africa',label:'CLIENT WORK',tone:'#a5b86b',kind:'client'},
 {title:'XpressMadness',label:'INTERACTIVE 3D WORLD',tone:'#d6c77e',kind:'road'},
 {title:'3D Shopping Game',label:'REAL-TIME WEB EXPERIENCE',tone:'#d2d99a',kind:'market'},
 {title:'MobiPOS',label:'OFFLINE-FIRST SYSTEMS',tone:'#b7c58b',kind:'pos'},
 {title:'Datawise',label:'AI & DATA',tone:'#d7d98b',kind:'data'},
 {title:'FLIP',label:'ENTERPRISE SAAS',tone:'#c6d19a',kind:'flip'},
 {title:'MyResQue',label:'CLOUD APPLICATION',tone:'#d4d1a0',kind:'resque'},
 {title:'Briefs & Bytes',label:'DIGITAL CONSULTING',tone:'#d9d59a',kind:'briefs'}
];
function makeWallCardTexture(project,index){
 const c=document.createElement('canvas');c.width=1200;c.height=760;
 const ctx=c.getContext('2d');
 const grad=ctx.createLinearGradient(0,0,1200,760);
 grad.addColorStop(0,index%2?'#e7e4c7':'#dce2b8');grad.addColorStop(1,'#a9b982');
 ctx.fillStyle=grad;ctx.fillRect(0,0,1200,760);
 ctx.fillStyle='#263b29';ctx.fillRect(0,0,1200,16);
 ctx.strokeStyle='#65794a';ctx.lineWidth=3;ctx.strokeRect(30,30,1140,700);
 ctx.fillStyle='#536b3d';ctx.font='500 25px monospace';ctx.fillText(String(index+1).padStart(2,'0')+'  /  MAXWELL OKOTH — SELECTED WORK',72,94);
 ctx.fillStyle=project.tone;ctx.globalAlpha=.95;
 ctx.beginPath();ctx.arc(980,275,145,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 ctx.strokeStyle='#526c42';ctx.lineWidth=5;
 for(let r=65;r<205;r+=42){ctx.beginPath();ctx.ellipse(980,275,r,r*.48,-.45,0,Math.PI*2);ctx.stroke()}
 ctx.fillStyle='#31452f';ctx.font='800 78px Arial, sans-serif';
 const title=project.title;ctx.fillText(title,76,365,820);
 ctx.fillStyle='#536b3d';ctx.font='500 26px monospace';ctx.fillText(project.label,80,425);
 ctx.fillStyle='#536b3d';ctx.fillRect(80,485,150,7);
 ctx.fillStyle='#40553a';ctx.font='500 20px monospace';ctx.fillText('IDEAS TAKE SHAPE.',80,660);
 ctx.fillStyle='#40553a';ctx.font='500 18px monospace';ctx.textAlign='right';ctx.fillText('THE BUILD GALLERY',1120,660);
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=renderer.capabilities.getMaxAnisotropy();return texture;
}
function buildProjectWalls(){
 wallProjects.forEach((project,index)=>{
  const side=index%2===0?-1:1;
  const z=-9-index*13.1;
  const group=new THREE.Group();
  group.position.set(side*8.95,1.15,z);
  group.rotation.y=side===1?-Math.PI/2+.34:Math.PI/2-.34;
  scene.add(group);
  const frameMat=mat(0xc9d18c,.38,.16);
  const backing=box(group,5.25,3.55,.22,0,0,-.12,mat(0x1d3024,.55,.12));
  box(group,5.42,.12,.28,0,1.82,0,frameMat);
  box(group,5.42,.12,.28,0,-1.82,0,frameMat);
  box(group,.12,3.55,.28,-2.65,0,0,frameMat);
  box(group,.12,3.55,.28,2.65,0,0,frameMat);
  const texture=makeWallCardTexture(project,index);
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(5.15,3.3),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
  panel.position.z=.035;group.add(panel);
  const glow=new THREE.PointLight(0xdce99a,2.4,8);glow.position.set(0,0,1.4);group.add(glow);
  wallCards.push({group,glow,z,base:1,index});
 });
}

function makePortal(z,x,index){const g=new THREE.Group();g.position.set(x,-.1,z);scene.add(g);const width=mobile?6.6:9.2,height=5.8,depth=.34,stone=mat(index%2?0x8c9a61:0xc1c58c),shadow=mat(0x304631),glow=new THREE.MeshBasicMaterial({color:0xdce98f,transparent:true,opacity:.6});box(g,.38,height,depth,-width/2,1.1,0,stone);box(g,.38,height,depth,width/2,1.1,0,stone);box(g,width+.35,.42,depth,0,4,0,stone);box(g,width,.1,.1,0,3.72,.23,glow);box(g,.22,.32,.5,-width/2,.83,.2,shadow);box(g,.22,.32,.5,width/2,.83,.2,shadow);
 const inner=new THREE.Mesh(new THREE.PlaneGeometry(width-.7,height-.9),new THREE.MeshBasicMaterial({color:index%2?0x788d50:0x9aa96b,transparent:true,opacity:.10,side:THREE.DoubleSide}));inner.position.set(0,1.1,-.22);g.add(inner);
 const plinth=box(g,2.1,.35,1.4,0,-1.7,-1.2,mat(0x3e5638));const sculpture=new THREE.Group();sculpture.position.set(0,-1.35,-1.2);g.add(sculpture);
 if(index===0){const ring=new THREE.Mesh(new THREE.TorusGeometry(.7,.12,12,48),mat(0xd8e48c,.3,.2));ring.rotation.x=.8;sculpture.add(ring);const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,2),mat(0xe9dfb9,.25,.25));orb.position.y=.25;sculpture.add(orb)}
 else if(index===1){const road=new THREE.Mesh(new THREE.BoxGeometry(.8,.08,1.3),mat(0x263b29));road.position.y=.1;sculpture.add(road);for(let n=0;n<3;n++){const block=new THREE.Mesh(new THREE.BoxGeometry(.22,.6+Math.random()*.55,.22),mat(n===1?0xd9e58b:0x8fa16a));block.position.set((n-1)*.34,.4,-.25);sculpture.add(block)}}
 else if(index===2){for(let n=0;n<3;n++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.34+n*.12,.045,8,36),mat(n===1?0xe9dfb9:0xb8c979));ring.position.y=n*.18;ring.rotation.x=Math.PI/2;sculpture.add(ring)}}
 else if(index===3){const mon=new THREE.Mesh(new THREE.BoxGeometry(.65,1.25,.5),mat(0xc9d18a));mon.position.y=.6;sculpture.add(mon);const mark=new THREE.Mesh(new THREE.TorusGeometry(.38,.035,8,40),glow);mark.position.y=.55;sculpture.add(mark)}
 else {const orb=new THREE.Mesh(new THREE.SphereGeometry(.68,24,18),mat(0xd9e58b,.22,.18));orb.position.y=.25;sculpture.add(orb);const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.025,6,64),glow);ring.rotation.x=1.1;sculpture.add(ring)}
 // Wall fins create a gallery-like rhythm as the visitor passes through.
 for(let side of [-1,1]){box(g,.16,4.7,.16,side*(width/2+1),1.2,-2.2,shadow,0,side*.12,0);box(g,.1,3.6,.1,side*(width/2+1.55),1.1,-3.6,stone,0,side*.2,0)}
 return g;
}
function buildWorld(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x263b29);scene.fog=new THREE.Fog(0x263b29,22,112);
 camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.1,180);
 renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:!mobile,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.15:1.6));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 scene.add(new THREE.HemisphereLight(0xe8edbd,0x263b29,2.0));
 const sun=new THREE.DirectionalLight(0xffedb5,2.2);sun.position.set(-7,12,5);scene.add(sun);
 const fill=new THREE.PointLight(0xdde99a,32,55);fill.position.set(0,4,-35);scene.add(fill);
 const floorMat=mat(0x536747,.94),wallMat=mat(0x314a34),edgeMat=mat(0x9aab66,.5,.08);
 box(scene,22,.55,145,0,-2.55,-51,floorMat);
 // Long inlaid lines make the floor feel tactile and give the camera a visible vanishing point.
 for(let x of [-7.8,7.8])box(scene,.12,.08,145,x,-2.23,-51,edgeMat);
 for(let z=8;z>-119;z-=4)box(scene,15,.035,.035,0,-2.25,z,mat(0x87945d));
 // Repeated side walls are interrupted to keep the spaces open and gallery-like.
 for(let z=7;z>-112;z-=12){box(scene,.45,6,10,-10,0,z,wallMat);box(scene,.45,6,10,10,0,z,wallMat);box(scene,.16,5.7,9,-9.72,.05,z,edgeMat);box(scene,.16,5.7,9,9.72,.05,z,edgeMat)}
 const positions=[{z:-9,x:0},{z:-31,x:2.1},{z:-53,x:2.1},{z:-76,x:-1.6},{z:-99,x:-1.6}];
 positions.forEach((p,i)=>makePortal(p.z,p.x,i));
 buildProjectWalls();
 for(let z=4;z>-110;z-=10){addPlant(scene,-8.5,z,.85);addPlant(scene,8.5,z-4,.9)}
 // Suspended light fins and warm discs above the route.
 for(let z=-3;z>-106;z-=22){const disc=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,.06,48),new THREE.MeshBasicMaterial({color:0xd9e58b,transparent:true,opacity:.13}));disc.position.set(0,5.3,z);scene.add(disc);box(scene,7,.08,.08,0,5.6,z,edgeMat)}
 // The camera follows a gently bending route through the rooms.
 worldPath=new THREE.CatmullRomCurve3([
  new THREE.Vector3(0,1.05,14),new THREE.Vector3(0,1.1,2),new THREE.Vector3(.2,1.1,-10),
  new THREE.Vector3(1.7,1.12,-24),new THREE.Vector3(2.15,1.1,-39),
  new THREE.Vector3(1.7,1.08,-53),new THREE.Vector3(-.6,1.1,-68),
  new THREE.Vector3(-1.6,1.1,-83),new THREE.Vector3(-1.6,1.1,-100),new THREE.Vector3(-1.4,1.1,-113)
 ],false,'centripetal');
}
function readScroll(){const max=document.documentElement.scrollHeight-innerHeight;scrollTarget=max>0?clamp(scrollY/max,0,1):0;const progress=document.querySelector('.progress span');if(progress)progress.style.width=(scrollTarget*100)+'%';const counter=document.querySelector('.scene-counter b');if(counter){const active=Math.min(5,Math.floor(scrollTarget*5)+1);counter.textContent=String(active).padStart(2,'0')}}
function render(){raf=requestAnimationFrame(render);scrollEase=THREE.MathUtils.damp(scrollEase,scrollTarget,reduced?100:3.5,clock.getDelta());const p=worldPath.getPointAt(scrollEase);const ahead=worldPath.getPointAt(Math.min(.999,scrollEase+.012));camera.position.copy(p);camera.lookAt(ahead);camera.rotation.z=Math.sin(scrollEase*Math.PI*4)*.006;\n wallCards.forEach(card=>{const distance=Math.abs(camera.position.z-card.z);const focus=1-clamp((distance-3)/22,0,1);const scale=card.base*(.88+focus*.16);card.group.scale.setScalar(scale);card.group.position.y=1.15+Math.sin(clock.elapsedTime*.8+card.index)*.035;card.glow.intensity=1.1+focus*3.2});\n renderer.render(scene,camera)}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<650?1.15:1.6))}
function init(){try{buildWorld();clock=new THREE.Clock();readScroll();addEventListener('scroll',readScroll,{passive:true});addEventListener('resize',resize,{passive:true});render();document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else render()})}catch(error){console.warn('Gallery scene unavailable; page content remains accessible.',error);canvas.style.display='none'}}
const menuButton=document.querySelector('.menu'),menu=document.querySelector('.mobile-nav');if(menuButton&&menu){menuButton.addEventListener('click',()=>{const open=menu.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open))});menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');menuButton.setAttribute('aria-expanded','false')}))}
init();
