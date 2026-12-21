import * as THREE from 'three';
const canvas=document.querySelector('#world'), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, mobile=matchMedia('(max-width: 700px)').matches;
let renderer,scene,camera,system,clock,raf=0,drag=false,lastX=0,lastY=0,targetRotX=0,targetRotY=0,scrollProgress=0;
const clamp=THREE.MathUtils.clamp, mix=THREE.MathUtils.lerp;
const departments=[
 {id:'systems',name:'Systems & Architecture',color:0x42c8e8,projects:['MobiPOS','FLIP — Repairs & Legal','MyResQue'],section:'#work'},
 {id:'intelligence',name:'Intelligence & Data',color:0x9a8bff,projects:['Datawise','AIFit Africa'],section:'#work'},
 {id:'product',name:'Product Engineering',color:0xe9a64d,projects:['AIFit Africa','RoleNext','Briefs & Bytes'],section:'#work'},
 {id:'worlds',name:'Experimental Worlds',color:0x70d6a5,projects:['XpressMadness','3D Shopping Game'],section:'#work'}
];
function mat(color,roughness=.35,metalness=.5){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function line(points,color,opacity=.25){const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity}));system.add(l)}
function build(){
 scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x07111b,.018);
 camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,100);camera.position.set(0,0,13);
 renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!mobile,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1:1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 scene.add(new THREE.AmbientLight(0x8db6c8,1.15));
 const gold=new THREE.PointLight(0xffa947,48,18);gold.position.set(3,2,4);scene.add(gold);
 const blue=new THREE.PointLight(0x168fd1,35,20);blue.position.set(-4,-2,2);scene.add(blue);
 system=new THREE.Group();scene.add(system);system.position.set(innerWidth<700?0:2.5,-.05,-.8);
 const core=new THREE.Group();system.add(core);
 const sun=new THREE.Mesh(new THREE.IcosahedronGeometry(.78,2),new THREE.MeshBasicMaterial({color:0xffb34f}));
 core.add(sun);
 const halo=new THREE.Mesh(new THREE.SphereGeometry(1.02,32,24),new THREE.MeshBasicMaterial({color:0xffa43a,transparent:true,opacity:.09,side:THREE.BackSide}));core.add(halo);
 for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.2+i*.18,.008,6,120),new THREE.MeshBasicMaterial({color:i===1?0x42c8e8:0xffb45c,transparent:true,opacity:.55-i*.1}));ring.rotation.set(.8+i*.4,.3+i*.55,.2);core.add(ring)}
 const planets=[],rays=new THREE.Raycaster(),pointer=new THREE.Vector2();
 departments.forEach((d,i)=>{
   const orbit=new THREE.Group();system.add(orbit);
   const radius=2.1+i*.58;
   const track=new THREE.Mesh(new THREE.TorusGeometry(radius,.006,5,160),new THREE.MeshBasicMaterial({color:d.color,transparent:true,opacity:.22}));track.rotation.set(.9+i*.22,.25+i*.3,.1);orbit.add(track);
   const group=new THREE.Group();orbit.add(group);
   const planet=new THREE.Mesh(new THREE.IcosahedronGeometry(.28+(i%2)*.07,2),mat(d.color,.22,.7));planet.userData.department=d;
   group.add(planet);
   const glow=new THREE.Mesh(new THREE.SphereGeometry(.43+(i%2)*.05,20,16),new THREE.MeshBasicMaterial({color:d.color,transparent:true,opacity:.13}));group.add(glow);
   const moon=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),new THREE.MeshBasicMaterial({color:0xffffff}));moon.position.set(.5,.12,.1);group.add(moon);
   group.userData={radius,phase:i*Math.PI*.5,speed:(i%2?-.12:.1)*(1+i*.12),tilt:.68+i*.1};planets.push({orbit,group,planet,d});
   const points=[];for(let j=0;j<=120;j++){const a=j/120*Math.PI*2;points.push(new THREE.Vector3(Math.cos(a)*radius,Math.sin(a)*radius*.7,0))}
   line(points,d.color,.1);
 });
 const starCount=mobile?220:520,positions=new Float32Array(starCount*3);
 for(let i=0;i<starCount;i++){positions[i*3]=(Math.random()-.5)*24;positions[i*3+1]=(Math.random()-.5)*16;positions[i*3+2]=(Math.random()-.5)*12-3}
 const stars=new THREE.BufferGeometry();stars.setAttribute('position',new THREE.BufferAttribute(positions,3));scene.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0xa7d8eb,size:.025,transparent:true,opacity:.6})));
 return {core,planets,rays,pointer};
}
let world;
function updateScroll(){const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);scrollProgress=clamp(scrollY/max,0,1)}
function draw(){raf=requestAnimationFrame(draw);const t=clock.getElapsedTime(),w=world;
 if(!drag){targetRotY+=.0009}
 system.rotation.y=mix(system.rotation.y,targetRotY,.035);system.rotation.x=mix(system.rotation.x,targetRotX,.035);
 w.core.rotation.y=t*.12;w.core.rotation.x=Math.sin(t*.2)*.08;
 w.planets.forEach(({group},i)=>{const u=group.userData,a=u.phase+t*u.speed;group.position.set(Math.cos(a)*u.radius,Math.sin(a)*u.radius*u.tilt,Math.sin(a*1.7+i)*.45)});
 camera.position.y=mix(camera.position.y,-scrollProgress*.55,.02);camera.position.z=mix(camera.position.z,13-scrollProgress*.7,.02);camera.lookAt(0,0,0);
 renderer.render(scene,camera);
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?1:1.5));system.position.x=innerWidth<700?0:2.5}
function setFocus(id){const d=departments.find(x=>x.id===id);if(!d)return;document.querySelectorAll('[data-focus]').forEach(b=>b.classList.toggle('active',b.dataset.focus===id));document.querySelector('#universe-hint').textContent=d.name+' · '+d.projects.join(' / ');targetRotY+=.45;document.querySelector('#work').scrollIntoView({behavior:reduced?'auto':'smooth'});document.querySelectorAll('.project').forEach(card=>{const title=card.querySelector('h3')?.textContent||'';card.classList.toggle('department-match',d.projects.some(p=>title.includes(p)||p.includes(title)))})}
function init(){try{world=build();clock=new THREE.Clock();if(reduced)renderer.render(scene,camera);else draw();
 addEventListener('resize',resize,{passive:true});addEventListener('scroll',updateScroll,{passive:true});updateScroll();
 const interactionSurface=document.querySelector('.universe-stage');
 interactionSurface.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;interactionSurface.setPointerCapture(e.pointerId)});
 interactionSurface.addEventListener('pointermove',e=>{if(!drag)return;targetRotY+=(e.clientX-lastX)*.006;targetRotX=clamp(targetRotX+(e.clientY-lastY)*.004,-.55,.55);lastX=e.clientX;lastY=e.clientY});
 interactionSurface.addEventListener('pointerup',()=>drag=false);interactionSurface.addEventListener('pointercancel',()=>drag=false);
 interactionSurface.addEventListener('click',e=>{const r=canvas.getBoundingClientRect();world.pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);world.rays.setFromCamera(world.pointer,camera);const hits=world.rays.intersectObjects(world.planets.map(p=>p.planet),false);if(hits.length){const d=hits[0].object.userData.department;setFocus(d.id)}});
 document.querySelectorAll('[data-focus]').forEach(b=>b.addEventListener('click',()=>setFocus(b.dataset.focus)));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else if(!reduced)draw()});
 }catch(e){canvas.style.display='none';console.warn('3D universe unavailable; content remains accessible.',e)}}
const toggle=document.querySelector('.menu'),menu=document.querySelector('.mobile-nav');
toggle.addEventListener('click',()=>{const open=menu.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});
menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');toggle.setAttribute('aria-expanded','false')}));
document.querySelector('#year').textContent=new Date().getFullYear();
function reveals(){if(!window.gsap||!window.ScrollTrigger||reduced)return;gsap.registerPlugin(ScrollTrigger);gsap.utils.toArray('.project,.craft-grid>div,.about-copy,.section-head').forEach(el=>gsap.from(el,{y:34,opacity:0,duration:.8,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 88%',once:true}}))}
init();addEventListener('load',reveals,{once:true});
