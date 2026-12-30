// The chess rules, copied from the kids' version (../../index.html). Squares 0-63, 0 = a8, 63 = h1.
// A position is {b: board, t: turn, c: castling, e: en passant square, h: halfmove clock}. White ('w') is the blue team.
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const sq=n=>'abcdefgh'.indexOf(n[0])+(8-n[1])*8, nm=i=>'abcdefgh'[i%8]+(8-(i>>3));
const isW=p=>p<'a', side=p=>isW(p)?'w':'b', other=t=>t==='w'?'b':'w';
function load(f){const [p,t='w',c='-',e='-']=f.split(' ');const b=[];for(const x of p.replace(/\//g,''))if(x>'0'&&x<'9')for(let i=0;i<+x;i++)b.push(null);else b.push(x);return{b,t,c,e:e==='-'?-1:sq(e),h:0}}
const key=s=>s.b.map(x=>x||'.').join('')+s.t+s.c+s.e;
const RD=[[0,1],[0,-1],[1,0],[-1,0]],BD=[[1,1],[1,-1],[-1,1],[-1,-1]],ND=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
const at=(i,dx,dy)=>{const x=i%8+dx,y=(i>>3)+dy;return x<0||x>7||y<0||y>7?-1:y*8+x};
function attacked(b,i,by){
 const has=(j,s)=>j>=0&&b[j]&&side(b[j])===by&&s.includes(b[j].toLowerCase());
 const d=by==='w'?1:-1;if(has(at(i,1,d),'p')||has(at(i,-1,d),'p'))return true;
 if(ND.some(v=>has(at(i,...v),'n'))||[...RD,...BD].some(v=>has(at(i,...v),'k')))return true;
 for(const [ds,s] of [[RD,'rq'],[BD,'bq']])for(const v of ds){let j=at(i,...v);while(j>=0&&!b[j])j=at(j,...v);if(has(j,s))return true}
 return false}
const king=(b,t)=>b.indexOf(t==='w'?'K':'k');
const inCheck=(s,t=s.t)=>{const k=king(s.b,t);return k>=0&&attacked(s.b,k,other(t))};
function apply(s,m){const b=s.b.slice(),p=b[m.f],l=p.toLowerCase(),w=isW(p);let c=s.c,e=-1;
 const h=l==='p'||b[m.to]?0:s.h+1;b[m.to]=m.pr?(w?m.pr.toUpperCase():m.pr):p;b[m.f]=null;
 if(m.ep)b[m.to+(w?8:-8)]=null;
 if(m.cs){const r=m.cs==='k'?[m.f+3,m.f+1]:[m.f-4,m.f-1];b[r[1]]=b[r[0]];b[r[0]]=null}
 if(l==='p'&&Math.abs(m.to-m.f)===16)e=(m.to+m.f)/2;
 for(const [q,x] of [[60,'KQ'],[4,'kq'],[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(m.f===q||m.to===q)for(const y of x)c=c.replace(y,'');
 return{b,t:other(side(p)),c:c||'-',e,h}}
function moves(s,only){const out=[],{b,t}=s;
 b.forEach((p,i)=>{if(!p||side(p)!==t||(only!=null&&only!==i))return;const l=p.toLowerCase(),free=j=>j>=0&&(!b[j]||side(b[j])!==t);
  if(l==='p'){const d=t==='w'?-1:1,last=t==='w'?0:7,add=(j,o)=>{if(j>>3===last)for(const pr of 'qrbn')out.push({f:i,to:j,...o,pr});else out.push({f:i,to:j,...o})};
   const a=at(i,0,d);if(a>=0&&!b[a]){add(a);const c=at(i,0,2*d);if(i>>3===(t==='w'?6:1)&&!b[c])add(c)}
   for(const x of[-1,1]){const j=at(i,x,d);if(j<0)continue;if(b[j]&&side(b[j])!==t)add(j);else if(j===s.e&&!b[j])add(j,{ep:1})}}
  else if(l==='n'||l==='k'){for(const v of l==='n'?ND:[...RD,...BD]){const j=at(i,...v);if(free(j))out.push({f:i,to:j})}
   if(l==='k'){const o=other(t),r=t==='w'?['K','Q']:['k','q'];if(i===(t==='w'?60:4)&&!attacked(b,i,o)){
     if(s.c.includes(r[0])&&!b[i+1]&&!b[i+2]&&!attacked(b,i+1,o))out.push({f:i,to:i+2,cs:'k'});
     if(s.c.includes(r[1])&&!b[i-1]&&!b[i-2]&&!b[i-3]&&!attacked(b,i-1,o))out.push({f:i,to:i-2,cs:'q'})}}}
  else for(const v of l==='r'?RD:l==='b'?BD:[...RD,...BD]){let j=at(i,...v);while(j>=0){if(free(j))out.push({f:i,to:j});if(b[j])break;j=at(j,...v)}}});
 return out.filter(m=>!inCheck(apply(s,m),t))}
const VAL={p:100,n:320,b:330,r:500,q:900,k:0};
function ending(s,seen){if(!moves(s).length)return inCheck(s)?'mate':'stale';const x=s.b.filter(p=>p&&!'kK'.includes(p));
 if(!x.length||(x.length===1&&'nbNB'.includes(x[0])))return'few';if(s.h>=100)return'fifty';if(seen&&seen[key(s)]>=3)return'three';return''}
export {START,VAL,sq,nm,isW,side,other,load,key,king,at,attacked,inCheck,moves,apply,ending};
