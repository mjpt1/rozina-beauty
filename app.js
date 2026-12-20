const $=s=>document.querySelector(s),modal=$('dialog'),num=n=>n.toLocaleString('fa-IR'),money=n=>num(n)+' تومان'
const categories=flower?['گل','تزئینات']:['آرایش','ابزار','عطر']
const defaults=names.map((name,id)=>({name,id,price:prices[id],active:true,category:flower?+(id>4):id===4?1:id===6?2:0}))
const store=JSON.parse(localStorage.settings||'null')||{goods:defaults,zones:[{name:'مرکز شهر',fee:35000},{name:'غرب شهر',fee:55000}]}
const cart=JSON.parse(localStorage.cart||'[]'),queue=[],products=[],rates=[]
let page=0,mode=flower?Number(localStorage.mode||8):8,pendingView
const icon=id=>'<i style="--pos:'+id%3*50+'% '+Math.floor(id/3)*50+'%"></i>'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let muted=localStorage.muted==='true',seq=0,voice,timer,ctx,analyser
const lips=$('#hello span'),speech=$('#speech')
function stop(){
 seq++;voice?.pause();lips.style.transform='scale(0)'
}
function speak(n){
 stop()
 const key=seq
 speech.hidden=false;speech.textContent=phrases[n]
 clearTimeout(timer);timer=setTimeout(()=>speech.hidden=true,4000)
 if(muted)return
 voice=new Audio('voice/'+n+'.mp3')
 if(location.protocol!=='file:'&&window.AudioContext){
  ctx??=new AudioContext()
  ctx.resume()
  analyser=ctx.createAnalyser();analyser.fftSize=1024
  ctx.createMediaElementSource(voice).connect(analyser).connect(ctx.destination)
 }
 const wave=new Float32Array(1024)
 function lip(){
  if(seq!==key)return
  let a=Math.abs(Math.sin(voice.currentTime*14))*.75
  if(analyser){
   analyser.getFloatTimeDomainData(wave)
   a=Math.min(1,10*Math.sqrt(wave.reduce((s,x)=>s+x*x,0)/wave.length))
  }
  lips.style.transform='rotate(-13deg) scaleY('+a+')'
  if(!voice.ended)requestAnimationFrame(lip)
  else lips.style.transform='scale(0)'
 }
 voice.play().then(()=>{if(!reduced.matches)lip()}).catch(()=>{})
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
function draw(){
 const art=$('#art')
 art.replaceChildren()
 function place(id,x,y,size,angle,z){
  art.insertAdjacentHTML('beforeend',icon(id))
  Object.assign(art.lastChild.style,{left:x+'%',top:y+'%',width:size+'%',zIndex:z})
  art.lastChild.style.setProperty('--rotate',angle+'deg')
 }
 const ids=cart.flatMap((n,i)=>Array(Math.min(5,n)).fill(store.goods[i].id))
 if(flower){
  const stems=ids.filter(id=>id!==6)
  place(mode,50,mode===7?69:68,mode===7?56:40,0,3)
  stems.forEach((id,k)=>{
   const angle=k*2.4,r=Math.sqrt(k/Math.max(1,stems.length-1))
   place(id,50+Math.cos(angle)*r*(mode===7?24:18),40+Math.sin(angle)*r*16,Math.max(13,28-stems.length*.86),Math.sin(k)*18,id>3?4:5)
  })
  if(ids.includes(6))place(6,50,mode===7?70:76,23,0,6)
 }else{
  const visible=ids.slice(-12)
  visible.forEach((id,k)=>{
   const f=(k+.5)/visible.length-.5
   place(id,50+f*51,36+(k%3)*5,Math.max(22,34-visible.length),f*48,1)
  })
  place(8,50,68,66,0,3)
 }
 $('#modes').innerHTML=flower?[8,7].map(m=>'<button aria-pressed="'+(mode===m)+'" onclick="choose('+m+')">'+(m===8?'دسته‌گل':'سبد گل')+'</button>').join(''):''
}
function choose(m){mode=m;localStorage.mode=m;render();speak(m===7?8:9)}
function render(){
 localStorage.cart=JSON.stringify(cart)
 $('#rows').innerHTML=cart.map((n,i)=>n?'<div class="line"><span>'+products[i]+'<small>'+money(n*rates[i])+'</small></span><button onclick="change('+i+',1,this)">+</button>'+num(n)+'<button onclick="change('+i+',-1,this)">−</button></div>':'').join('')||'<p>از ویترین انتخاب کن<br>تا '+pack()+' رو بچینیم.</p>'
 $('#total').textContent=money(subtotal())
 draw()
}
let count=0
function change(i,d,el){
 const start=el.getBoundingClientRect(),b=$('#art').getBoundingClientRect()
 cart[i]=Math.max(0,cart[i]+d)
 render()
 if(d<0)return
 speak(1+count++%3)
 if(reduced.matches)return
 const fly=document.createElement('div')
 fly.innerHTML=icon(store.goods[i].id)
 fly.style.cssText='position:fixed;pointer-events:none;z-index:9;left:'+start.left+'px;top:'+start.top+'px;width:88px'
 fly.firstChild.style.width='100%'
 document.body.append(fly)
 const x=b.left+b.width/2-start.left-44,y=b.top+.35*b.height-start.top
 fly.animate([{transform:'scale(.65)'},{transform:'translate('+x*.5+'px,'+(y*.5-65)+'px) rotate(-15deg)'},{transform:'translate('+x+'px,'+y+'px) scale(.65)',opacity:.15}],{duration:530,easing:'ease-in-out'}).onfinish=()=>fly.remove()
 $('#art').animate([{transform:'scale(1)'},{transform:'scale(1.05)'},{transform:'scale(1)'}],{delay:420,duration:360})
}
function refresh(){
 store.goods.forEach((g,i)=>{products[i]=esc(g.name);rates[i]=g.price;cart[i]=g.active?cart[i]||0:0})
 const active=store.goods.flatMap((g,i)=>g.active?[i]:[])
 const pages=Math.max(1,Math.ceil(active.length/4))
 page=(page+pages)%pages
 $('#pages b').textContent=num(page+1)+' از '+num(pages)
 $('#list').innerHTML=active.slice(page*4,page*4+4).map(i=>'<button class="product" onclick="change('+i+',1,this)">'+icon(store.goods[i].id)+'<span>'+products[i]+'<small>'+money(rates[i])+'</small></span></button>').join('')||'موجودی تمام شد'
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
function summary(scale=false){
 return cart.map((n,i)=>n?line(products[i]+' · '+num(n),scale?'':money(Math.round(n*rates[i]))):'').join('')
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
   items:[pack(),...cart.flatMap((n,i)=>n?[store.goods[i].name+' · '+num(n)+' · '+money(Math.round(n*rates[i]))]:[])]}
  // Keep contact fields in memory only for this page.
  contacts.set(order.id,[f.customer.value,f.phone.value,f.address.value])
  orders.unshift(order);orders.splice(100);saveOrders()
  cart.fill(0);render()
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
$('#manage').onclick=()=>admin(orders.some(o=>!o.seen)?2:0)
$('#order').onclick=()=>show('checkout')
$('#art').onclick=()=>show('cart')
$('#dismiss').onclick=closeBtn.onclick=()=>modal.close()
modal.addEventListener('close',()=>bill.replaceChildren())
refresh();saveOrders()
