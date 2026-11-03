export class Parser {
 constructor(){this.buffer=new Uint8Array(65536);this.start=0;this.end=0;}
 append(chunk){
 const remaining=this.end-this.start;
 if(this.buffer.length-this.end<chunk.length){
 if(this.buffer.length>=remaining+chunk.length){this.buffer.copyWithin(0,this.start,this.end);}
 else{const next=new Uint8Array(Math.max(this.buffer.length*2,remaining+chunk.length));next.set(this.buffer.subarray(this.start,this.end));this.buffer=next;}
 this.start=0;this.end=remaining;
 }
 this.buffer.set(chunk,this.end);this.end+=chunk.length;
 const bytes=this.buffer,frames=[];
 while(this.end-this.start>=136){const offset=this.start;
 if(bytes[offset]!==255||bytes[offset+8]!==36||bytes[offset+9]!==53||bytes[offset+10]!==104||bytes[offset+11]!==121)throw Error('Invalid live-view header');
 const size=bytes[offset+12]*65536+bytes[offset+13]*256+bytes[offset+14];if(size>8*1024*1024)throw Error('Frame exceeds size limit');
 const total=136+size+bytes[offset+15];if(this.end-offset<total)break;
 if(bytes[offset+1]===1)frames.push(bytes.slice(offset+136,offset+136+size));this.start+=total;
 }
 if(this.start===this.end)this.start=this.end=0;
 return frames;
 }
}
