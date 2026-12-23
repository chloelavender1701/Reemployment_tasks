// node tools/seed-sql.js > seed.sql  → Postgres/Supabase に投入する仮データを出力
const TR=require('../src/rules.js'),F=require('../src/fake-data.js'),today=TR.ISO(new Date());
const p2=n=>String(n).padStart(2,'0'),emps=F.fakeEmployees(today),st=F.fakeState(emps,today);
console.log(emps.map(e=>`insert into employees values(${e.no},'${e.name}','${e.factory}','${e.cls}','${e.birth.y}-${p2(e.birth.m)}-${p2(e.birth.d)}','${e.join}',${e.shift});`).join('\n'));
for(const id in st.done)console.log(`insert into task_state(task_id,done,entered_date,choice) values('${id}',true,${st.dates[id+'#0']?`'${st.dates[id+'#0']}'`:'null'},${st.choices[id]?`'${st.choices[id]}'`:'null'});`);
