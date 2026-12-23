/* 全パターンを網羅した仮データ。誕生日は「今日」基準で生成するため、いつ開いても作業が表示されます。 */
(function(root){
const TR=typeof module!=='undefined'?require('./rules.js'):root.TR;
const NAMES=['山本','田中','佐藤','鈴木','高橋','伊藤','渡辺','小林','加藤','吉田','山田','松本','井上','木村','林','清水','森','池田','橋本','石川','阿部','前田','藤田','小野','長谷川'];
// [誕生月に到達する年齢, 誕生月までの月数(負=過去), 入社からの年数, shift(1か月ずれ), preset, メモ]
// preset: {key: 入力済み日付の月ずれ | [月ずれ, 選択値]} → 完了済みにする。'key@-1' = 前年(65歳の人の64歳時点)。
const SPEC=[
 [59, 1,15,0,{},                                  '59歳: 通知発行を今月表示'],
 [59,-3, 8,0,{snd:-4},                            '59歳: 返却締切超過(赤)'],
 [59,-1, 9,0,{snd:-2,rcv1:-1},                    '59歳: 提出日1件完了・1件は提出待ち'],
 [59,-2,14,0,{snd:-3,dl:-1,rcv1:-1,rcv2:-1},      '59歳: すべて完了'],
 [60, 2,12,0,{ret:0},                             '60歳: 退職予定入力済→以降の通知を削除'],
 [60, 2,12,0,{},                                  '60歳: 契約書発行・NEH受領日(入社10年超)'],
 [60, 1,12,0,{},                                  '60歳: 記念品(10年超)+前月の未完了(繰越)'],
 [60, 1, 5,0,{},                                  '60歳: 入社10年未満→記念品なし'],
 [60, 0,20,0,{ctr:-2,neh:-1,gift:-1},             '60歳: 誕生月→手続き'],
 [61, 2, 8,0,{},                                  '61〜63歳: 標準(3件同時)'],
 [62, 2, 9,1,{},                                  '62歳: 1か月ずれ→査定表が先'],
 [63, 1,10,1,{},                                  '63歳: 1か月ずれ→契約書発行'],
 [61, 0, 7,1,{},                                  '61歳: 1か月ずれ→提出確認'],
 [64, 2,11,0,{},                                  '64歳: OK/退職予定 未選択'],
 [64, 0,13,0,{ctr:-2,int:-2,sel:[-1,'OK']},       '64歳: OK選択済み'],
 [65, 2,16,0,{'sel@-1':[-14,'OK']},               '65歳: 64歳でOK→契約書発行'],
 [65, 2,16,0,{},                                  '65歳: OK未選択→通知なし'],
 [64, 1,10,0,{ctr:-1,int:-1,sel:[0,'退職']},      '64歳: 退職予定を選択→以降の通知なし'],
 [66, 2,15,0,{},                                  '66〜68歳: 標準'],
 [67, 2,14,1,{},                                  '67歳: 1か月ずれ'],
 [68, 0,13,1,{},                                  '68歳: 1か月ずれ→提出確認'],
 [69, 2,18,0,{},                                  '69歳: アルバイト就業の案内同封'],
 [69, 1,19,0,{},                                  '69歳: 前月の未完了→赤(繰越)'],
 [55, 2, 6,0,{},                                  '対象外(55歳)'],
 [70, 2,25,0,{},                                  '対象外(70歳)'],
];
function fakeEmployees(today){
  const[ty,tm]=today.split('-').map(Number),base=ty*12+tm-1;
  return SPEC.map(([age,ahead,yrs,shift,p,memo],i)=>{
    const idx=base+ahead;
    return{no:20001+i,name:NAMES[i],factory:['ABC','FHG','XYZ'][i%3],cls:'正社員',shift:!!shift,
      join:TR.ISO(new Date(ty-yrs,(i*5)%12,(i*7)%27+1)),birth:{y:Math.floor(idx/12)-age,m:idx%12+1,d:(i*3)%27+1},_age:age,_p:p,memo};
  });
}
function fakeState(emps,today){
  const done={},dates={},choices={},base=TR.mIdx(today),c={emps,today,done:{},dates:{},choices:{}};
  // 過去の年齢の通知はすべて完了済み(履歴用)。ただし 退職予定 と、直近(前年)の 提出確認 は除く
  for(let i=base-144;i<base;i++)for(const t of TR.tasksIn(c,i)){
    const Yb=t.e.birth.y+t.e._age,k=t.r.key;
    if(k==='ret'||t.Y>=Yb||(k==='sel'&&t.Y>Yb-2))continue;
    if(k==='sel')c.choices[t.id]=choices[t.id]='OK';
    done[t.id]='1';dates[t.id+'#0']=`${Math.floor(i/12)}-${String(i%12+1).padStart(2,'0')}-15`;
  }
  for(const e of emps)for(const k in e._p){
    const[key,yo]=k.split('@'),Y=e.birth.y+e._age+(+yo||0),v=e._p[k],[m,ch]=Array.isArray(v)?v:[v],id=`${e.no}:${Y}:${key}`;
    done[id]='1';dates[id+'#0']=TR.addM(today,m);if(ch)choices[id]=ch;
  }
  return{done,dates,choices};
}
const F={fakeEmployees,fakeState};
if(typeof module!=='undefined')module.exports=F;else root.FAKE=F;
})(this);
