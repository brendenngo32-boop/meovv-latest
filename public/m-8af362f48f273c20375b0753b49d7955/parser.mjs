export class Parser {
 constructor(){this.buffer=new Uint8Array(0);}
 append(chunk){
 const bytes=new Uint8Array(this.buffer.length+chunk.length);bytes.set(this.buffer);bytes.set(chunk,this.buffer.length);
 let offset=0;const frames=[];
 while(bytes.length-offset>=136){
 if(bytes[offset]!==255||bytes[offset+8]!==36||bytes[offset+9]!==53||bytes[offset+10]!==104||bytes[offset+11]!==121)throw Error('Invalid live-view header');
 const size=bytes[offset+12]*65536+bytes[offset+13]*256+bytes[offset+14];if(size>8*1024*1024)throw Error('Frame exceeds size limit');
 const total=136+size+bytes[offset+15];if(bytes.length-offset<total)break;
 if(bytes[offset+1]===1)frames.push(bytes.slice(offset+136,offset+136+size));offset+=total;
 }
 this.buffer=bytes.slice(offset);return frames;
 }
}
