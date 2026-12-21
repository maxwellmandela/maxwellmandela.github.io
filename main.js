import * as THREE from 'three';
const canvas=document.querySelector('#world');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile=matchMedia('(max-width: 700px)').matches;
let renderer,scene,camera,group,frame;
function start(){
 try{
  renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!mobile,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.2:1.6));renderer.setSize(innerWidth,innerHeight);
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,100);camera.position.z=12;
  group=new THREE.Group();scene.add(group);
  const shell=new THREE.Mesh(new THREE.IcosahedronGeometry(2.5,1),new THREE.MeshBasicMaterial({color:0x8db6a7,wireframe:true,transparent:true,opacity:.2}));
  shell.position.set(3.2,.2,-1.5);group.add(shell);
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.55,1),new THREE.MeshBasicMaterial({color:0xc8f169,wireframe:true,transparent:true,opacity:.13}));core.position.copy(shell.position);group.add(core);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(3.15,.006,5,120),new THREE.MeshBasicMaterial({color:0x76d8e6,transparent:true,opacity:.38}));ring.position.copy(shell.position);ring.rotation.set(1.08,.4,-.3);group.add(ring);
  const coords=new Float32Array(360*3);for(let i=0;i<360;i++){coords[i*3]=(Math.random()-.5)*25;coords[i*3+1]=(Math.random()-.5)*16;coords[i*3+2]=(Math.random()-.5)*12-2}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(coords,3));scene.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xb9d4c7,size:.018,transparent:true,opacity:.6})));
  const clock=new THREE.Clock();
  function draw(){frame=requestAnimationFrame(draw);const t=clock.getElapsedTime();if(!reduced){group.rotation.y=t*.055;group.rotation.x=Math.sin(t*.13)*.08;shell.rotation.y=t*.08;core.rotation.y=-t*.1;ring.rotation.z=t*.035}renderer.render(scene,camera)}
  draw();addEventListener('resize',resize,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(frame);else draw()});
 }catch(e){canvas.style.display='none';console.warn('WebGL unavailable; static portfolio remains available.',e)}
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?1.2:1.6))}
const toggle=document.querySelector('.menu'),menu=document.querySelector('.mobile-nav');
toggle.addEventListener('click',()=>{const open=menu.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});
menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');toggle.setAttribute('aria-expanded','false')}));
document.querySelector('#year').textContent=new Date().getFullYear();
function reveals(){if(!window.gsap||!window.ScrollTrigger||reduced)return;gsap.registerPlugin(ScrollTrigger);gsap.utils.toArray('.project,.craft-grid>div,.about-copy,.section-head').forEach(el=>gsap.from(el,{y:25,opacity:0,duration:.65,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 88%',once:true}}));gsap.to('.hero-copy',{y:-30,opacity:.82,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}})}
start();addEventListener('load',reveals,{once:true});