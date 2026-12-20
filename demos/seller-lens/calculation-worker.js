importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js');
const ready=(async()=>{
 const py=await loadPyodide();
 py.FS.mkdir('/seller_app');
 await Promise.all(['__init__','metrics','journey','diagnostics','assignment_metrics'].map(async name=>{const response=await fetch('./seller_app/'+name+'.py');if(!response.ok)throw Error('Missing calculation module');py.FS.writeFile('/seller_app/'+name+'.py',await response.text());}));
 const data=await (await fetch('./demo-data.json')).text();py.FS.writeFile('/demo-data.json',data);
 await py.runPythonAsync(`
import sys,json
sys.path.insert(0,'/')
from datetime import date,timedelta
from urllib.parse import urlparse,parse_qs
from seller_app.metrics import overview
from seller_app.journey import investigation
D=json.load(open('/demo-data.json'))
class DemoStore:
 def records(self,w,kind): return D['records'].get(kind,[])
 def history(self,w): return D['history']
 def covered(self,w,kind,start,end):
  a=date.fromisoformat(start); b=date.fromisoformat(end)
  spans=[(r['start'],r['end']) for r in D['history'] if r['kind']==kind and r['active'] and r['complete']]
  while a<=b:
   if not any(x<=a.isoformat()<=y for x,y in spans):return False
   a+=timedelta(days=1)
  return True
S=DemoStore()
def dispatch(path,payload):
 u=urlparse(path); q={k:v[0] for k,v in parse_qs(u.query).items()};w=D['workspace']['id']
 if payload is not None:
  if u.path=='/api/demo':return D['workspace']
  raise ValueError('This hosted version is a read-only simulation. Uploads and action saving require the local application.')
 if u.path=='/api/config':return D['config']
 if u.path=='/api/workspaces':return [D['workspace']]
 if u.path=='/api/discovery':return D['discovery']
 if u.path=='/api/history':return D['history']
 if u.path=='/api/decisions':return []
 if u.path=='/api/overview':return overview(S,w,q.get('start'),q.get('end'),q.get('baseline_start'),q.get('baseline_end'))
 if u.path=='/api/investigation':return investigation(S,w,q['sku'],q['start'],q['end'],q.get('baseline_start'),q.get('baseline_end'))
 raise ValueError('Unsupported demo request')
`);
 return py;
})();
let queue=Promise.resolve();
onmessage=({data:request})=>{queue=queue.then(async()=>{try{const py=await ready;py.globals.set('request_json',JSON.stringify(request));const result=JSON.parse(py.runPython("request=json.loads(request_json); json.dumps(dispatch(request['path'],request.get('data')))"));postMessage({id:request.id,result});}catch(error){postMessage({id:request.id,error:String(error.message||error)});}});};
