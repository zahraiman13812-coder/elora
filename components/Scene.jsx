'use client';
import {useEffect,useRef,useState} from 'react';
import {ChevronRight,ChevronLeft,ZoomIn,ZoomOut,RotateCcw,Move3d,ArrowLeft} from 'lucide-react';
import * as THREE from 'three';
export default function Scene({images=[],immersive=false,onProduct}){
 const host=useRef(null),ctl=useRef(null),drag=useRef(null);const [index,setIndex]=useState(0),[failed,setFailed]=useState(false),[zoom,setZoom]=useState(1);
 const key=images.map(x=>x.image).join('|');const n=images.length;
 useEffect(()=>{const el=host.current;if(!el||!n)return;let renderer;setIndex(0);setZoom(1);
 const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{antialias:true,alpha:true});
 if(!context){setFailed(true);return}try{renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:true})}catch{setFailed(true);return}
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,80);camera.position.set(0,1.3,9.3);camera.lookAt(0,.35,0);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;el.appendChild(renderer.domElement);
 scene.add(new THREE.AmbientLight(0xffefd7,1.65));const dl=new THREE.DirectionalLight(0xffeed9,3.2);dl.position.set(-5,8,7);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);dl.shadow.camera.left=-7;dl.shadow.camera.right=7;dl.shadow.camera.top=7;dl.shadow.camera.bottom=-7;scene.add(dl);const fill=new THREE.PointLight(0xffebce,18,16);fill.position.set(4,4,-3);scene.add(fill);
 const group=new THREE.Group();scene.add(group);const loader=new THREE.TextureLoader();const materials=[],textures=[],geometry=[];
 function mesh(g,m,parent=scene){geometry.push(g);materials.push(m);const o=new THREE.Mesh(g,m);parent.add(o);return o}
 const stone=new THREE.MeshStandardMaterial({color:0xc2ad92,roughness:.72,metalness:.08}),gold=new THREE.MeshStandardMaterial({color:0xa18258,roughness:.25,metalness:.78}),ivory=new THREE.MeshStandardMaterial({color:0xf2e5d2,roughness:.76});
 const base=mesh(new THREE.CylinderGeometry(3.55,3.7,.28,96),stone);base.position.y=-1.85;base.receiveShadow=true;
 const top=mesh(new THREE.CylinderGeometry(3.38,3.38,.09,96),ivory);top.position.y=-1.66;top.receiveShadow=true;
 for(const radius of [3.38,3.48]){const r=mesh(new THREE.TorusGeometry(radius,.025,8,100),gold);r.rotation.x=Math.PI/2;r.position.y=-1.60;}
 const arch=mesh(new THREE.TorusGeometry(3.18,.065,12,100,Math.PI),gold);arch.position.set(0,-1.62,-2.9);
 for(const x of [-3.18,3.18]){const post=mesh(new THREE.CylinderGeometry(.065,.065,1.7,12),gold);post.position.set(x,-.78,-2.9)}
 const floor=mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.16}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.02;floor.receiveShadow=true;
 const rad=Math.max(2.0,n*.47);
 images.forEach((p,i)=>{const a=i*2*Math.PI/n,panel=new THREE.Group();panel.position.set(Math.sin(a)*rad,0,Math.cos(a)*rad);panel.rotation.y=a;group.add(panel);
 const frame=mesh(new THREE.BoxGeometry(1.79,2.77,.10),gold,panel);frame.castShadow=true;
 const board=mesh(new THREE.BoxGeometry(1.72,2.70,.11),ivory,panel);
 const tex=loader.load(p.image,undefined,undefined,()=>{});tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const poster=mesh(new THREE.PlaneGeometry(1.58,2.33),new THREE.MeshBasicMaterial({map:tex,color:0xffffff}),panel);poster.position.set(0,.06,.062);
 const pedestal=mesh(new THREE.CylinderGeometry(.89,1.05,.14,48),stone,panel);pedestal.position.y=-1.52;pedestal.castShadow=true;
 });
 // An original procedural silk ribbon, moving subtly behind the product display.
 const fabricGeometry=new THREE.PlaneGeometry(5.1,1.1,64,16);const pos=fabricGeometry.attributes.position;
 const silk=mesh(fabricGeometry,new THREE.MeshStandardMaterial({color:0xe9d5b9,metalness:.12,roughness:.42,side:THREE.DoubleSide}),scene);silk.position.set(0,2.0,-3.05);silk.rotation.z=-.1;
 let target=0,current=0,frame=0,dragX=null,desiredZoom=1,actualZoom=1,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,isDisposed=false;
 const go=delta=>{target+=delta;setIndex(((Math.round(target)%n)+n)%n)};ctl.current={go,zoom(z){desiredZoom=z},reset(){target=0;setIndex(0);desiredZoom=1;}};
 const size=()=>{const {clientWidth:w,clientHeight:h}=el;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}};const observer=new ResizeObserver(size);observer.observe(el);size();
 const visibility=new IntersectionObserver(entries=>visible=entries[0]?.isIntersecting??true);visibility.observe(el);
 const animate=(t=0)=>{if(isDisposed)return;frame=requestAnimationFrame(animate);if(!visible||document.hidden)return;current+=(-target*2*Math.PI/n-current)*(reduce?1:.1);group.rotation.y=current;actualZoom+=(desiredZoom-actualZoom)*(reduce?1:.10);camera.position.z=(el.clientWidth<500?10.4:9.1)/actualZoom;camera.lookAt(0,.28,0);
 if(!reduce){for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,.26*Math.sin(x*2.7+t*.0007+y*2.8)+.12*Math.cos(x*4.5-t*.0005));}pos.needsUpdate=true;fabricGeometry.computeVertexNormals()}renderer.render(scene,camera)};animate();
 const down=e=>{dragX=e.clientX;el.setPointerCapture(e.pointerId)};const up=e=>{if(dragX!==null&&Math.abs(e.clientX-dragX)>25)go(e.clientX>dragX?-1:1);dragX=null};const cancel=()=>{dragX=null};el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',cancel);
 return()=>{isDisposed=true;cancelAnimationFrame(frame);observer.disconnect();visibility.disconnect();el.removeEventListener('pointerdown',down);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',cancel);[...new Set(geometry)].forEach(g=>g.dispose());[...new Set(materials)].forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();renderer.domElement.remove();ctl.current=null}
 },[key,n]);
 function nav(d){if(ctl.current)ctl.current.go(d);else setIndex(i=>((i+d)%n+n)%n)}
 function changeZoom(d){setZoom(z=>{const next=Math.max(.85,Math.min(1.35,Math.round((z+d)*100)/100));ctl.current?.zoom(next);return next})}
 function reset(){setIndex(0);setZoom(1);ctl.current?.reset()}
 if(!n)return null;
 return <div className={'scene-wrap '+(immersive?'immersive-scene':'')}><div className="scene-viewport" ref={host} tabIndex={0} aria-label="ویترین چرخان سه‌بعدی" onPointerDown={e=>{if(failed)drag.current=e.clientX}} onPointerUp={e=>{if(failed&&drag.current!==null&&Math.abs(e.clientX-drag.current)>25)nav(e.clientX>drag.current?-1:1);drag.current=null}} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();nav(e.key==='ArrowLeft'?1:-1)}}}>
 {failed&&<div className="css-showroom" style={{'--zoom':zoom}}><div className="css-platform"/><div className="css-ring" style={{transform:'translateZ(-210px) rotateY('+(-index*360/n)+'deg)'}}>{images.map((p,i)=><div className="css-panel" key={p.id} style={{transform:'rotateY('+(i*360/n)+'deg) translateZ(210px)'}}><img src={p.image} alt={p.name}/><span>{p.name}</span></div>)}</div></div>}
 </div><div className="scene-toolbar"><div className="scene-controls"><button onClick={()=>nav(-1)} aria-label="مدل قبلی"><ChevronRight/></button><div className="scene-current"><span>{images[index]?.name}</span><small>{(index+1).toLocaleString('fa-IR')} از {n.toLocaleString('fa-IR')}</small></div><button onClick={()=>nav(1)} aria-label="مدل بعدی"><ChevronLeft/></button></div><div className="zoom-controls"><button onClick={()=>changeZoom(.1)} disabled={zoom>=1.35} aria-label="بزرگ‌نمایی"><ZoomIn size={20}/></button><button onClick={()=>changeZoom(-.1)} disabled={zoom<=.85} aria-label="کوچک‌نمایی"><ZoomOut size={20}/></button><button onClick={reset} aria-label="بازنشانی ویترین"><RotateCcw size={19}/></button></div>{onProduct&&<button className="btn dark" onClick={()=>onProduct(images[index])}>جزئیات محصول <ArrowLeft size={17}/></button>}</div><p className="scene-help"><Move3d size={16}/> برای چرخاندن ویترین، بکشید یا از کلیدهای جهت استفاده کنید.</p>{failed&&<p className="scene-help">حالت سه‌بعدی سبک برای دستگاه‌های بدون WebGL</p>}</div>
}
