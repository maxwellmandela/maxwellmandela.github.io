import * as THREE from 'three';
const canvas=document.querySelector('#world');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile=matchMedia('(max-width: 700px)').matches;
const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
const scrollMotion={scale:.58,x:3.05,y:.08,twist:0,tilt:0,cameraZ:15.5,cameraX:0,lookX:1.2,particle:1};
let renderer,scene,camera,system,clock,raf=0,drag=false,lastX=0,lastY=0,rotX=0,rotY=0,focusTarget=null,world;
const departments=[
 {id:'systems',name:'Systems & Architecture',color:0x43d5ee,projects:['MobiPOS','FLIP — Repairs & Legal','MyResQue']},
 {id:'intelligence',name:'Intelligence & Data',color:0xa99aff,projects:['Datawise','AIFit Africa']},
 {id:'product',name:'Product Engineering',color:0xffbd62,projects:['AIFit Africa','RoleNext','Briefs & Bytes']},
 {id:'worlds',name:'Experimental Worlds',color:0x75e0ad,projects:['XpressMadness','3D Shopping Game']}
];
const material=(color,roughness=.35,metalness=.55)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function addGlow(parent,color,scale,opacity){const m=new THREE.Mesh(new THREE.SphereGeometry(scale,24,18),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));parent.add(m);return m}
function makeOrbit(parent,radius,color,tilt=0.8,opacity=.3){const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,.009,6,180),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));mesh.rotation.set(tilt,.2,.1);parent.add(mesh);return mesh}
function build(){
 scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x07111b,.012);
 camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,120);camera.position.set(0,0,13);
 renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!mobile,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.25:1.8));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 scene.add(new THREE.AmbientLight(0x7798b4,.85));
 const key=new THREE.PointLight(0xffb75c,75,24);key.position.set(2,3,5);scene.add(key);
 const rim=new THREE.PointLight(0x168bd5,65,26);rim.position.set(-5,-2,3);scene.add(rim);
 const systemRoot=new THREE.Group();scene.add(systemRoot);system=systemRoot;
 const core=new THREE.Group();system.add(core);
 const sun=new THREE.Mesh(new THREE.IcosahedronGeometry(.58,4),new THREE.MeshStandardMaterial({color:0xffbd64,emissive:0xff8b26,emissiveIntensity:2.4,roughness:.3,metalness:.1}));core.add(sun);
 addGlow(core,0xffa438,.92,.16);addGlow(core,0xffd18a,1.28,.055);
 const corona=new THREE.Group();core.add(corona);
 for(let i=0;i<4;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.9+i*.13,.012,6,160),new THREE.MeshBasicMaterial({color:i%2?0x54d6f1:0xffbb61,transparent:true,opacity:.48-i*.06}));r.rotation.set(.5+i*.4,.3+i*.6,.1+i*.25);corona.add(r)}
 const planets=[];
 departments.forEach((d,i)=>{
  const orbital=new THREE.Group();system.add(orbital);
  const radius=1.75+i*.62, tilt=.62+i*.13;
  makeOrbit(orbital,radius,d.color,tilt,.24);
  const planetRig=new THREE.Group();orbital.add(planetRig);
  const planet=new THREE.Group();planetRig.add(planet);
  const size=.24+(i%2)*.08;
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(size,36,28),material(d.color,.24,.72));planet.add(sphere);
  const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(size*1.28,28,20),new THREE.MeshBasicMaterial({color:d.color,transparent:true,opacity:.12,side:THREE.BackSide,depthWrite:false}));planet.add(atmosphere);
  const cloud=new THREE.Mesh(new THREE.IcosahedronGeometry(size*1.025,2),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.12}));planet.add(cloud);
  addGlow(planet,d.color,size*1.9,.11);
  if(i===0||i===2){const ring=new THREE.Mesh(new THREE.TorusGeometry(size*1.55,.035,6,90),new THREE.MeshStandardMaterial({color:i===0?0x9bd8e5:0xe7b879,transparent:true,opacity:.68,metalness:.7,roughness:.3}));ring.rotation.x=1.15;planet.add(ring)}
  const moonOrbit=new THREE.Group();planet.add(moonOrbit);makeOrbit(moonOrbit,size*2.05,0xd7e8f1,.95,.24);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(.045,14,12),material(0xd7e8f1,.3,.6));moon.position.x=size*2.05;moonOrbit.add(moon);
  planet.userData.department=d;
  planetRig.userData={radius,phase:i*Math.PI*.5,speed:(i%2?-.19:.15)*(1+i*.14),tilt};
  planets.push({planet,planetRig,moonOrbit,d});
 });
 // Dust/asteroid bands make the orbital plane feel inhabited.
 const asteroidCount=mobile?170:420, asteroidPositions=new Float32Array(asteroidCount*3), asteroidSizes=new Float32Array(asteroidCount);
 for(let i=0;i<asteroidCount;i++){const a=Math.random()*Math.PI*2,r=3.3+Math.random()*1.2;asteroidPositions[i*3]=Math.cos(a)*r;asteroidPositions[i*3+1]=Math.sin(a)*r*.64;asteroidPositions[i*3+2]=(Math.random()-.5)*.6;asteroidSizes[i]=Math.random()}
 const asteroidGeo=new THREE.BufferGeometry();asteroidGeo.setAttribute('position',new THREE.BufferAttribute(asteroidPositions,3));const asteroidBelt=new THREE.Points(asteroidGeo,new THREE.PointsMaterial({color:0xe7b77c,size:mobile?.018:.025,transparent:true,opacity:.72,sizeAttenuation:true}));system.add(asteroidBelt);
 const starCount=mobile?360:1000,starsPos=new Float32Array(starCount*3),starColors=new Float32Array(starCount*3);
 for(let i=0;i<starCount;i++){starsPos[i*3]=(Math.random()-.5)*36;starsPos[i*3+1]=(Math.random()-.5)*23;starsPos[i*3+2]=(Math.random()-.5)*20-4;const c=new THREE.Color().setHSL(.52+Math.random()*.12,.35,.55+Math.random()*.4);starColors.set([c.r,c.g,c.b],i*3)}
 const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(starsPos,3));starGeo.setAttribute('color',new THREE.BufferAttribute(starColors,3));
 const starField=new THREE.Points(starGeo,new THREE.PointsMaterial({size:mobile?.025:.035,vertexColors:true,transparent:true,opacity:.9,sizeAttenuation:true}));scene.add(starField);
 // A luminous nebula made from layered translucent clouds.
 const nebula=new THREE.Group();scene.add(nebula);
 for(let i=0;i<12;i++){const cloud=new THREE.Mesh(new THREE.PlaneGeometry(2.4+Math.random()*2,1.2+Math.random()*1.8),new THREE.MeshBasicMaterial({color:i%2?0x17618c:0x543d82,transparent:true,opacity:.025+Math.random()*.025,depthWrite:false,side:THREE.DoubleSide}));cloud.position.set((Math.random()-.5)*17,(Math.random()-.5)*10,-5-Math.random()*5);cloud.rotation.z=Math.random()*Math.PI;nebula.add(cloud)}
 return {core,corona,planets,asteroidBelt,starField,nebula,raycaster:new THREE.Raycaster(),pointer:new THREE.Vector2()};
}
function universeProgress(){const stage=document.querySelector('.universe-stage');if(!stage)return 0;const r=stage.getBoundingClientRect(),center=r.top+r.height*.5;return 1-clamp(Math.abs(center-innerHeight*.5)/(innerHeight*.95),0,1)}
function animate(){
 raf=requestAnimationFrame(animate);const t=clock.getElapsedTime(),u=world;
 if(!drag&&focusTarget===null)rotY+=.00065;
 // The scroll story drives the camera and orbital field through each chapter.
 system.rotation.y=lerp(system.rotation.y,rotY+scrollMotion.twist,.035);
 system.rotation.x=lerp(system.rotation.x,rotX+scrollMotion.tilt,.035);
 system.scale.setScalar(lerp(system.scale.x,scrollMotion.scale,.045));
 system.position.x=lerp(system.position.x,mobile?scrollMotion.x*.35:scrollMotion.x,.035);
 system.position.y=lerp(system.position.y,scrollMotion.y,.035);
 u.core.rotation.y=t*.17;u.core.rotation.x=Math.sin(t*.31)*.11;
 u.core.scale.setScalar(1+Math.sin(t*1.25)*.025);
 u.corona.rotation.y=-t*.08;u.corona.rotation.x=t*.045;
 u.planets.forEach(({planet,planetRig,moonOrbit},i)=>{const q=planetRig.userData,a=q.phase+t*q.speed;planetRig.position.set(Math.cos(a)*q.radius,Math.sin(a)*q.radius*q.tilt,Math.sin(a*1.35+i)*.28);planet.rotation.y=t*(.22+i*.07);planet.rotation.z=Math.sin(t*.4+i)*.09;moonOrbit.rotation.y=t*(.8+i*.2)});
 u.asteroidBelt.rotation.z=t*.018+scrollMotion.twist*.08;
 u.starField.rotation.y=t*.002+scrollMotion.twist*.025;
 u.starField.rotation.x=scrollMotion.tilt*.08;
 u.nebula.rotation.z=Math.sin(t*.04)*.015+scrollMotion.twist*.035;
 u.nebula.scale.setScalar(lerp(u.nebula.scale.x,scrollMotion.particle,.035));
 camera.position.x=lerp(camera.position.x,scrollMotion.cameraX,.025);
 camera.position.y=lerp(camera.position.y,Math.sin(t*.18)*.09+scrollMotion.y*.18,.025);
 camera.position.z=lerp(camera.position.z,scrollMotion.cameraZ,.025);
 camera.lookAt(scrollMotion.lookX,0,0);
 // A subtle breathing glow remains visible as the scene changes scale.
 u.core.children[1].material.opacity=.12+Math.sin(t*1.8)*.035;
 renderer.render(scene,camera);
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?1.25:1.8))}
function focusDepartment(id){const d=departments.find(x=>x.id===id);if(!d)return;document.querySelectorAll('[data-focus]').forEach(b=>b.classList.toggle('active',b.dataset.focus===id));document.querySelector('#universe-hint').textContent=d.name+' · '+d.projects.join(' / ');document.querySelectorAll('.project').forEach(card=>{const name=card.querySelector('h3')?.textContent||'';card.classList.toggle('department-match',d.projects.some(p=>name.includes(p)||p.includes(name)))});rotY+=.42;document.querySelector('#work').scrollIntoView({behavior:reduced?'auto':'smooth'});setTimeout(()=>{const first=document.querySelector('.project.department-match');first?.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'})},500)}
function init3D(){
 try{world=build();clock=new THREE.Clock();if(!reduced)animate();else renderer.render(scene,camera);
  addEventListener('resize',resize,{passive:true});
  const stage=document.querySelector('.universe-stage');
  stage.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;stage.setPointerCapture(e.pointerId)});
  stage.addEventListener('pointermove',e=>{if(!drag)return;rotY+=(e.clientX-lastX)*.007;rotX=clamp(rotX+(e.clientY-lastY)*.004,-.65,.65);lastX=e.clientX;lastY=e.clientY});
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>stage.addEventListener(type,()=>drag=false));
  stage.addEventListener('click',e=>{const rect=canvas.getBoundingClientRect();world.pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);world.raycaster.setFromCamera(world.pointer,camera);const hits=world.raycaster.intersectObjects(world.planets.map(p=>p.planet),true);if(hits.length){let obj=hits[0].object;while(obj&&!obj.userData.department)obj=obj.parent;if(obj?.userData.department)focusDepartment(obj.userData.department.id)}});
  document.querySelectorAll('[data-focus]').forEach(b=>b.addEventListener('click',()=>focusDepartment(b.dataset.focus)));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else if(!reduced)animate()});
 }catch(error){console.warn('3D scene unavailable; keeping the portfolio content visible.',error);canvas.style.display='none'}
}
const menuButton=document.querySelector('.menu'),menu=document.querySelector('.mobile-nav');
menuButton.addEventListener('click',()=>{const open=menu.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open))});
menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');menuButton.setAttribute('aria-expanded','false')}));
document.querySelector('#year').textContent=new Date().getFullYear();
function revealContent(){
 if(!window.gsap||!window.ScrollTrigger||reduced)return;
 gsap.registerPlugin(ScrollTrigger);
 // A single scrubbed camera journey: orbit -> dive -> project fly-through -> energy field.
 const story=gsap.timeline({scrollTrigger:{trigger:'main',start:'top top',end:'bottom bottom',scrub:1.15}});
 story.to(scrollMotion,{scale:1.05,x:2.2,y:-.15,twist:.55,tilt:.12,cameraZ:12.2,cameraX:0,lookX:1.2,particle:1.2,ease:'none'},.12)
  .to(scrollMotion,{scale:2.85,x:-1.25,y:.12,twist:2.35,tilt:.48,cameraZ:8.1,cameraX:.15,lookX:0,particle:1.9,ease:'none'},.29)
  .to(scrollMotion,{scale:1.05,x:3.25,y:.15,twist:3.75,tilt:-.32,cameraZ:13.6,cameraX:-.35,lookX:-.2,particle:1.05,ease:'none'},.48)
  .to(scrollMotion,{scale:2.15,x:-2.1,y:-.7,twist:5.55,tilt:.72,cameraZ:10,cameraX:.2,lookX:0,particle:1.65,ease:'none'},.7)
  .to(scrollMotion,{scale:3.35,x:1.75,y:1.05,twist:7.25,tilt:-.42,cameraZ:8.4,cameraX:-.25,lookX:0,particle:2.1,ease:'none'},.86)
  .to(scrollMotion,{scale:.48,x:0,y:0,twist:9.4,tilt:0,cameraZ:17,cameraX:0,lookX:0,particle:.82,ease:'none'},.98);
 // Editorial reveals with depth and directional movement, not generic fade-ups.
 gsap.from('.intro h2',{y:90,rotateX:-9,transformOrigin:'50% 100%',opacity:0,filter:'blur(12px)',duration:1.2,ease:'power4.out',scrollTrigger:{trigger:'#intro',start:'top 78%',once:true}});
 gsap.utils.toArray('.section-head').forEach((el,i)=>gsap.from(el,{x:i%2?-65:65,y:35,opacity:0,rotateY:i%2?7:-7,duration:1.05,ease:'power4.out',scrollTrigger:{trigger:el,start:'top 82%',once:true}}));
 gsap.utils.toArray('.project').forEach((el,i)=>gsap.from(el,{y:110,opacity:0,rotateX:i%2?9:-7,rotateY:i%2?-5:5,scale:.92,transformOrigin:'50% 50%',duration:1.15,ease:'power4.out',scrollTrigger:{trigger:el,start:'top 88%',once:true}}));
 gsap.utils.toArray('.craft-grid>div').forEach((el,i)=>gsap.from(el,{y:90,opacity:0,rotateX:14,delay:i*.06,duration:1,ease:'power4.out',scrollTrigger:{trigger:'.craft-grid',start:'top 82%',once:true}}));
 gsap.from('.about-coordinate',{scale:.72,rotation:-14,opacity:0,filter:'blur(10px)',duration:1.3,ease:'back.out(1.5)',scrollTrigger:{trigger:'#about',start:'top 72%',once:true}});
 gsap.from('.about-copy',{x:90,opacity:0,rotateY:-8,duration:1.1,ease:'power4.out',scrollTrigger:{trigger:'.about-copy',start:'top 82%',once:true}});
 gsap.from('.contact h2',{y:120,skewY:8,opacity:0,clipPath:'inset(0 0 100% 0)',duration:1.2,ease:'power4.out',scrollTrigger:{trigger:'#contact',start:'top 78%',once:true}});
 ScrollTrigger.refresh();
}
init3D();addEventListener('load',revealContent,{once:true});
