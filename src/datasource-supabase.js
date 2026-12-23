/* 1つのPostgres(Supabase無料枠)を全員で共有して試すためのデータソース。※この環境では未テスト */
window.makeSupabaseDS=cfg=>{
  const H={apikey:cfg.supabaseKey,Authorization:'Bearer '+cfg.supabaseKey,'Content-Type':'application/json'},U=p=>cfg.supabaseUrl+'/rest/v1/'+p;
  const get=async p=>{const r=await fetch(U(p),{headers:H});if(!r.ok)throw new Error(await r.text());return r.json()};
  const up=async(id,row)=>{const r=await fetch(U('task_state?on_conflict=task_id'),{method:'POST',headers:{...H,Prefer:'resolution=merge-duplicates'},body:JSON.stringify({task_id:id,...row})});if(!r.ok)throw new Error(await r.text())};
  return{
    async listEmployees(){return(await get('employees?select=*&order=emp_no')).map(r=>{const[y,m,d]=r.birthday.split('-').map(Number);
      return{no:r.emp_no,name:r.name,factory:r.factory,cls:r.emp_class,shift:!!r.shift_contract,join:r.join_date,birth:{y,m,d}}})},
    async getAll(){const done={},dates={},choices={};
      for(const r of await get('task_state?select=*')){if(r.done)done[r.task_id]=r.done_at||'1';if(r.entered_date)dates[r.task_id+'#0']=r.entered_date;if(r.choice)choices[r.task_id]=r.choice}
      return{done,dates,choices}},
    setDone:(id,v,day)=>up(id,{done:!!v,done_at:v?(day||null):null}),setDate:(k,v)=>up(k.slice(0,-2),{entered_date:v||null}),setChoice:(id,v)=>up(id,{choice:v||null}),
    reset:null
  };
};
