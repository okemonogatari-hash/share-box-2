'use strict';
const $=id=>document.getElementById(id), rows=[];
function show(note=''){
 $('list').replaceChildren();
 rows.forEach((r,i)=>{
 const a=document.createElement('article'), im=document.createElement('img'),s=document.createElement('span');
 im.src=r.url; im.alt=''; s.textContent=(i+1)+'　'+r.name;a.append(im,s);
 for(const [sign,n,label] of [['↑',-1,'前へ'],['↓',1,'後ろへ'],['×',0,'外す']]){
 const b=document.createElement('button');b.textContent=sign;b.setAttribute('aria-label',(i+1)+'枚目を'+label);b.disabled=i+n<0||i+n>=rows.length;
 b.onclick=()=>{rows.splice(i,1);if(n)rows.splice(i+n,0,r);else URL.revokeObjectURL(r.url);show()};a.append(b)}
 $('list').append(a)});
 $('save').disabled=$('clear').disabled=!rows.length;$('msg').textContent='いまは'+rows.length+'枚です。'+note
}
function reset(){rows.forEach(r=>URL.revokeObjectURL(r.url));rows.length=0;show()}
$('clear').onclick=reset;$('add').onclick=()=>$('files').click();
const jpeg=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error()),'image/jpeg',.93));
async function build(fn){
 document.querySelectorAll('button').forEach(b=>b.disabled=true);let note='';
 try{note=await fn()}catch(e){note='処理できませんでした。画像の形式や枚数を確認してください。'}
 finally{document.querySelectorAll('button').forEach(b=>b.disabled=false);show(note)}
}
function push(name,blob,c){rows.push({name,blob,url:URL.createObjectURL(blob),w:c.width,h:c.height})}
$('sample').onclick=()=>build(async()=>{
 if(rows.length)return '先に一覧を空にしてね。';
 const texts=[['湯気の向こう','初めて会った人と、温かいお茶を飲む。','「熱そうですね」とひと言。','同じものを見ていると、話し始めやすい。'],['会話の糸口','「ここまで歩いてきました」と相手が言う。','次の質問を探す前に、','「歩いて来られたんですね」と返してみる。'],['一駅ぶんの物語','「実は、一駅前で降りてね」と話が続いた。','聞きたかったのは、道のりの長さよりも、','その人が歩いてみたくなった理由だった。']];
 for(const [i,t] of texts.entries()){
 const c=document.createElement('canvas');c.width=1350;c.height=1000;const g=c.getContext('2d');g.fillStyle='#fffdf5';g.fillRect(0,0,c.width,c.height);g.fillStyle='#984231';g.font='bold 34px sans-serif';g.fillText('クリスマスの読書室　／　0'+(i+1),86,130);g.fillStyle='#153d35';g.font='bold 78px serif';g.fillText(t[0],86,340);g.font='46px sans-serif';t.slice(1).forEach((l,j)=>g.fillText(l,86,520+j*116,1180));push(t[0],await jpeg(c),c)}
 $('name').value='会話のきっかけ';return 'このままPDFを保存できます。'
});
$('files').onchange=e=>{let arr=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,'ja',{numeric:true}));e.target.value='';build(async()=>{
 if(!rows.length&&arr.length)$('name').value='読書メモ';
 let failed=0;
 for(const [i,f] of arr.entries()){
 $('msg').textContent=(i+1)+' / '+arr.length+' 枚を準備中';
 try{const im=await createImageBitmap(f),k=Math.min(1,3200/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);im.close();push(f.name,await jpeg(c),c);c.width=1}catch{failed++}
 }return failed?failed+'枚は読み込めません。PNGかJPEGで試してね。':'順番を確認してね。'
})};
function pdf(){
 const data=[],off=[0];let length=0;
 function write(p){data.push(p);length+=typeof p==='string'?p.length:p.size}
 function obj(id,s,b){off[id]=length;write(id+' 0 obj\n'+s);if(b){write('\nstream\n');write(b);write('\nendstream')}write('\nendobj\n')}
 write('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+rows.length+' /Kids ['+rows.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>');
 rows.forEach(({w,h,blob},i)=>{
 const id=3+3*i,x=+(842*w/Math.max(w,h)).toFixed(3),y=+(842*h/Math.max(w,h)).toFixed(3);
 obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+x+' '+y+'] /Resources << /XObject << /Img '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
 obj(id+1,'<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+blob.size+' >>',blob);
 const cmd='q '+x+' 0 0 '+y+' 0 0 cm /Img Do Q';obj(id+2,'<< /Length '+cmd.length+' >>',new Blob([cmd]))
 });
 const pos=length;write('xref\n0 '+off.length+'\n0000000000 65535 f \n');off.slice(1).forEach(o=>write(String(o).padStart(10,'0')+' 00000 n \n'));write('trailer\n<< /Size '+off.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n');return new Blob(data,{type:'application/pdf'})
}
$('save').onclick=()=>{if(!rows.length)return;const a=document.createElement('a');a.href=URL.createObjectURL(pdf());a.download=($('name').value.trim().replace(/[\\/:*?"<>|]/g,'_').replace(/\.pdf$/i,'')||'book')+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);show('保存先でPDFを確認してね。')};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('prompt').textContent);$('copy').textContent='コピーできました！'}catch{getSelection().selectAllChildren($('prompt'));$('copy').textContent='選択した文をコピーしてね'}};
