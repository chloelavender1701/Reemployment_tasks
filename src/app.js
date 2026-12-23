(function(){
const{ISO,mIdx,visibleTasks,deadlineOf,dflt}=TR,CFG=window.TEINEN_CONFIG||{mode:'local'};
const TODAY=new URLSearchParams(location.search).get('today')||ISO(new Date());
/* ===== DataSource: local(ブラウザ内の仮データ)または Supabase(共有Postgres) ===== */
function localDS(){
  const K={done:'tn_done',dates:'tn_dates',choices:'tn_choice'},m={done:{},dates:{},choices:{}};
  const rd=k=>{try{return JSON.parse(localStorage.getItem(K[k])||'{}')}catch(e){return m[k]}};
  const wr=(k,o)=>{m[k]=o;try{localStorage.setItem(K[k],JSON.stringify(o))}catch(e){}};
  const put=(k,id,v)=>{const o=rd(k);if(v)o[id]=v;else delete o[id];wr(k,o)};
  let emps=null;
  const seed=()=>{emps=FAKE.fakeEmployees(TODAY);const s=FAKE.fakeState(emps,TODAY);for(const k in K)wr(k,s[k]);try{localStorage.setItem('tn_emps',JSON.stringify(emps))}catch(e){}};
  try{emps=JSON.parse(localStorage.getItem('tn_emps')||'null')}catch(e){}
  if(!emps)seed();   // 初回のみ仮データを投入(以降は全年度のデータを保持。リセットで初期化)
  return{async listEmployees(){return emps},async getAll(){return{done:rd('done'),dates:rd('dates'),choices:rd('choices')}},
    async setDone(id,v,day){put('done',id,v?(day||'1'):'')},async setDate(k,v){put('dates',k,v)},async setChoice(id,v){put('choices',id,v)},
    async reset(){seed()}};
}
const DS=CFG.mode==='supabase'?window.makeSupabaseDS(CFG):localDS();
/* ===== UI ===== */
let emps=[],S={done:{},dates:{},choices:{}},cur=mIdx(TODAY),flt='all',tab='m';
const $=id=>document.getElementById(id),lab=i=>`${Math.floor(i/12)}年${i%12+1}月`;
function render(){
  const c={emps,today:TODAY,...S};
  $('mon').textContent=lab(cur);
  const{all,rt}=visibleTasks(c,cur);
  const tot=all.length,nd=all.filter(t=>t.ok).length,red=all.filter(t=>!t.ok&&(t.late||t.over)).length;
  $('sum').innerHTML=`<b>${lab(cur)}</b>:全${tot}件 / 完了 ${nd}件 / 未完了 <b>${tot-nd}件</b>`+(red?`(うち繰越・超過 <b style="color:var(--late-bd)">${red}件</b>)`:'')+`<div class="prog"><i style="width:${tot?nd/tot*100:0}%"></i></div>`;
  const shown=all.filter(t=>flt==='all'||(flt==='done')===t.ok),g=new Map();
  for(const t of shown){const k=t.e.no;if(!g.has(k))g.set(k,[]);g.get(k).push(t)}
  if(!shown.length){$('list').innerHTML='<div class="empty">該当するタスクはありません</div>';return}
  const rows=[...g.values()].map(ts=>{
    const e=ts[0].e,a=ts[0].a,cl=[59,60,64,69].includes(a)?` a${a}`:'';
    const ec=`<td class="ec" rowspan="${ts.length}">`+(`<b>${e.name}</b> <span class="age${cl}">${a}歳</span><div class="m">No.${e.no}<br>${e.factory} ・ ${e.cls}<br>誕生日 ${e.birth.y}年${e.birth.m}月${e.birth.d}日<br>入社日 ${e.join}${e.shift?'<br><span class="tag">1か月ずれ</span>':''}${rt[e.no]!==undefined?`<br><span class="tag p">退職予定 ${lab(rt[e.no])}</span>`:''}</div>`)+'</td>';
    return ts.map((t,i)=>{
      const key=t.id+'#0',has=!!S.dates[key],v=S.dates[key]||dflt(t,c),ch=S.choices[t.id]||'',isRed=!t.ok&&(t.late||t.over);
      const tags=(t.carried&&t.ok?`<span class="tag">${lab(t.idx)}分から繰越(完了)</span>`:'')+(t.late?`<span class="tag l">⚠ ${lab(t.idx)}分から繰越</span>`:'')+(t.over?`<span class="tag l">⚠ 返却締切 ${t.over} 超過</span>`:'')+(t.pend?'<span class="tag p">提出待ち</span>':'');
      const sel=t.r.sel?`<select data-sel="${t.id}"><option value="">選択</option><option value="OK"${ch==='OK'?' selected':''}>OK</option><option value="退職"${ch==='退職'?' selected':''}>退職予定</option></select>`:'';
      return`<tr class="${t.ok?'done':'todo'}${isRed?' late':''}${i?'':' first'}">${i?'':ec}
        <td class="c"><input type="checkbox" data-id="${t.id}" ${t.ok?'checked':''}></td>
        <td>${t.r.text}${t.r.note?` <span class="nt">(${t.r.note})</span>`:''}${tags}</td>
        <td>${sel}<input type="date" class="dt${has?' has':''}" data-date="${key}" value="${v}"></td></tr>`}).join('');
  }).join('');
  $('list').innerHTML=`<div class="tw"><table><thead><tr><th>社員</th><th>完了</th><th>作業</th><th>日付</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
async function reload(){try{S=await DS.getAll();tab==='h'?renderHist():render()}catch(e){$('list').innerHTML=`<div class="empty">データ取得エラー: ${e.message}</div>`}}
const dateInput=id=>document.querySelector(`[data-date="${id}#0"]`);
$('list').addEventListener('change',async ev=>{
  const T=ev.target;
  try{
    if(T.dataset.date){const id=T.dataset.date.slice(0,-2);await DS.setDate(T.dataset.date,T.value);await DS.setDone(id,!!T.value,TODAY)}
    else if(T.dataset.sel){const id=T.dataset.sel,inp=dateInput(id);await DS.setChoice(id,T.value);if(T.value&&inp.value)await DS.setDate(id+'#0',inp.value);await DS.setDone(id,!!T.value,TODAY)}
    else if(T.dataset.id){const id=T.dataset.id,inp=dateInput(id);if(T.checked&&inp.value)await DS.setDate(id+'#0',inp.value);await DS.setDone(id,T.checked,TODAY)}
    else return;
  }catch(e){alert('保存エラー: '+e.message)}
  await reload();
});
$('prev').onclick=()=>{cur--;render()};$('next').onclick=()=>{cur++;render()};$('today').onclick=()=>{cur=mIdx(TODAY);render()};
$('flt').onclick=ev=>{const f=ev.target.dataset.f;if(!f)return;flt=f;document.querySelectorAll('#flt button').forEach(b=>b.classList.toggle('on',b.dataset.f===f));render()};
if(DS.reset)$('reset').onclick=async()=>{await DS.reset();await reload()};else $('reset').style.display='none';
if(CFG.mode==='supabase')$('modeTag').textContent='共有DB(Supabase)';
/* ===== 履歴(全年度)+ Excel出力 ===== */
const HF={year:'all',q:'',st:'all'},H=['対象年','誕生日','社員No','氏名','工場','社員区分','年齢','作業','状態','日付','選択'];
const toRow=r=>({'対象年':r.Y,'誕生日':`${r.e.birth.y}/${r.e.birth.m}/${r.e.birth.d}`,'社員No':r.e.no,'氏名':r.e.name,'工場':r.e.factory,'社員区分':r.e.cls,'年齢':r.age,'作業':r.text,'状態':r.ok?'完了':'未完了','日付':r.date,'選択':r.choice==='退職'?'退職予定':r.choice});
const allHist=()=>TR.historyRecords({emps,today:TODAY,...S});
const histRows=()=>allHist().filter(r=>(HF.year==='all'||r.Y==HF.year)&&(HF.st==='all'||(HF.st==='done')===r.ok)&&(!HF.q||(r.e.name+r.e.no).includes(HF.q)));
function renderHistTable(){
  const rows=histRows();$('hx').textContent=`Excel出力(${rows.length}件)`;
  $('ht').innerHTML=rows.length?`<div class="tw"><table><thead><tr>${H.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>{const o=toRow(r);
    return`<tr class="${r.ok?'done':'todo'}">${H.map(h=>`<td>${o[h]??''}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>`:'<div class="empty">記録がありません</div>';
}
function renderHist(){
  const years=[...new Set(allHist().map(r=>r.Y))].sort((a,b)=>b-a);
  $('hist').innerHTML=`<div class="bar"><label>対象年 <select id="hy"><option value="all">すべて</option>${years.map(y=>`<option${HF.year==y?' selected':''}>${y}</option>`).join('')}</select></label>
    <label>社員 <input id="hq" class="dt" placeholder="氏名・No" value="${HF.q}"></label>
    <label>状態 <select id="hs">${[['all','すべて'],['done','完了'],['todo','未完了']].map(([v,l])=>`<option value="${v}"${HF.st===v?' selected':''}>${l}</option>`).join('')}</select></label>
    <button id="hx"></button></div><p class="lg"><span>保存済みの全年度の記録です(対象年 = 誕生月の年)。Excel出力は現在の絞り込み結果が対象で、「すべて」の場合は年ごとのシートも作成します。</span></p><div id="ht"></div>`;
  renderHistTable();
}
function exportExcel(){
  const rows=histRows().map(toRow),stamp=TODAY.replace(/-/g,'');
  if(window.XLSX){
    const wb=XLSX.utils.book_new(),sh=a=>XLSX.utils.json_to_sheet(a,{header:H});
    XLSX.utils.book_append_sheet(wb,sh(rows),'全期間');
    if(HF.year==='all')for(const y of[...new Set(rows.map(r=>r['対象年']))])XLSX.utils.book_append_sheet(wb,sh(rows.filter(r=>r['対象年']===y)),y+'年');
    XLSX.writeFile(wb,`teinen_history_${stamp}.xlsx`);
  }else{   // SheetJS を読み込めない場合(オフライン等)は CSV で出力
    const csv='\ufeff'+[H.join(','),...rows.map(o=>H.map(h=>`"${String(o[h]??'').replace(/"/g,'""')}"`).join(','))].join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`teinen_history_${stamp}.csv`;a.click();
  }
}
$('hist').addEventListener('input',ev=>{if(ev.target.id==='hq'){HF.q=ev.target.value.trim();renderHistTable()}});
$('hist').addEventListener('change',ev=>{const T=ev.target;if(T.id==='hy'){HF.year=T.value;renderHistTable()}if(T.id==='hs'){HF.st=T.value;renderHistTable()}});
$('hist').addEventListener('click',ev=>{if(ev.target.id==='hx')exportExcel()});
$('tabs').onclick=ev=>{const t=ev.target.dataset.t;if(!t)return;tab=t;
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  $('mview').style.display=t==='m'?'':'none';$('hist').style.display=t==='h'?'':'none';t==='h'?renderHist():render()};
(async()=>{try{emps=await DS.listEmployees()}catch(e){$('list').innerHTML=`<div class="empty">データ取得エラー: ${e.message}</div>`;return}await reload()})();
})();
