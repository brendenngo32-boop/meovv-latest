import {Parser} from './parser.mjs';
let latest=null,busy=false,histogram=false,lastHistogram=-Infinity,received=0,totalBytes=0,decodeTotal=0,decoded=0,lastFrame=performance.now();
const sample=new OffscreenCanvas(160,90),sc=sample.getContext('2d',{willReadFrequently:true});
function bins(image){sc.drawImage(image,0,0,160,90);const p=sc.getImageData(0,0,160,90).data,b=new Uint32Array(64);for(let i=0;i<p.length;i+=4)b[Math.min(63,(54*p[i]+183*p[i+1]+19*p[i+2])>>10)]++;return b;}
async function pump(){
 if(busy||!latest)return;busy=true;const data=latest;latest=null;
 try{const start=performance.now(),image=await createImageBitmap(new Blob([data],{type:'image/jpeg'}));decodeTotal+=performance.now()-start;decoded++;
 let values=null;if(histogram&&performance.now()-lastHistogram>200){lastHistogram=performance.now();values=bins(image);}
 postMessage({type:'frame',image,bins:values},[image]);
 // Wait for the UI to consume this image before decoding another. New arrivals replace latest.
 }catch{busy=false;postMessage({type:'decodeError'});void pump();}
}
self.onmessage=({data})=>{
 if(data.type==='ack'){busy=false;void pump();}
 if(data.type==='histogram')histogram=data.enabled;
 if(data.type==='start'){histogram=data.histogram;void start(data.url);}
};
async function start(url){
 let rateTime=performance.now();
 const timer=setInterval(()=>{const now=performance.now(),elapsed=(now-rateTime)/1000;postMessage({type:'rates',incoming:Math.round(received/elapsed),kbps:Math.round(totalBytes/elapsed/1024),decodeMs:decoded?Math.round(decodeTotal/decoded):0});received=totalBytes=decodeTotal=decoded=0;rateTime=now;if(now-lastFrame>15000){postMessage({type:'error',message:'No frames for 15 seconds. Check camera Wi-Fi and reconnect.'});}},1000);
 try{
 const response=await fetch(url,{method:'POST',targetAddressSpace:'loopback'});if(!response.ok)throw Error(await response.text());
 postMessage({type:'connected',af:response.headers.get('X-Autofocus')==='true'});
 const reader=response.body.getReader(),parser=new Parser();
 while(true){const {done,value}=await reader.read();if(done)throw Error('Camera closed live view. Reconnect to continue.');totalBytes+=value.length;const frames=parser.append(value);if(frames.length){received+=frames.length;lastFrame=performance.now();latest=frames.at(-1);void pump();}}
 }catch(e){postMessage({type:'error',message:e instanceof TypeError?'Start the camera helper and allow local-network access, then reconnect.':e.message});}finally{clearInterval(timer);}
}
