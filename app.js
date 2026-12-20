const $=s=>document.querySelector(s),modal=$('dialog'),num=n=>n.toLocaleString('fa-IR'),money=n=>num(n)+' تومان'
const categories=flower?['گل','تزئینات']:['آرایش','ابزار','عطر']
const defaults=names.map((name,id)=>({name,id,price:prices[id],active:true,category:flower?+(id>4):id===4?1:id===6?2:0}))
const store=JSON.parse(localStorage.settings||'null')||{goods:defaults,zones:[{name:'مرکز شهر',fee:35000},{name:'غرب شهر',fee:55000}]}
const cart=JSON.parse(localStorage.cart||'[]'),queue=[],products=[],rates=[]
let page=0,mode=flower?Number(localStorage.mode||8):8,pendingView
const icon=id=>'<i style="--pos:'+id%3*50+'% '+Math.floor(id/3)*50+'%"></i>'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let muted=localStorage.muted==='true',seq=0,voice,timer
const lips=$('#hello span'),speech=$('#speech')
function stop(){
 seq++;voice?.pause();lips.style.opacity=0
}
function speak(n){
 stop()
 const key=seq
 speech.hidden=false;speech.textContent=phrases[n]
 clearTimeout(timer);timer=setTimeout(()=>speech.hidden=true,4000)
 if(muted)return
 const clip=voice=new Audio('voice/'+n+'.mp3')
 // 30 ms RMS samples from this exact recording. Follow playback even after stalls.
 function lip(){
  if(seq!==key)return
  const t=clip.currentTime/.03, i=Math.floor(t)
  const sample=j=>parseInt(levels[n][j]||'0',16)/15
  const a=sample(i)*(1-t+i)+sample(i+1)*(t-i)
  lips.style.opacity=Math.min(1,a*5)
  lips.style.transform='rotate(-15deg) scale('+(0.78+a*.22)+','+a+')'
  if(!clip.ended)requestAnimationFrame(lip)
  else lips.style.opacity=0
 }
 clip.onended=()=>{if(seq===key)lips.style.opacity=0}
 clip.play().then(()=>{if(!reduced.matches)lip()}).catch(()=>{})
}
function soundLabel(){$('#sound').textContent=muted?'صدا خاموش':'صدا روشن'}
soundLabel()
$('#sound').onclick=()=>{muted=!muted;localStorage.muted=muted;soundLabel();muted?stop():speak(0)}
let chat=0
$('#hello').onclick=()=>speak((flower?[0,4]:[0,5,6,7])[chat++%(flower?2:4)])
if(flower){
 let chirp=0
 $('#bird').onclick=()=>{
  speak(5+chirp++%3)
  $('#bird').classList.add('sing')
  setTimeout(()=>$('#bird').classList.remove('sing'),1300)
 }
}
const pack=()=>flower?(mode===7?'سبد گل':'دسته‌گل'):'کیف آرایش'
const shades=[['قرمز','#c51e30',0],['صورتی','#ed5691',-31],['مرجانی','#f27353',17],['آلبالویی','#821437',-17],['آلویی','#883674',-57]]
const isLip=i=>!flower&&store.goods[i].id===0
let picks=JSON.parse(localStorage.picks||'[]')
function repair(){
 const left=[...cart]
 picks=picks.filter(p=>left[p.i]>0&&left[p.i]--)
 left.forEach((n,i)=>{for(let j=0;j<n;j++)picks.push({i,s:0})})
}
const rows=()=>{
 const groups=new Map()
 for(const p of picks){
  const key=p.i+'-'+p.s
  if(!groups.has(key))groups.set(key,{...p,n:0,name:isLip(p.i)?'رژ لب '+shades[p.s][0]:store.goods[p.i].name})
  groups.get(key).n++
 }
 return [...groups.values()]
}
const art=$('#art')
function sprite(id,x,y,w,z,angle=0,s=0){
 art.insertAdjacentHTML('beforeend',icon(id))
 const el=art.lastChild
 Object.assign(el.style,{left:(x-235.2)/369.6*100+'%',top:(y-202.96)/231.28*100+'%',width:w/369.6*100+'%',zIndex:z})
 el.style.setProperty('--rotate',angle+'deg')
 if(!flower&&id===0)el.classList.add('shade'+s)
 return el
}
function compose(visible){
 art.replaceChildren()
 let target
 const last=visible.at(-1)
 if(flower){
  const basket=mode===7
  sprite(mode,420,basket?369:358,basket?220:155,1)
  const flowers=visible.filter(p=>store.goods[p.i].id!==6)
  const n=flowers.length
  // Pack numbered rows from the front. Each stem retains its own visible bloom.
  const cols=Math.ceil(Math.sqrt(n*1.55))||1, bands=Math.ceil(n/cols)
  const size=Math.min(89,(basket?224:196)/cols,142/Math.max(1,bands))
  flowers.forEach((p,k)=>{
   const row=Math.floor(k/cols),width=Math.min(cols,n-row*cols)
   const x=420+(k%cols-(width-1)/2)*size*.94
   const y=(basket?326:315)-row*size*.77-Math.abs(x-420)*.08
   const id=store.goods[p.i].id
   const stem=document.createElement('em')
   const length=Math.hypot(x-420,355-y)
   Object.assign(stem.style,{left:'50%',top:'65.74%',height:length/231.28*100+'%',transform:'rotate('+Math.atan2(x-420,355-y)+'rad)'})
   art.append(stem)
   const el=sprite(id,x,y,size,5+bands-row,(x-420)*.17)
   if(p===last)target={el,x,y,size,stem}
  })
  if(visible.some(p=>store.goods[p.i].id===6)){
   const el=sprite(6,420,382,70,25)
   if(store.goods[last.i].id===6)target={el,x:420,y:382,size:70}
  }
 }else{
  // Both halves share coordinates. The front zipper occludes the product bottoms.
  sprite(8,427,367,220,1)
  const count=visible.length
  visible.forEach((p,k)=>{
   const f=(k+.5)/count-.5,x=420+f*170
   const size=Math.min(106,Math.max(48,260/count))
   const y=337-size*.12-(k%2)*3
   const el=sprite(store.goods[p.i].id,x,y,size,4+k,f*22,p.s)
   if(p===last)target={el,x,y,size}
  })
  sprite(8,427,367,220,40).classList.add('rim')
 }
 return target
}
function draw(){
 compose(picks)
 $('#modes').innerHTML=flower?[8,7].map(m=>'<button aria-pressed="'+(mode===m)+'" onclick="choose('+m+')">'+(m===8?'دسته‌گل':'سبد گل')+'</button>').join(''):''
}
function choose(m){if(queue.length)return;mode=m;localStorage.mode=m;render();speak(m===7?8:9)}
function render(){
 localStorage.cart=JSON.stringify(cart);localStorage.picks=JSON.stringify(picks)
 $('#rows').innerHTML=rows().map(({i,s,n,name})=>'<div class="line"><span>'+esc(name)+'<small>'+money(n*rates[i])+'</small></span><button onclick="change('+i+',1,'+s+')">+</button>'+num(n)+'<button onclick="change('+i+',-1,'+s+')">−</button></div>').join('')||'<p>از ویترین انتخاب کن<br>تا '+pack()+' رو بچینیم.</p>'
 $('#total').textContent=money(subtotal())
 draw()
}
function pick(i){
 if(!isLip(i))return change(i,1,0)
 panel('رنگ رژ لب','<div class="swatches">'+shades.map(([label,color],s)=>'<button onclick="modal.close();change('+i+',1,'+s+')"><div class="shade'+s+'">'+icon(0)+'</div><b style="background:'+color+'"></b>'+label+'</button>').join('')+'</div>'+money(rates[i]))
}
let count=0
function change(i,d,s){
 queue.push({i,d,s})
 if(queue.length===1)drain()
}
async function drain(){
 while(queue.length){
  const {i,d,s}=queue[0]
  if(d<0){
   const k=picks.findLastIndex(p=>p.i===i&&p.s===s)
   if(k>=0){picks.splice(k,1);cart[i]--}
  }else{
   const p={i,s}
   speak(1+count++%3)
   if(!reduced.matches){
    if(art.getBoundingClientRect().bottom<100)window.scrollTo({top:0,behavior:'smooth'})
    await placeByHand(compose([...picks,p]))
   }
   picks.push(p);cart[i]++
  }
  render();queue.shift()
 }
 if(pendingView){const f=pendingView;pendingView=null;f()}
}
function afterMotion(fn){
 if(!queue.length)return fn()
 pendingView=fn
 speech.hidden=false;speech.textContent='یه لحظه تا چیدمان کامل بشه…'
}
function placeByHand({el,x,y,size,stem}){
 const rig=$('#rig'),hand=$('#hand'),arm=$('#arm'),cuff=$('#cuff')
 const startX=flower?501:492, startY=flower?223:226
 const endX=x+Math.min(13,size*.17), endY=y+size*.11
 if(stem)stem.style.opacity=0
 const start=performance.now()
 rig.style.opacity=1
 el.style.zIndex=35
 const clamp=t=>Math.max(0,Math.min(1,t))
 const ease=t=>t*t*(3-2*t)
 return new Promise(resolve=>{
  function tick(now){
   const t=(now-start)/1450
   const reach=ease(clamp((t-.09)/.60)), back=ease(clamp((t-.74)/.26))
   const arc=Math.sin(reach*Math.PI)
   const px=startX+(endX-startX)*reach+back*42
   const py=startY+(endY-startY)*reach-30*arc-back*55
   const angle=-12-68*reach+back*27
   const r=angle*Math.PI/180
   const wx=px-18*Math.sin(r),wy=py+18*Math.cos(r)
   const ex=(flower?497:511)+(px-startX)*.23,ey=(flower?281:316)+(py-startY)*.10
   const dx=wx-ex,dy=wy-ey,len=Math.hypot(dx,dy)
   arm.setAttribute('transform','translate('+ex+' '+ey+') rotate('+(Math.atan2(dy,dx)*180/Math.PI+90)+') scale(1 '+len/70+')')
   const sx=flower?488:504,sy=flower?247:264
   cuff.setAttribute('transform','translate('+ex+' '+ey+') rotate('+(Math.atan2(ex-sx,sy-ey)*180/Math.PI+180)+')')
   hand.setAttribute('transform','translate('+px+' '+py+') rotate('+angle+')')
   rig.style.opacity=Math.min(clamp(t*10),clamp((1-t)*5))
   if(stem)stem.style.opacity=clamp((t-.48)*5)
   if(t<.69){
    const scale=1+(1-reach)*(Math.min(1.4,65/size)-1)
    el.style.transform='translate(-50%,-50%) translate('+((px-endX)*art.clientWidth/369.6)+'px,'+((py-endY)*art.clientWidth/369.6)+'px) scale('+scale+')'
    el.style.opacity=clamp(t*10)
   }else{el.style.transform='';el.style.opacity=1}
   if(t<1)requestAnimationFrame(tick)
   else{rig.style.opacity=0;resolve()}
  }
  requestAnimationFrame(tick)
 })
}
function refresh(){
 store.goods.forEach((g,i)=>{products[i]=esc(g.name);rates[i]=g.price;cart[i]=g.active?cart[i]||0:0})
 repair()
 const active=store.goods.flatMap((g,i)=>g.active?[i]:[])
 const pages=Math.max(1,Math.ceil(active.length/4))
 page=(page+pages)%pages
 $('#pages b').textContent=num(page+1)+' از '+num(pages)
 $('#list').innerHTML=active.slice(page*4,page*4+4).map(i=>'<button class="product" onclick="pick('+i+')">'+icon(store.goods[i].id)+'<span>'+(isLip(i)?'رژ لب · انتخاب رنگ':products[i])+'<small>'+money(rates[i])+'</small></span></button>').join('')||'موجودی تمام شد'
 render()
}
$('#prev').onclick=()=>{page--;refresh()}
$('#next').onclick=()=>{page++;refresh()}
let sx
$('#list').ontouchstart=e=>sx=e.touches[0].clientX
$('#list').ontouchend=e=>{const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>45){e.preventDefault();page+=Math.sign(-dx);refresh()}}
const bill=$('#bill'),primary=$('dialog .primary'),closeBtn=$('#close')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const orders=JSON.parse(localStorage.shopOrders||'[]')
function saveOrders(){
 localStorage.shopOrders=JSON.stringify(orders)
 const n=orders.filter(o=>!o.seen).length
 $('#badge').textContent=n?num(n):''
}
function panel(title,html,action,fn,wide=false){
 modal.classList.toggle('wide',wide)
 $('#title').textContent=title
 bill.innerHTML=html
 primary.hidden=!action;primary.textContent=action||'';primary.onclick=fn||null
 closeBtn.textContent='بازگشت'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
const line=(a,b)=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>'
const subtotal=()=>cart.reduce((s,n,i)=>s+Math.round(n*rates[i]),0)
function summary(){
 return rows().map(({i,n,name})=>line(esc(name)+' · '+num(n),money(n*rates[i]))).join('')
}
function show(type){
 const w=cart.reduce((a,b)=>a+b,0)
 if(!w)return panel('سبد خرید','<p>هنوز محصولی انتخاب نکردی.</p>','دیدن محصولات',()=>{modal.close();$('#list').scrollIntoView({block:'center'})})
 if(type==='cart')return panel('تابلوی خرید',summary()+line('جمع خرید',money(subtotal())),'ثبت سفارش',()=>show('checkout'))
 checkout()
}
function checkout(){
 if(!store.zones.length)return panel('ارسال غیرفعال است','ابتدا در بخش مدیریت یک محدوده تعریف کنید.')
 panel('سفارش آزمایشی · '+pack(),summary()+line('جمع کالاها',money(subtotal()))+
 '<form id="delivery" autocomplete="off"><small>فقط اطلاعات ساختگی وارد کنید. هیچ سفارشی ارسال نمی‌شود.</small>'+
 '<button type="button" class="link" id="sample">پر کردن با اطلاعات نمونه</button>'+
 '<label>نام و نام خانوادگی<input required name="customer" minlength="3" maxlength="60"></label>'+
 '<label>شماره همراه<input required dir="ltr" type="tel" name="phone" placeholder="09xxxxxxxxx" maxlength="11"></label>'+
 '<label>محدودهٔ ارسال<select name="zone">'+store.zones.map((z,i)=>'<option value="'+i+'">'+esc(z.name)+' · '+money(z.fee)+'</option>').join('')+'</select></label>'+
 '<label>آدرس دقیق<textarea required name="address" minlength="8" maxlength="240"></textarea></label>'+
 '<p>پرداخت در محل با کارتخوان سیار پیک</p><div id="totals"></div></form>','تأیید سفارش آزمایشی',()=>form.requestSubmit())
 const form=$('#delivery'),f=form.elements
 $('#sample').onclick=()=>{f.customer.value='مشتری نمونه';f.phone.value='09000000000';f.address.value='خیابان نمونه، کوچه آزمایشی، پلاک ۱';f.phone.setCustomValidity('')}
 f.phone.oninput=()=>{f.phone.value=digits(f.phone.value);f.phone.setCustomValidity('')}
 f.zone.onchange=()=>{
  const fee=store.zones[f.zone.value].fee
  $('#totals').innerHTML=line('هزینهٔ پیک',money(fee))+line('جمع نهایی',money(subtotal()+fee))
 }
 f.zone.onchange()
 form.onsubmit=e=>{
  e.preventDefault()
  if(!/^09[0-9]{9}$/.test(f.phone.value)){f.phone.setCustomValidity('شمارهٔ همراه ۱۱ رقمی با ۰۹ شروع می‌شود.');form.reportValidity();return}
  if(f.customer.value.trim().length<3||f.address.value.trim().length<8){alert('نام و آدرس را کامل وارد کنید.');return}
  const zone=store.zones[f.zone.value]
  const order={id:Date.now(),date:new Date().toLocaleString('fa-IR'),zone:zone.name,fee:zone.fee,total:subtotal()+zone.fee,
   items:[pack(),...rows().map(({i,n,name})=>name+' · '+num(n)+' · '+money(n*rates[i]))]}
  // Keep contact fields in memory only for this page.
  contacts.set(order.id,[f.customer.value,f.phone.value,f.address.value])
  orders.unshift(order);orders.splice(100);saveOrders()
  cart.fill(0);picks=[];render()
  panel('سفارش آزمایشی ثبت شد',receipt(order)+'<small>این رسید فقط در همین مرورگر است. پرداخت و ارسال انجام نمی‌شود.</small>','سفارش جدید',()=>modal.close())
  closeBtn.textContent='بستن'
  modal.addEventListener('close',()=>{window.scrollTo(0,0);speak(10)},{once:true})
 }
}
const contacts=new Map()
function receipt(o){
 return '<article><b>شماره '+num(o.id%10000000).replaceAll('٬','')+'</b> · '+esc(o.date)+'<p>'+o.items.map(esc).join('<br>')+'</p>'+
 (contacts.has(o.id)?'<p>'+contacts.get(o.id).map(esc).join(' · ')+'</p>':'')+line(esc(o.zone)+' · پیک',money(o.fee))+line('پرداخت در محل',money(o.total))+'</article>'
}
const digits=s=>s.replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)%16))
function admin(tab=0){
 const tabs='<small>مدیریت آزمایشی · تغییرات فقط در همین مرورگر ذخیره می‌شوند.</small><div class="tabs">'+['محصولات و قیمت','محدوده و پیک','سفارش‌ها'].map((s,i)=>'<button aria-pressed="'+(i===tab)+'" onclick="admin('+i+')">'+s+'</button>').join('')+'</div>'
 if(tab===2){
  panel('مدیریت فروشگاه',tabs+(orders.map(o=>(o.seen?'':'<strong>سفارش جدید</strong>')+receipt(o)).join('')||'<p>هنوز سفارشی ثبت نشده.</p>'),orders.length?'خوانده شدن همه':'',()=>{orders.forEach(o=>o.seen=true);saveOrders();admin(2)},true)
  return
 }
 const zones=tab===1
 const rows=structuredClone(zones?store.zones:store.goods)
 panel('مدیریت فروشگاه',tabs+'<form id="editor"></form><button class="link" id="add">+ افزودن '+(zones?'محدوده':'محصول')+'</button><p id="feedback" role="status"></p>','ذخیرهٔ تغییرات',()=>editor.requestSubmit(),true)
 const editor=$('#editor')
 function add(g){
  const row=document.createElement('fieldset')
  row.innerHTML='<label>نام<input required maxlength="'+(zones?32:18)+'" value="'+esc(g.name)+'"></label><label>'+(zones?'پیک':'قیمت')+' (تومان)<input type="number" min="'+(zones?0:1)+'" max="100000000" required value="'+(zones?g.fee:g.price)+'"></label>'+
   (zones?'<button type="button" class="link">حذف</button>':'<label>دسته<select>'+categories.map((c,i)=>'<option '+(i===g.category?'selected':'')+'>'+c+'</option>').join('')+'</select></label><label>عکس<select>'+defaults.map(d=>'<option '+(d.id===g.id?'selected':'')+'>'+d.name+'</option>').join('')+'</select></label><label><input type="checkbox" '+(g.active?'checked':'')+'> موجود</label>')
  if(zones)row.querySelector('button').onclick=()=>row.remove()
  editor.append(row)
 }
 rows.forEach(add)
 $('#add').onclick=()=>{add({name:'',fee:0,price:1,active:true});editor.lastChild.querySelector('input').focus()}
 editor.onsubmit=e=>{
  e.preventDefault()
  const values=[...editor.children].map(row=>{
   const [title,amount,category,photo,active]=row.querySelectorAll('input,select')
   const name=title.value.trim()
   return zones?{name,fee:+amount.value}:{name,price:+amount.value,category:category.selectedIndex,id:photo.selectedIndex,active:active.checked}
  })
  if(values.some(v=>!v.name)||new Set(values.map(v=>v.name)).size!==values.length){$('#feedback').textContent='نام‌ها باید کامل و غیرتکراری باشند.';return}
  if(zones)store.zones=values
  else{store.goods=values;store.date=new Date().toLocaleDateString('fa-IR')}
  localStorage.settings=JSON.stringify(store);refresh()
  $('#feedback').textContent='تغییرات ذخیره شد.'
 }
}
$('#qr').onclick=()=>panel('کد فروشگاه','<img width="220" style="max-width:100%" src="qr.png" alt="کد ورود به فروشگاه"><p>برای چاپ روی تراکت، نسخهٔ برداری را دریافت کنید.</p><p><a download href="qr.svg">دانلود SVG</a> · <a download href="qr.png">دانلود PNG</a></p>')
$('#manage').onclick=()=>afterMotion(()=>admin(orders.some(o=>!o.seen)?2:0))
$('#order').onclick=()=>afterMotion(()=>show('checkout'))
$('#art').onclick=()=>afterMotion(()=>show('cart'))
$('#dismiss').onclick=closeBtn.onclick=()=>modal.close()
modal.addEventListener('close',()=>bill.replaceChildren())
refresh();saveOrders()
