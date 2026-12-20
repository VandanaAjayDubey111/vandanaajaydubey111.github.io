'use strict';
const calculationWorker=new Worker('./calculation-worker.js');
let callId=0;const pendingCalls=new Map();
calculationWorker.onmessage=({data})=>{const pending=pendingCalls.get(data.id);if(!pending)return;pendingCalls.delete(data.id);data.error?pending.reject(new Error(data.error)):pending.resolve(data.result);};
calculationWorker.onerror=()=>{for(const p of pendingCalls.values())p.reject(new Error('Could not load browser calculations. Check your internet connection and reload.'));pendingCalls.clear();};
function hostedApi(path,data){return new Promise((resolve,reject)=>{const id=++callId;pendingCalls.set(id,{resolve,reject});calculationWorker.postMessage({id,path,data});});}
