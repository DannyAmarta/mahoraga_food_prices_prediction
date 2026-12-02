const $ = (id) => document.getElementById(id);
const money = (n) => new Intl.NumberFormat("id-ID", {maximumFractionDigits:0}).format(n);

async function init(){
  try{
    const r=await fetch('/api/meta'); const m=await r.json(); if(!r.ok) throw new Error(m.error||'Gagal memuat metadata model.');
    $('last-date').textContent=new Intl.DateTimeFormat('id-ID',{dateStyle:'long'}).format(new Date(`${m.last_data_date}T00:00:00`));
    $('caveat').textContent=m.caveat;
    $('commodity').innerHTML=Object.entries(m.commodities).map(([id,name])=>`<option value="${id}">${name}</option>`).join('');
    $('horizon').innerHTML=Array.from({length:m.max_horizon},(_,i)=>`<option value="${i+1}">${i+1} hari kerja</option>`).join('');
  }catch(e){$('error').hidden=false;$('error').textContent=e.message;}
}

$('forecast-form').addEventListener('submit',async(e)=>{
  e.preventDefault(); const button=$('submit'); button.disabled=true; $('error').hidden=true;
  try{
    const r=await fetch('/api/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({commodity:$('commodity').value,horizon:Number($('horizon').value)})});
    const d=await r.json(); if(!r.ok) throw new Error(d.error||'Prediksi gagal.');
    $('result').hidden=false; $('result-name').textContent=d.commodity;
    $('target-date').textContent=new Intl.DateTimeFormat('id-ID',{dateStyle:'long'}).format(new Date(`${d.target_date}T00:00:00`));
    $('result-horizon').textContent=`${d.horizon_business_days} hari kerja`;
    $('point-price').textContent=`Rp ${money(d.price_point_rupiah_per_kg)}`;
    $('interval-range').textContent=`Rp ${money(d.interval_90_rupiah_per_kg.lower)} – Rp ${money(d.interval_90_rupiah_per_kg.upper)} per kg`;
    drawChart(d);
    $('result').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){$('error').hidden=false;$('error').textContent=e.message;}
  finally{button.disabled=false;}
});

function drawChart(data){
  const canvas=$('chart'),ctx=canvas.getContext('2d'),ratio=window.devicePixelRatio||1,w=canvas.clientWidth,h=230;
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);ctx.clearRect(0,0,w,h);
  const hist=data.history, path=data.path, vals=[...hist.map(x=>x.price),...path.map(x=>x.price),data.interval_90_rupiah_per_kg.lower,data.interval_90_rupiah_per_kg.upper];
  let min=Math.min(...vals),max=Math.max(...vals),pad=(max-min)*.12||1;min-=pad;max+=pad;
  const left=45,right=w-8,top=8,bottom=h-27,x=i=>left+(right-left)*i/(hist.length+path.length-1),y=v=>bottom-(bottom-top)*(v-min)/(max-min);
  ctx.font='10px system-ui';ctx.fillStyle='#839087';ctx.strokeStyle='#edf0ed';ctx.lineWidth=1;
  for(let i=0;i<4;i++){const val=min+(max-min)*i/3,yy=y(val);ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.fillText(money(val),2,yy+3);}
  const start=hist.length-1, fx=x(start), fy1=y(data.interval_90_rupiah_per_kg.lower),fy2=y(data.interval_90_rupiah_per_kg.upper);
  ctx.fillStyle='#e4f0e6';ctx.fillRect(fx,Math.min(fy1,fy2),right-fx,Math.abs(fy2-fy1));
  const line=(points,color,width,dash=[],offset=0)=>{ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(x(i+offset),y(v)):ctx.moveTo(x(offset),y(v)));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);};
  line(hist.map(z=>z.price),'#406fba',2);line([hist[hist.length-1].price,...path.map(z=>z.price)],'#1e6848',2,[5,4],start);
  ctx.fillStyle='#839087';ctx.fillText(hist[0].date, left, h-7);ctx.fillText(path[path.length-1].date, Math.max(left,right-78), h-7);
}
init();
