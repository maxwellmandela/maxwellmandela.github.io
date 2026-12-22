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
 ctx.fillStyle='#31452f';
 const title=project.title;
 let titleSize=78;ctx.font=`800 ${titleSize}px Arial, sans-serif`;
 while(ctx.measureText(title).width>700&&titleSize>48){titleSize-=2;ctx.font=`800 ${titleSize}px Arial, sans-serif`}
 ctx.textAlign='left';ctx.fillText(title,76,365);
 ctx.fillStyle='#536b3d';
 let labelSize=26;ctx.font=`500 ${labelSize}px monospace`;
 while(ctx.measureText(project.label).width>720&&labelSize>16){labelSize-=1;ctx.font=`500 ${labelSize}px monospace`}
 ctx.fillText(project.label,80,425);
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
  group.position.set(side*9.25,1.25,z);
  // Keep every exhibit's face square to the alley; angled panels can expose their reverse side as the camera passes.
  group.rotation.y=side===1?-Math.PI/2:Math.PI/2;
  scene.add(group);
  const frameMat=mat(0xc9d18c,.38,.16);
  const backing=box(group,6.45,4.25,.24,0,0,-.12,mat(0x1d3024,.55,.12));
  box(group,6.62,.14,.3,0,2.18,0,frameMat);
  box(group,6.62,.14,.3,0,-2.18,0,frameMat);
  box(group,.14,4.25,.3,-3.22,0,0,frameMat);
  box(group,.14,4.25,.3,3.22,0,0,frameMat);
  const texture=makeWallCardTexture(project,index);
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(6.3,4.05),new THREE.MeshBasicMaterial({map:texture,side:THREE.FrontSide}));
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

function makeOfficeSign(){
 const c=document.createElement('canvas');c.width=1400;c.height=760;const ctx=c.getContext('2d');
 const grad=ctx.createLinearGradient(0,0,1400,760);grad.addColorStop(0,'#e7e5c4');grad.addColorStop(1,'#b7c58b');
 ctx.fillStyle=grad;ctx.fillRect(0,0,1400,760);ctx.strokeStyle='#536b3d';ctx.lineWidth=7;ctx.strokeRect(32,32,1336,696);
 ctx.fillStyle='#536b3d';ctx.font='500 30px monospace';ctx.fillText('MAXWELL M. OKOTH  /  NAIROBI, KENYA',92,118);
 ctx.fillStyle='#263b29';ctx.font='800 92px Arial, sans-serif';ctx.fillText("LET'S BUILD",92,310);ctx.fillText('SOMETHING.',92,415);
 ctx.fillStyle='#536b3d';ctx.font='500 30px monospace';ctx.fillText('REMOTE ENGINEERING  ·  COLLABORATIONS',96,500);
 ctx.fillStyle='#31452f';ctx.font='500 34px monospace';ctx.fillText('LINKEDIN.COM/IN/MAXWELLMANDELA',96,620);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();return tex;
}
function buildOffice(){
 const centerZ=-140,rx=11.2,rz=13.1,segments=56,wallMat=mat(0x354d35),trim=mat(0xc5ce8b,.42,.12);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(1,80),mat(0x6a7950,.92));floor.rotation.x=-Math.PI/2;floor.position.set(0,-2.25,centerZ);floor.scale.set(rx,rz,1);scene.add(floor);
 const rug=new THREE.Mesh(new THREE.CircleGeometry(1,80),mat(0x899765,.95));rug.rotation.x=-Math.PI/2;rug.position.set(0,-2.21,centerZ);rug.scale.set(7.7,9.3,1);scene.add(rug);
 for(let i=0;i<segments;i++){
  const a=(i/segments)*Math.PI*2;
  // Leave a generous opening at the front of the oval so the gallery alley flows into the office.
  if(Math.sin(a)>.91&&Math.abs(Math.cos(a))<.42)continue;
  const x=rx*Math.cos(a),z=centerZ+rz*Math.sin(a);
  const tx=-rx*Math.sin(a),tz=rz*Math.cos(a),len=Math.sqrt(tx*tx+tz*tz)*(Math.PI*2/segments)*1.08;
  const yaw=Math.atan2(-tz,tx);
  box(scene,len,6.2,.48,x,.55,z,wallMat,0,yaw,0);
  if(i%4===0)box(scene,len*.65,.12,.62,x,3.68,z,trim,0,yaw,0);
 }
 // Framed entrance to the oval room, with the center left open for the camera's approach.
 box(scene,.34,5.25,.62,-4.55,.55,-127.0,trim);box(scene,.34,5.25,.62,4.55,.55,-127.0,trim);box(scene,9.45,.34,.62,0,3.18,-127.0,trim);
 // Soft perimeter lighting makes the oval room read as a destination, not another corridor.
 const ceiling=new THREE.Mesh(new THREE.CircleGeometry(1,80),mat(0x354a32));ceiling.rotation.x=Math.PI/2;ceiling.position.set(0,3.75,centerZ);ceiling.scale.set(rx,rz,1);scene.add(ceiling);
 const warm=new THREE.PointLight(0xffe6a3,42,30);warm.position.set(0,3,-140);scene.add(warm);
 const fill=new THREE.PointLight(0xdce99a,24,22);fill.position.set(-6,1,-139);scene.add(fill);
 const signFrame=box(scene,9.1,5.05,.42,0,1.45,-152.45,trim);
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(8.75,4.7),new THREE.MeshBasicMaterial({map:makeOfficeSign()}));sign.position.set(0,1.45,-152.21);scene.add(sign);
 // A simple, sculptural desk faces the contact wall.
 box(scene,5.8,.22,2.05,0,-.15,-144.35,mat(0xb9c48a,.4,.08));
 box(scene, .22,1.75,.28,-2.45,-1.12,-144.15,mat(0x64784b));
 box(scene, .22,1.75,.28,2.45,-1.12,-144.15,mat(0x64784b));
 box(scene,2.15,.12,.9,0,-.28,-143.9,mat(0x788b55));
 // Monitor and desk lamp, kept low enough that the sign remains visible.
 box(scene,1.65,1.05,.12,0,.53,-145.05,mat(0x1d3024));
 box(scene,1.48,.86,.025,0,.54,-144.97,mat(0x9eae70,.35,.08));
 const lampStem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,.8,10),mat(0x354a32));lampStem.position.set(-2,.35,-144.3);scene.add(lampStem);
 const lampShade=new THREE.Mesh(new THREE.ConeGeometry(.32,.35,18),mat(0xd8d49d));lampShade.position.set(-2,.83,-144.3);scene.add(lampShade);
 // Chair on the visitor side of the desk.
 const chairMat=mat(0x263b29);box(scene,1.35,.2,1.15,0,-.78,-137.4,chairMat);box(scene,1.35,1.55,.2,0,-.02,-136.85,chairMat);
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,.65,12),chairMat);stem.position.set(0,-1.18,-137.4);scene.add(stem);
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;box(scene,.75,.1,.13,Math.cos(a)*.35,-1.48,-137.4+Math.sin(a)*.35,chairMat,0,a,0)}
 // A pair of plants soften the room's edges.
 addPlant(scene,-8.7,-139,.95);addPlant(scene,8.7,-141,.95);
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
 box(scene,22,.55,180,0,-2.55,-75,floorMat);
 // Long inlaid lines make the floor feel tactile and give the camera a visible vanishing point.
 for(let x of [-7.8,7.8])box(scene,.12,.08,180,x,-2.23,-75,edgeMat);
 for(let z=8;z>-132;z-=4)box(scene,15,.035,.035,0,-2.25,z,mat(0x87945d));
 // Repeated side walls are interrupted to keep the spaces open and gallery-like.
 for(let z=7;z>-122;z-=12){box(scene,.45,6,10,-10,0,z,wallMat);box(scene,.45,6,10,10,0,z,wallMat);box(scene,.16,5.7,9,-9.72,.05,z,edgeMat);box(scene,.16,5.7,9,9.72,.05,z,edgeMat)}
 const positions=[{z:-9,x:0},{z:-31,x:2.1},{z:-53,x:2.1},{z:-76,x:-1.6},{z:-99,x:-1.6}];
 positions.forEach((p,i)=>makePortal(p.z,p.x,i));
 buildProjectWalls();
 for(let z=4;z>-110;z-=10){addPlant(scene,-8.5,z,.85);addPlant(scene,8.5,z-4,.9)}
 // Suspended light fins and warm discs above the route.
 for(let z=-3;z>-119;z-=22){const disc=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,.06,48),new THREE.MeshBasicMaterial({color:0xd9e58b,transparent:true,opacity:.13}));disc.position.set(0,5.3,z);scene.add(disc);box(scene,7,.08,.08,0,5.6,z,edgeMat)}
 // The route alternates sides to bring each wall exhibit into view, then opens into a long approach to the oval office.
 const route=[new THREE.Vector3(0,1.05,14),new THREE.Vector3(0,1.1,3)];
 for(let i=0;i<wallProjects.length;i++){const side=i%2===0?-1:1,z=-9-i*13.1;route.push(new THREE.Vector3(side*3.35,1.12,z+4.5));route.push(new THREE.Vector3(side*3.55,1.12,z-4.2));}
 route.push(new THREE.Vector3(0,1.1,-111),new THREE.Vector3(0,1.1,-119),new THREE.Vector3(0,1.1,-126),new THREE.Vector3(0,1.1,-131));
 worldPath=new THREE.CatmullRomCurve3(route,false,'centripetal');
 buildOffice();
}
function readScroll(){const max=document.documentElement.scrollHeight-innerHeight;scrollTarget=max>0?clamp(scrollY/max,0,1):0;const progress=document.querySelector('.progress span');if(progress)progress.style.width=(scrollTarget*100)+'%';const counter=document.querySelector('.scene-counter b');if(counter){const active=Math.min(5,Math.floor(scrollTarget*5)+1);counter.textContent=String(active).padStart(2,'0')}}
function render(){raf=requestAnimationFrame(render);scrollEase=THREE.MathUtils.damp(scrollEase,scrollTarget,reduced?100:3.5,clock.getDelta());const p=worldPath.getPointAt(scrollEase);const ahead=worldPath.getPointAt(Math.min(.999,scrollEase+.012));camera.position.copy(p);let look=ahead.clone();let nearest=null,nearestDistance=Infinity;wallCards.forEach(card=>{const distance=camera.position.distanceTo(card.group.position);if(distance<nearestDistance){nearestDistance=distance;nearest=card}});if(nearest&&nearestDistance<13)look.lerp(nearest.group.position.clone().add(new THREE.Vector3(0,.1,0)),.58);camera.lookAt(look);camera.rotation.z=Math.sin(scrollEase*Math.PI*4)*.004;
 wallCards.forEach(card=>{const distance=camera.position.distanceTo(card.group.position);const focus=1-clamp((distance-4)/13,0,1);const scale=card.base*(.94+focus*.13);card.group.scale.setScalar(scale);card.group.position.y=1.25+Math.sin(clock.elapsedTime*.8+card.index)*.025;card.glow.intensity=1.2+focus*3.8});
 renderer.render(scene,camera)}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<650?1.15:1.6))}
function init(){try{buildWorld();clock=new THREE.Clock();readScroll();addEventListener('scroll',readScroll,{passive:true});addEventListener('resize',resize,{passive:true});render();document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else render()})}catch(error){console.warn('Gallery scene unavailable; page content remains accessible.',error);canvas.style.display='none'}}
const menuButton=document.querySelector('.menu'),menu=document.querySelector('.mobile-nav');if(menuButton&&menu){menuButton.addEventListener('click',()=>{const open=menu.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open))});menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');menuButton.setAttribute('aria-expanded','false')}))}
init();
