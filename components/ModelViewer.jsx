'use client';
import {useEffect,useRef,useState} from 'react';
import {Rotate3D,RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export default function ModelViewer({url,name}){
 const host=useRef(null),reset=useRef(null);const [opened,setOpened]=useState(false),[status,setStatus]=useState('loading');
 useEffect(()=>{if(!opened||!host.current)return;const el=host.current;let renderer;setStatus('loading');const canvas=document.createElement('canvas'),ctx=canvas.getContext('webgl2',{alpha:true,antialias:true});if(!ctx){setStatus('unavailable');return}try{renderer=new THREE.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:true})}catch{setStatus('unavailable');return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x000000,0);el.appendChild(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.01,100);camera.position.set(0,1.5,4);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=!matchMedia('(prefers-reduced-motion: reduce)').matches;controls.enablePan=false;controls.minDistance=1.5;controls.maxDistance=8;controls.target.set(0,0,0);controls.update();scene.add(new THREE.HemisphereLight(0xfff1dc,0x806447,3));const l=new THREE.DirectionalLight(0xfff8ec,3);l.position.set(4,6,5);scene.add(l);
 let root,frame,closed=false;
 function dispose(o){o?.traverse(x=>{x.geometry?.dispose();const mats=Array.isArray(x.material)?x.material:x.material?[x.material]:[];for(const m of mats){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}})}
 new GLTFLoader().load(url,data=>{if(closed){dispose(data.scene);return}root=data.scene;const b=new THREE.Box3().setFromObject(root),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),max=Math.max(size.x,size.y,size.z);if(!max||!Number.isFinite(max)){setStatus('error');dispose(root);return}root.position.sub(center);const scaled=new THREE.Group();scaled.add(root);scaled.scale.setScalar(2.4/max);scene.add(scaled);camera.position.set(0,.35,4.4);controls.target.set(0,0,0);controls.update();controls.saveState();reset.current=()=>controls.reset();setStatus('ready')},undefined,()=>{if(!closed)setStatus('error')});
 const ro=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()});ro.observe(el);
 function draw(){if(closed)return;frame=requestAnimationFrame(draw);controls.update();renderer.render(scene,camera)}draw();
 return()=>{closed=true;cancelAnimationFrame(frame);ro.disconnect();controls.dispose();dispose(root);renderer.dispose();renderer.domElement.remove();reset.current=null}
 },[opened,url]);
 return <section className="model-viewer">{!opened?<button className="btn outline block" onClick={()=>setOpened(true)}><Rotate3D size={20}/> مشاهده مدل واقعی سه‌بعدی {name}</button>:<><div className="model-viewport" ref={host} aria-label={'نمای سه‌بعدی '+name}/>{status==='loading'&&<p role="status">در حال بارگذاری مدل…</p>}{['error','unavailable'].includes(status)&&<p className="notice">نمایش مدل سه‌بعدی در این دستگاه یا از این نشانی ممکن نیست. تصویر محصول در بالا موجود است.</p>}{status==='ready'&&<p>با لمس یا کشیدن مدل را بچرخانید و با دو انگشت بزرگ‌نمایی کنید.</p>}<div className="model-actions"><button className="btn outline" onClick={()=>reset.current?.()} disabled={status!=='ready'}><RotateCcw size={18}/> بازنشانی مدل</button><button className="btn outline" onClick={()=>setOpened(false)}>بستن نمایش سه‌بعدی</button></div></>}</section>
}
