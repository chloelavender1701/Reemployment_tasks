/* 純粋ロジック(DOM不使用)- ブラウザでも Node でも動作します。
   ctx = { emps, done, dates, choices, today:'YYYY-MM-DD' }
   T = 誕生月, a = 誕生月に到達する年齢, off = T からの月ずれ。 */
(function(root){
const ISO=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addM=(s,n)=>{const[y,m,d]=s.split('-').map(Number),t=y*12+m-1+n,Y=Math.floor(t/12),M=t%12;
  return ISO(new Date(Y,M,Math.min(d,new Date(Y,M+1,0).getDate())))};
const mIdx=s=>{const[y,m]=s.split('-').map(Number);return y*12+m-1};
const baseKey=t=>`${t.e.no}:${t.Y}`;
const snd3=(t,c)=>c.dates[baseKey(t)+':snd#0']?addM(c.dates[baseKey(t)+':snd#0'],3):'';
const deadlineOf=(t,c)=>c.dates[baseKey(t)+':dl#0']||snd3(t,c);
const dflt=(t,c)=>t.r.key==='dl'?snd3(t,c):c.today;   // 日付欄の初期値

function rulesFor(a,e,Y,c){
  const R=(key,off,text,o={})=>({key,off,text,...o}),r=[],ret=off=>R('ret',off,'退職予定');
  const s=e.shift&&((a>=61&&a<=63)||(a>=66&&a<=68));           // 例外: 1か月ずれ(新契約が誕生月の翌月1日開始)
  if(a===59)r.push(R('snd',-1,'定年退職通知発行'),
    R('dl',-1,'定年届・継続申請書 返却締切',{keep:['rcv1','rcv2']}),
    R('rcv1',-1,'定年届 提出日',{sub:1}),R('rcv2',-1,'継続申請 提出日',{sub:1}),ret(-1));
  else if(a===60){r.push(R('ctr',-2,'契約書発行'),R('neh',-2,'NEH受領日'),ret(-2));
    if(addM(e.join,120)<=c.today)r.push(R('gift',-1,'記念品・食事会確認✉'));
    r.push(R('proc',0,'手続き'));}
  else if(a===64)r.push(R('ctr',-2,'契約書発行'),R('int',-2,'65歳継続お知らせ意思確認'),R('sel',-2,'提出確認(65歳継続お知らせ意思確認)',{sel:1}));
  else if(a===65){if(c.choices[`${e.no}:${Y-1}:sel`]==='OK')r.push(R('ctr',-2,'契約書発行'),ret(-2));}
  else if(a===69)r.push(R('ctr',-2,'契約書発行'),R('alb',-2,'アルバイト就業の案内同封'),ret(-2));
  else if(a>=61&&a<=68)r.push(R('ass',-2,'査定表提出ﾁｪｯｸ'),R('ctr',s?-1:-2,'契約書発行'),R('chk',s?0:-2,'提出確認(契約書)'),ret(-2));
  return r;
}
function tasksIn(c,idx){
  const out=[],Y0=Math.floor(idx/12);
  for(const e of c.emps)for(const Y of[Y0-1,Y0,Y0+1]){
    const a=Y-e.birth.y;
    for(const r of rulesFor(a,e,Y,c))if(Y*12+e.birth.m-1+r.off===idx)out.push({id:`${e.no}:${Y}:${r.key}`,e,a,r,idx,Y});
  }
  return out;
}
function retireIdx(c){      // 退職予定: 社員ごとに入力済みの最も早い日付
  const m={};
  for(const k in c.dates){
    const x=k.match(/^(\d+):\d+:(ret|sel)#0$/),id=k.slice(0,-2);
    if(!x||!c.done[id]||(x[2]==='sel'&&c.choices[id]!=='退職'))continue;
    m[x[1]]=Math.min(m[x[1]]??1e9,mIdx(c.dates[k]));
  }
  return m;
}
function visibleTasks(c,cur){   // cur = 表示月の通し番号(年*12+月-1)
  const all=[],rt=retireIdx(c);
  const dm=id=>{const v=c.done[id];return v?(/^\d{4}-\d\d/.test(v)?mIdx(v):-1e9):null};   // 完了した月(旧データは遠い過去扱い)
  for(let i=cur-12;i<=cur;i++)for(const t of tasksIn(c,i)){
    const ok=!!c.done[t.id];
    if(t.e&&rt[t.e.no]!==undefined&&t.idx>rt[t.e.no]&&t.r.key!=='ret'&&t.r.key!=='sel')continue;   // 退職予定より後の通知は削除
    if(i<cur){   // 繰越: 未完了は残り続け、完了した作業も「完了した月」の間は残る(色だけ変わる)。退職予定は繰り越さない
      if(t.r.key==='ret')continue;
      const ms=(t.r.keep?t.r.keep.map(x=>`${baseKey(t)}:${x}`):[t.id]).map(dm);
      if(ms.every(m=>m!==null)&&Math.max(...ms)<cur)continue;
    }
    let over='',pend=false;
    if(t.r.sub&&!ok){const dl=deadlineOf(t,c);if(dl&&c.today>dl)over=dl;else pend=true}
    all.push({...t,late:i<cur&&!ok,carried:i<cur,over,pend,ok});
  }
  return{all,rt};
}
const LABELS={snd:'定年退職通知発行',dl:'定年届・継続申請書 返却締切',rcv1:'定年届 提出日',rcv2:'継続申請 提出日',ctr:'契約書発行',neh:'NEH受領日',
  ass:'査定表提出ﾁｪｯｸ',int:'65歳継続お知らせ意思確認',sel:'提出確認(65歳継続お知らせ意思確認)',alb:'アルバイト就業の案内同封',chk:'提出確認(契約書)',gift:'記念品・食事会確認✉',proc:'手続き',ret:'退職予定'};
function historyRecords(c){   // 履歴: 保存済みの全年度の記録(新しい年度順)。対象年 = 誕生月の年
  const byNo=Object.fromEntries(c.emps.map(e=>[e.no,e])),order=Object.keys(LABELS),out=[];
  const ids=new Set([...Object.keys(c.done),...Object.keys(c.dates).map(k=>k.slice(0,-2)),...Object.keys(c.choices)]);
  for(const id of ids){const[no,Y,key]=id.split(':'),e=byNo[no];if(!e)continue;
    out.push({id,Y:+Y,e,age:+Y-e.birth.y,key,text:LABELS[key]||key,ok:!!c.done[id],date:c.dates[id+'#0']||'',choice:c.choices[id]||''})}
  return out.sort((a,b)=>b.Y-a.Y||a.e.no-b.e.no||order.indexOf(a.key)-order.indexOf(b.key));
}
const TR={ISO,addM,mIdx,rulesFor,tasksIn,retireIdx,visibleTasks,deadlineOf,dflt,LABELS,historyRecords};
if(typeof module!=='undefined')module.exports=TR;else root.TR=TR;
})(this);
