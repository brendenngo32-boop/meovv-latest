const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d',{alpha:false}),hist=$('hist'),hc=hist.getContext('2d');
const helper='http://127.0.0.1:8765';
let worker=null,presented=0,showHistogram=false,showGrid=false,hasFrame=false,rateTime=performance.now();
function status(text){$('status').textContent=text;}
function overlays(){hist.hidden=!hasFrame||!showHistogram;$('grid').hidden=!hasFrame||!showGrid;worker?.postMessage({type:'histogram',enabled:showHistogram&&!document.fullscreenElement});}
function layout(){if(!hasFrame)return;const r=canvas.getBoundingClientRect(),p=$('monitor').getBoundingClientRect();Object.assign($('grid').style,{left:`${r.left-p.left}px`,top:`${r.top-p.top}px`,width:`${r.width}px`,height:`${r.height}px`,right:'auto',bottom:'auto'});}
new ResizeObserver(layout).observe(canvas);document.addEventListener('fullscreenchange',()=>{overlays();layout();});
function stop(message='Disconnected'){worker?.terminate();worker=null;hasFrame=false;ctx.clearRect(0,0,canvas.width,canvas.height);canvas.style.display='none';$('empty').hidden=false;overlays();$('af').disabled=true;$('disconnect').disabled=true;$('start').disabled=false;$('fps').textContent='OFFLINE';$('dot').style.color='';status(message);}
$('start').onclick=()=>{
 if(worker)return;presented=0;rateTime=performance.now();$('start').disabled=true;$('disconnect').disabled=false;status('Contacting Sony camera…');
 const session=new Worker(new URL('./stream-worker.js',import.meta.url),{type:'module'});worker=session;
 session.onerror=()=>{if(worker===session)stop('The video worker stopped. Refresh this page and reconnect.');};
 session.onmessage=({data})=>{
 if(worker!==session){data.image?.close();return;}
 if(data.type==='connected'){$('af').disabled=!data.af;$('dot').style.color='#7dd39b';status('Live · AF uses the camera’s selected focus area');}
 if(data.type==='error'){stop(data.message);return;}
 if(data.type==='frame'){
 const image=data.image;const changed=canvas.width!==image.width||canvas.height!==image.height;
 if(changed){canvas.width=image.width;canvas.height=image.height;}
 ctx.drawImage(image,0,0);image.close();presented++;
 if(!hasFrame){hasFrame=true;canvas.style.display='block';$('empty').hidden=true;overlays();layout();}
 if(data.bins&&showHistogram){const peak=Math.max(...data.bins,1);hc.clearRect(0,0,256,100);hc.fillStyle='#e6e9e7';data.bins.forEach((n,i)=>hc.fillRect(i*4,100-n/peak*100,4,n/peak*100));}
 session.postMessage({type:'ack'});
 }
 if(data.type==='rates'){const now=performance.now(),fps=Math.round(presented/((now-rateTime)/1000));presented=0;rateTime=now;$('fps').textContent=`LIVE · ${fps} FPS`;$('rates').textContent=`Incoming: ${data.incoming} fps · Presented: ${fps} fps · Data: ${data.kbps} KB/s · Decode: ${data.decodeMs} ms`;}
 };
 session.postMessage({type:'start',url:helper+'/live',histogram:showHistogram});
};
$('disconnect').onclick=()=>stop();
$('gridButton').onclick=()=>{showGrid=!showGrid;$('gridButton').setAttribute('aria-pressed',showGrid);overlays();layout();};
$('histButton').onclick=()=>{showHistogram=!showHistogram;$('histButton').setAttribute('aria-pressed',showHistogram);overlays();};
$('full').onclick=()=>{$('monitor').requestFullscreen().catch(e=>status(e.message));};
$('af').onclick=async()=>{const session=worker;$('af').disabled=true;status('Requesting autofocus…');try{const r=await fetch(helper+'/af',{targetAddressSpace:'loopback',method:'POST'});if(!r.ok)throw Error(await r.text());if(worker===session)status('AF request complete · Check image sharpness');}catch(e){if(worker===session)status(e.message);}finally{if(worker&&worker===session)$('af').disabled=false;}};
window.addEventListener('pagehide',()=>worker?.terminate());
