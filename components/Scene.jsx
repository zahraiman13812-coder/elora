'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
export default function Scene({images=[]}){
 const host=useRef(null),ctl=useRef(null),fallbackDrag=useRef(null);const [index,setIndex]=useState(0),[failed,setFailed]=useState(false);
 const key=images.map(x=>x.image).join('|');
 useEffect(()=>{const el=host.current;if(!el||!images.length)return;let renderer;const canvas=document.createElement('canvas');const context=canvas.getContext('webgl2',{antialias:true,alpha:true});if(!context){setFailed(true);return}try{renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:true})}catch{setFailed(true);return}
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,80);camera.position.set(0,1.5,8.5);camera.lookAt(0,.35,0);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x000000,0);el.appendChild(renderer.domElement);
 scene.add(new THREE.AmbientLight(0xfff0da,2.1));const dl=new THREE.DirectionalLight(0xffe6c3,3);dl.position.set(-4,7,5);scene.add(dl);
 const group=new THREE.Group();scene.add(group);const loader=new THREE.TextureLoader();const materials=[];const textures=[];const geometry=[];
 const base=new THREE.Mesh(new THREE.CylinderGeometry(3,3,.16,80),new THREE.MeshStandardMaterial({color:0xbba68c,roughness:.7,metalness:.1}));base.position.y=-1.85;scene.add(base);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(2.95,.016,8,90),new THREE.MeshStandardMaterial({color:0x9f805a,metalness:.8,roughness:.3}));ring.rotation.x=Math.PI/2;ring.position.y=-1.75;scene.add(ring);
 const n=images.length;const rad=Math.max(2.0,n*.46);
 images.forEach((p,i)=>{const a=i*2*Math.PI/n;const panel=new THREE.Group();panel.position.set(Math.sin(a)*rad,0,Math.cos(a)*rad);panel.rotation.y=a;
 const g=new THREE.BoxGeometry(1.69,2.54,.085),m=new THREE.MeshStandardMaterial({color:0xe9ded0,roughness:.85});geometry.push(g);materials.push(m);panel.add(new THREE.Mesh(g,m));
 const tex=loader.load(p.image);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const im=new THREE.MeshBasicMaterial({map:tex,color:0xffffff});materials.push(im);const pg=new THREE.PlaneGeometry(1.54,2.2);geometry.push(pg);const poster=new THREE.Mesh(pg,im);poster.position.set(0,.08,.049);panel.add(poster);group.add(panel);
 });
 let target=0,current=0,frame=0,drag=null,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const go=delta=>{target+=delta;setIndex(((target%n)+n)%n)};ctl.current=go;
 const size=()=>{const {clientWidth:w,clientHeight:h}=el;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=w<500?10.3:8.5;camera.updateProjectionMatrix()}};const observer=new ResizeObserver(size);observer.observe(el);size();
 const animate=()=>{frame=requestAnimationFrame(animate);current+=(-target*2*Math.PI/n-current)*(reduce?1:.09);group.rotation.y=current;renderer.render(scene,camera)};animate();
 const down=e=>{drag=e.clientX;el.setPointerCapture(e.pointerId)};const up=e=>{if(drag!==null&&Math.abs(e.clientX-drag)>25)go(e.clientX>drag?-1:1);drag=null};const cancel=()=>{drag=null};el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',cancel);
 return()=>{cancelAnimationFrame(frame);observer.disconnect();el.removeEventListener('pointerdown',down);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',cancel);geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());base.geometry.dispose();base.material.dispose();ring.geometry.dispose();ring.material.dispose();renderer.dispose();renderer.domElement.remove();ctl.current=null}
 },[key]);
 function nav(d){if(ctl.current)ctl.current(d);else setIndex(i=>((i+d)%images.length+images.length)%images.length)}
 if(!images.length)return null;
 return <div className="scene-wrap"><div className="scene-viewport" ref={host} tabIndex={0} aria-label="ویترین چرخان سه‌بعدی" onPointerDown={e=>{if(failed)fallbackDrag.current=e.clientX}} onPointerUp={e=>{if(failed&&fallbackDrag.current!==null&&Math.abs(e.clientX-fallbackDrag.current)>25)nav(e.clientX>fallbackDrag.current?-1:1);fallbackDrag.current=null}} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();nav(e.key==='ArrowLeft'?1:-1)}}}>{failed&&<div className="css-showroom"><div className="css-ring" style={{transform:'translateZ(-170px) rotateY('+(-index*360/images.length)+'deg)'}}>{images.map((p,i)=><div className="css-panel" key={p.id} style={{transform:'rotateY('+(i*360/images.length)+'deg) translateZ(170px)'}}><img src={p.image} alt={p.name}/><span>{p.name}</span></div>)}</div></div>}</div><div className="scene-controls"><button onClick={()=>nav(-1)} aria-label="مدل قبلی">‹</button><span>{images[index]?.name}</span><button onClick={()=>nav(1)} aria-label="مدل بعدی">›</button></div><p className="scene-help">با لمس، کشیدن یا کلیدهای جهت، ویترین را بچرخانید.</p></div>
}
