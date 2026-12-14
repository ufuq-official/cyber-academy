/*
 * عارض «شرح المحاضرة»: يحوّل ملفات notes/<id>.md إلى HTML آمن.
 * الصيغة المدعومة (Markdown مبسّط):
 *   ## عنوان قسم   ### عنوان فرعي   فقرات   - قائمة   1. قائمة مرقمة
 *   | جدول | ... |  (سطر الفواصل |---| إلزامي، وجدول بلا عربية يُعرض من اليسار لليمين)
 *   ```  كود  ```
 *   > [!tip|warn|exam|note] عنوان اختياري  ثم أسطر تبدأ بـ >
 *   :::example عنوان ... :::     صندوق مثال محلول
 *   :::details عنوان ... :::     حل أو تفاصيل قابلة للطي
 *   داخل السطر: **غامق**  `صيغة أو كود`  {ov:AB} خط فوقي (NOT)  ^{2} أس  _{10} أساس  {p:5} رابط لصفحة من ملف المحاضرة
 * كل النص يُهرَّب أولاً، فلا يمكن لملف الشرح إدخال HTML.
 */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* كلمة لاتينية: قد تبدأ برقم مع فاصلة علوية (1's) ولا تنتهي بنقطة حتى تبقى نقطة الجملة العربية في مكانها. */
const WORD="(?:\\d+['’-]?)?[A-Za-z][A-Za-z0-9+#'’]*(?:[.-][A-Za-z0-9+#'’]+)*";
const LATIN=new RegExp('('+WORD+'(?:[ ]+(?:[/&=+×-][ ]+)?(?:'+WORD+'|\\d+(?![\\d.]*[\\u0600-\\u06FF])))*)');
const bidi=s=>String(s).split(LATIN).map((p,i)=>i%2?'<bdi>'+esc(p)+'</bdi>':esc(p)).join('');
const ARABIC=/[؀-ۿ]/;

/* علامات داخل الصيغ: تعمل على نص مُهرَّب مسبقاً (الأقواس لا تتغير بالتهريب). */
function marks(h){
  return h.replace(/\{ov:([^{}]+)\}/g,'<span class="ov">$1</span>')
    .replace(/\^\{([^{}]+)\}/g,'<sup>$1</sup>')
    .replace(/_\{([^{}]+)\}/g,'<sub>$1</sub>');
}
/* الكود داخل السطر يُستبدل أولاً بعلامة مؤقتة حتى يمكن أن يقع داخل نص غامق. */
function inline(s,ctx){
  const codes=[];
  const src=String(s).replace(/`([^`]+)`/g,(m,c)=>{codes.push('<code dir="ltr">'+marks(esc(c))+'</code>');return '\uE000'+(codes.length-1)+'\uE001'});
  return fmt(src,ctx).replace(/\uE000(\d+)\uE001/g,(m,i)=>codes[+i]);
}
function fmt(part,ctx){
  let out='',last=0;const re=/\*\*(.+?)\*\*|\{ov:([^{}]+)\}|\^\{([^{}]+)\}|_\{([^{}]+)\}|\{p:(\d+)\}/g;let m;
  while((m=re.exec(part))){
    out+=bidi(part.slice(last,m.index));last=re.lastIndex;
    if(m[1]!=null)out+='<strong>'+fmt(m[1],ctx)+'</strong>';
    else if(m[2]!=null)out+='<bdi dir="ltr"><span class="ov">'+esc(m[2])+'</span></bdi>';
    else if(m[3]!=null)out+='<sup>'+esc(m[3])+'</sup>';
    else if(m[4]!=null)out+='<sub>'+esc(m[4])+'</sub>';
    else out+=ctx&&ctx.page?'<a class="page-ref" href="'+esc(ctx.page(+m[5]))+'">صفحة '+m[5]+'</a>':'صفحة '+m[5];
  }
  return out+bidi(part.slice(last));
}
const CALLOUT={tip:['lightbulb','فكرة تسهّل الحل'],warn:['triangle-alert','انتبه'],exam:['graduation-cap','ركّز على هذا'],note:['info','ملاحظة']};
function slug(n){return 'sec-'+n}

function blocks(lines,ctx){
  let html='',i=0;
  const icon=n=>window.caIcon?window.caIcon(n):'';
  while(i<lines.length){
    const line=lines[i];
    if(!line.trim()){i++;continue}
    /* حاويات ::: */
    let m=line.match(/^:::(example|details)\s*(.*)$/);
    if(m){
      let depth=1,j=i+1;
      for(;j<lines.length;j++){if(/^:::(example|details)\b/.test(lines[j]))depth++;else if(/^:::\s*$/.test(lines[j])&&--depth===0)break}
      const inner=blocks(lines.slice(i+1,j),ctx);
      if(m[1]==='example')html+='<div class="note-example"><div class="note-example-title">'+icon('pencil-ruler')+'<span>'+inline(m[2]||'مثال',ctx)+'</span></div>'+inner+'</div>';
      else html+='<details class="disclosure note-details"><summary>'+icon('eye')+'<span>'+inline(m[2]||'اعرض الحل',ctx)+'</span></summary><div class="disclosure-body">'+inner+'</div></details>';
      i=j+1;continue;
    }
    /* عناوين */
    m=line.match(/^(#{2,4})\s+(.+)$/);
    if(m){
      const lv=m[1].length;
      if(lv===2){ctx.toc.push(m[2]);html+='<h2 id="'+slug(ctx.toc.length)+'" tabindex="-1">'+inline(m[2],ctx)+'</h2>'}
      else html+='<h'+lv+'>'+inline(m[2],ctx)+'</h'+lv+'>';
      i++;continue;
    }
    /* كود */
    if(/^```/.test(line)){
      let j=i+1;const body=[];
      for(;j<lines.length&&!/^```/.test(lines[j]);j++)body.push(lines[j]);
      html+='<pre dir="ltr"><code>'+marks(esc(body.join('\n')))+'</code></pre>';
      i=j+1;continue;
    }
    /* تنبيهات */
    if(/^>/.test(line)){
      const body=[];let j=i;
      for(;j<lines.length&&/^>/.test(lines[j]);j++)body.push(lines[j].replace(/^>\s?/,''));
      let type='note',title='';
      const h=body[0]&&body[0].match(/^\[!(tip|warn|exam|note)\]\s*(.*)$/);
      if(h){type=h[1];title=h[2];body.shift()}
      const [ic,def]=CALLOUT[type];
      html+='<div class="note-callout note-'+type+'">'+icon(ic)+'<div><b class="note-callout-title">'+inline(title||def,ctx)+'</b>'+blocks(body,ctx)+'</div></div>';
      i=j;continue;
    }
    /* جداول */
    if(/^\|/.test(line)&&lines[i+1]&&/^\|\s*:?-{2,}/.test(lines[i+1])){
      const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
      const head=cells(line);const rows=[];let j=i+2;
      for(;j<lines.length&&/^\|/.test(lines[j]);j++)rows.push(cells(lines[j]));
      const all=[head,...rows].flat().join(' ');
      const ltr=!ARABIC.test(all);
      html+='<div class="table-wrap"><table class="note-table'+(ltr?' ltr':'')+'"'+(ltr?' dir="ltr"':'')+'><thead><tr>'+head.map(c=>'<th>'+inline(c,ctx)+'</th>').join('')+'</tr></thead><tbody>'+
        rows.map(r=>'<tr>'+r.map(c=>'<td>'+inline(c,ctx)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
      i=j;continue;
    }
    /* قوائم */
    m=line.match(/^(\s*)([-*]|\d+[.)])\s+(.*)$/);
    if(m&&m[1].length===0){
      const ordered=/\d/.test(m[2]);const items=[];let j=i;
      while(j<lines.length){
        const lm=lines[j].match(/^([-*]|\d+[.)])\s+(.*)$/);
        if(lm&&(/\d/.test(lm[1])===ordered)){items.push([lm[2]]);j++;continue}
        if(items.length&&/^\s{2,}\S/.test(lines[j])){items[items.length-1].push(lines[j].replace(/^\s{2,4}/,''));j++;continue}
        if(items.length&&!lines[j].trim()&&lines[j+1]&&/^\s{2,}\S/.test(lines[j+1])){items[items.length-1].push('');j++;continue}
        break;
      }
      const tag=ordered?'ol':'ul';
      html+='<'+tag+' class="note-list">'+items.map(it=>{
        const first=inline(it[0],ctx), rest=it.slice(1);
        return '<li>'+first+(rest.length?blocks(rest,ctx):'')+'</li>';
      }).join('')+'</'+tag+'>';
      i=j;continue;
    }
    /* فقرة */
    const para=[];let j=i;
    for(;j<lines.length&&lines[j].trim()&&!/^(#{2,4}\s|```|>|\||:::|[-*]\s|\d+[.)]\s)/.test(lines[j]);j++)para.push(lines[j].trim());
    if(!para.length){para.push(line.trim());j=i+1}
    html+='<p>'+inline(para.join(' '),ctx)+'</p>';
    i=j;
  }
  return html;
}
/* يعيد {html, toc:[{id,title}]} */
function render(md,opts){
  const ctx={toc:[],page:opts&&opts.page};
  const html=blocks(String(md).replace(/\r\n?/g,'\n').split('\n'),ctx);
  return {html,toc:ctx.toc.map((t,k)=>({id:slug(k+1),html:inline(t.replace(/\s*\(\{p:\d+\}[^)]*\)/g,''),{})}))};
}
window.caNotes={render,inline};
})();
