// Generates site/words.txt, site/hints.txt and site/feeds.json.
// Usage: cd tools && npm install && node build-feeds.js [dailyCount] [practiceCount]
const fs=require('fs'),path=require('path');
const DAILY=+process.argv[2]||400,PRACTICE=+process.argv[3]||30;
const LANES=5,LEN=48,WORDS=5;               // feed length is in ticks; a tile is 2-6 ticks tall
const out=f=>path.join(__dirname,'../site',f);

// Dictionary the player may use, and the smaller everyday list the target score is built from.
const all=require('an-array-of-english-words').filter(w=>/^[a-z]{3,12}$/.test(w));
const lv=require('wordlist-english');
const ok=new Set(all);
const rude=/(fuck|shit|cunt|cock|dick|puss|bitch|bastard|slut|whore|nigg|fag|rape|raping|rapist|penis|vagina|porn|nazi|sex|tits|arse|anal|anus|turd|piss|semen|spastic|retard|dyke|coon|spic|kike|negro|queer|suicid|incest|molest|erotic|genital|testic)/;
const common=[...new Set([...lv['english/10'],...lv['english/20'],...lv['english/35']])]
  .filter(w=>/^[a-z]{3,9}$/.test(w)&&ok.has(w)&&!rude.test(w));
fs.writeFileSync(out('words.txt'),all.sort().join('\n'));
// Hints only ever point at the most familiar words.
const easy=new Set([...lv['english/10'],...lv['english/20']]);
fs.writeFileSync(out('hints.txt'),common.filter(w=>easy.has(w)).sort().join('\n'));

// Trie
const kid=[new Int32Array(26)],end=[0];
for(const w of common){let n=0;for(const ch of w){const c=ch.charCodeAt(0)-97;if(!kid[n][c]){kid[n][c]=kid.length;kid.push(new Int32Array(26));end.push(0)}n=kid[n][c]}end[n]=1}

function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const FREQ={a:80,b:20,c:34,d:38,e:112,f:17,g:24,h:26,i:74,j:3,k:12,l:48,m:28,n:60,o:68,p:28,q:2,r:66,s:58,t:62,u:34,v:11,w:14,x:3,y:20,z:3};
const bag=Object.entries(FREQ).flatMap(([c,n])=>Array(n).fill(c));
const VOW='aeiou',RARE='jqxzvkw';

function makeFeed(r){
  const lanes=[];
  for(let l=0;l<LANES;l++){
    const a=[];let t=0,run=0;
    while(t<LEN){
      let c;do c=bag[r()*bag.length|0];while((run>=2&&VOW.includes(c))||(run<=-3&&!VOW.includes(c))||(a.length&&a[a.length-1][0]===c));
      run=VOW.includes(c)?Math.max(run,0)+1:Math.min(run,0)-1;
      let h=2+(r()*4|0);if(RARE.includes(c))h=Math.min(6,h+2);   // rare letters hang around longer
      if(LEN-t-h<2)h=LEN-t;
      a.push([c,h]);t+=h;
    }
    lanes.push(a);
  }
  return lanes;
}

function solve(lanes){
  const tiles=[],at=[];                       // at[lane][tick] = tile index
  lanes.forEach((a,l)=>{let t=0;at[l]=new Int16Array(LEN);for(const[c,h]of a){const i=tiles.length;tiles.push([l,c.charCodeAt(0)-97,t,t+h]);at[l].fill(i,t,t+h);t+=h}});
  const next=Array.from({length:26},()=>new Int16Array(LEN+1).fill(-1));
  const byStart=[...tiles.keys()].sort((x,y)=>tiles[y][2]-tiles[x][2]);
  for(let t=LEN-1,p=0;t>=0;t--){for(let c=0;c<26;c++)next[c][t]=next[c][t+1];while(p<byStart.length&&tiles[byStart[p]][2]===t+1){next[tiles[byStart[p]][1]][t]=byStart[p];p++}}
  const move=new Map();
  const carry=(m,t,u)=>{let r=0;for(let l=0;l<LANES;l++)if(m>>l&1&&at[l][t]===at[l][u])r|=1<<l;return r};
  function from(t0,m0){
    const key=t0*32+m0;let res=move.get(key);if(res)return res;
    res=new Map();const buf=[];
    (function go(n,t,m,d){
      if(d>=3&&end[n]){const k=t*32+m,o=res.get(k);if(!o||o.w.length<d)res.set(k,{w:buf.slice(0,d).map(c=>String.fromCharCode(97+c)).join('')})}
      for(let c=0;c<26;c++){const k=kid[n][c];if(!k)continue;
        let best=-1;for(let l=0;l<LANES;l++)if(!(m>>l&1)){const i=at[l][t];if(tiles[i][1]===c&&(best<0||tiles[i][3]<tiles[best][3]))best=i}
        buf[d]=c;
        if(best>=0)go(k,t,m|1<<tiles[best][0],d+1);
        else{const i=next[c][t];if(i>=0){const u=tiles[i][2];if(u-t0<=40)go(k,u,carry(m,t,u)|1<<tiles[i][0],d+1)}}
      }
    })(0,t0,m0,0);
    move.set(key,res);return res;
  }
  let layer=new Map([[0,{s:0,w:[]}]]),top={s:0,w:[]};
  for(let k=0;k<WORDS;k++){
    const nx=new Map();
    for(const[key,v]of layer)for(const[k2,{w}]of from(key>>5,key&31)){
      if(v.w.includes(w))continue;
      const s=v.s+w.length*w.length,o=nx.get(k2);if(!o||o.s<s)nx.set(k2,{s,w:[...v.w,w]});
    }
    // beam: keep states not hopelessly behind others that finished no later
    let hi=0;layer=new Map([...nx].sort((a,b)=>(a[0]>>5)-(b[0]>>5)).filter(([,v])=>{const keep=v.s>hi-18;hi=Math.max(hi,v.s);return keep}));
    for(const v of nx.values())if(v.s>top.s)top=v;
  }
  return top;
}
module.exports={makeFeed,solve,rng};
if(require.main===module){
  const lines=[],n=DAILY+PRACTICE;let seed=20261216,tries=0;const t0=Date.now(),S=[];
  while(lines.length<n){
    const f=makeFeed(rng(seed+=7919)),b=solve(f);tries++;
    if(b.w.length<WORDS||b.s<240||b.s>330)continue;   // keep difficulty in a steady band
    S.push(b.s);
    lines.push(JSON.stringify({f:f.map(a=>a.map(([c,h])=>c+h).join('')),b:b.s,w:b.w}));
    if(lines.length%40===0)console.log(lines.length,tries,((Date.now()-t0)/1000|0)+'s');
  }
  fs.writeFileSync(out('feeds.json'),'[\n'+lines.join(',\n')+'\n]\n');
  S.sort((a,b)=>a-b);console.log('best score min/median/max',S[0],S[S.length>>1],S[S.length-1],'tried',tries);
}
