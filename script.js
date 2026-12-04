(() => {
    'use strict';
    const KEYS=['customers','services','technicians','spareparts','transactions','settings'];
    const STATUSES=['Menunggu Pengecekan','Sedang Dicek','Menunggu Persetujuan Pelanggan','Menunggu Sparepart','Sedang Dikerjakan','Selesai','Sudah Diambil','Dibatalkan'];
    const CATEGORIES=['Kipas Angin','Mesin Cuci','Kulkas','Freezer','AC','Pompa Air','Rice Cooker','Blender','Dispenser','Power Tools','Dinamo','Lainnya'];
    const QUICK=['Mati Total','Tidak Dingin','Putaran Lemah','Macet','Korslet','Bocor','Suara Kasar','Bau Gosong'];
    const NAV=[
      ['dashboard','layout-dashboard','Dashboard'],
      ['services','clipboard-list','Data Servis'],
      ['customers','users-round','Pelanggan'],
      ['technicians','hard-hat','Teknisi'],
      ['spareparts','boxes','Sparepart'],
      ['reports','chart-no-axes-column-increasing','Laporan'],
      ['settings','settings-2','Pengaturan']
    ];
    const STATUS_COLORS={
      'Menunggu Pengecekan':['#eaf0f6','#526276'],'Sedang Dicek':['#e7f1ff','#2465c7'],
      'Menunggu Persetujuan Pelanggan':['#fff4db','#a76500'],'Menunggu Sparepart':['#fff0e4','#bf5d0b'],
      'Sedang Dikerjakan':['#e6f7f1','#137b5b'],'Selesai':['#e9f8ed','#268044'],
      'Sudah Diambil':['#eeeafd','#6650b5'],'Dibatalkan':['#ffebeb','#c13d48']
    };
    const $=(selector,root=document)=>root.querySelector(selector);
    const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
    const uid=()=>crypto.randomUUID?crypto.randomUUID():`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
    const dateOffset=n=>{const d=new Date();d.setDate(d.getDate()-n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
    const money=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n)||0);
    const dateText=value=>value?new Intl.DateTimeFormat('id-ID',{day:'2-digit',month:'short',year:'numeric'}).format(new Date(`${String(value).slice(0,10)}T00:00:00`)):'—';
    const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const statusBadge=status=>{const [bg,fg]=STATUS_COLORS[status]||['#edf0f5','#536174'];return `<span class="status" style="background:${bg};color:${fg}"><span class="w-1.5 h-1.5 rounded-full" style="background:${fg}"></span>${escapeHTML(status)}</span>`};
    let db={customers:[],services:[],technicians:[],spareparts:[],transactions:[],settings:{}};
    let page='dashboard', search='', moduleSearch='', serviceFilter='Semua Status', categoryFilter='', pageNumber=1, chartRefs=[], photoDraft={}, reportPeriod='30';
    const PAGE_SIZE=10;

    function seedDatabase(){
      const techs=[
        {id:uid(),name:'Budi Santoso',phone:'081234567801',specialty:'Elektronik rumah tangga',active:true},
        {id:uid(),name:'Rizky Pratama',phone:'081234567802',specialty:'AC & pendingin',active:true},
        {id:uid(),name:'Andi Wijaya',phone:'081234567803',specialty:'Dinamo & power tools',active:true}
      ];
      const people=[
        ['Siti Rahmawati','081298765410','Jl. Melati No. 12, Jakarta'],
        ['Agus Setiawan','081377733210','Jl. Kenanga No. 8, Jakarta'],
        ['Dewi Anggraini','085612344567','Jl. Mawar No. 5, Depok'],
        ['Hendra Saputra','082112223344','Jl. Cempaka No. 21, Bekasi'],
        ['Rina Kartika','081298765432','Jl. Anggrek No. 15, Jakarta'],
        ['Fajar Nugroho','087788990011','Jl. Flamboyan No. 3, Tangerang'],
        ['Maya Putri','081345678901','Jl. Dahlia No. 18, Depok'],
        ['Tono Wijaya','082233445566','Jl. Teratai No. 10, Jakarta'],
        ['Lina Marlina','085677889900','Jl. Kamboja No. 2, Bekasi'],
        ['Yusuf Hidayat','081211223344','Jl. Nusa Indah No. 7, Jakarta']
      ];
      const customers=people.map(([name,phone,address],i)=>({id:uid(),name,phone,address,note:i===0?'Pelanggan prioritas':'' ,favorite:i===0,createdAt:new Date().toISOString()}));
      const models=[
        ['Kipas Angin','Miyako','KAS-1618','Putaran lemah','Sedang Dikerjakan'],
        ['Kipas Angin','Cosmos','16-SDB','Suara kasar saat berputar','Menunggu Pengecekan'],
        ['Mesin Cuci','Sharp','ES-T85CR','Air tidak dapat dibuang','Menunggu Sparepart'],
        ['Mesin Cuci','LG','T2108VSPM','Tidak dapat berputar','Sedang Dicek'],
        ['Kulkas','Polytron','PRB-219','Freezer tidak dingin','Menunggu Persetujuan Pelanggan'],
        ['Kulkas','Sharp','SJ-236ND','Mati total','Selesai'],
        ['AC','Panasonic','CS-PN9WKJ','AC kurang dingin','Sedang Dikerjakan'],
        ['Pompa Air','Shimizu','PS-135E','Pompa air bocor','Menunggu Pengecekan'],
        ['Power Tools','Bosch','GBM 13 RE','Bau gosong saat digunakan','Sudah Diambil'],
        ['Rice Cooker','Miyako','MCM-606A','Nasi tidak matang merata','Menunggu Pengecekan']
      ];
      const services=models.map((m,i)=>{
        const d=dateOffset(i%7), customer=customers[i], id=uid();
        return {id,code:`ELK-${d.replaceAll('-','')}-${String(i+1).padStart(3,'0')}`,customerId:customer.id,customerName:customer.name,phone:customer.phone,address:customer.address,customerNote:customer.note,category:m[0],brand:m[1],model:m[2],serial:`SN${(i+1).toString().padStart(6,'0')}`,complaint:m[3],status:m[4],technician:techs[i%3].name,serviceType:i%2?'Home Service':'Drop-Off Bengkel',createdAt:d,estimate:150000+i*25000,finishDate:dateOffset(-3),checklist:['Kabel Power'],condition:[],physicalNote:'Kondisi pemakaian normal',photos:{},diagnosis:'',actualDamage:'',jobs:[],partsUsed:[],deposit:0,total:0,warrantyDays:i===5||i===8?30:0,statusLog:[{status:m[4],at:new Date(`${d}T09:00:00`).toISOString()}],paidTotal:0};
      });
      services[5].total=150000;services[5].deposit=0;services[5].warrantyDays=30;
      services[8].total=250000;services[8].deposit=250000;services[8].warrantyDays=30;
      const spareparts=[
        ['Kapasitor 2.5 uF','Kelistrikan',12000,20000,14,5],
        ['Bearing 6202','Mesin Cuci',18000,30000,3,5],
        ['Thermal Fuse','Elektronik',8000,15000,18,5],
        ['Relay Kulkas','Pendingin',35000,55000,7,3],
        ['Kabel Power Universal','Kelistrikan',10000,18000,22,5],
        ['Fan Motor AC','AC',120000,165000,2,3]
      ].map(p=>({id:uid(),name:p[0],category:p[1],buyPrice:p[2],sellPrice:p[3],stock:p[4],minStock:p[5]}));
      const transactions=[
        {id:uid(),serviceId:services[5].id,code:services[5].code,customerName:services[5].customerName,amount:150000,date:dateOffset(2),type:'Pelunasan'},
        {id:uid(),serviceId:services[8].id,code:services[8].code,customerName:services[8].customerName,amount:250000,date:dateOffset(0),type:'Pelunasan'},
        {id:uid(),serviceId:services[6].id,code:services[6].code,customerName:services[6].customerName,amount:100000,date:dateOffset(1),type:'DP'}
      ];
      services[6].deposit=100000;services[6].paidTotal=100000;
      db={customers,services,technicians:techs,spareparts,transactions,settings:{theme:'light',workshopName:'ServisKu',workshopPhone:'081234567890',workshopAddress:'Jl. Raya Bengkel No. 10, Jakarta',owner:'Admin Bengkel',defaultPaper:'80mm'}};
      persist();
    }

    function loadDatabase(){
      let initialized=false;
      try{initialized=localStorage.getItem('servisku_initialized')==='true'}catch(e){console.error('LocalStorage tidak tersedia',e)}
      if(initialized){
        for(const key of KEYS){try{const raw=localStorage.getItem(`servisku_${key}`);if(raw!==null)db[key]=JSON.parse(raw)}catch(e){console.error(`Gagal membaca ${key}`,e);}}
      }
      if(!initialized)seedDatabase();
      db.settings=db.settings||{};
      if(!Array.isArray(db.customers))db.customers=[];
      if(!Array.isArray(db.technicians))db.technicians=[];
      if(!Array.isArray(db.spareparts))db.spareparts=[];
      if(!Array.isArray(db.transactions))db.transactions=[];
    }
    function persist(){
      try{for(const key of KEYS)localStorage.setItem(`servisku_${key}`,JSON.stringify(db[key]));localStorage.setItem('servisku_initialized','true');return true}
      catch(error){console.error('Penyimpanan lokal gagal',error);toast(error?.name==='QuotaExceededError'?'Penyimpanan browser penuh. Hapus foto lama atau ekspor backup.':'Data gagal disimpan ke browser.','error');return false}
    }
    function toast(message,type='success'){
      const root=$('#toastRoot'),id=uid();const colors=type==='error'?'bg-rose-600':type==='warning'?'bg-amber-500':'bg-slate-900';
      root.insertAdjacentHTML('beforeend',`<div id="${id}" class="toast pointer-events-auto ${colors} text-white rounded-xl shadow-xl px-4 py-3 flex items-center gap-2 text-xs"><i data-lucide="${type==='error'?'circle-alert':type==='warning'?'triangle-alert':'circle-check'}" class="w-4 h-4"></i>${escapeHTML(message)}</div>`);
      icons();setTimeout(()=>document.getElementById(id)?.remove(),3200);
    }
    function icons(){if(window.lucide)lucide.createIcons()}
    function uiScaleValue(){
      const value=Number(db.settings.uiScale);
      return Number.isFinite(value)?Math.min(1.15,Math.max(.85,value)):1;
    }
    function setTheme(){
      document.body.classList.toggle('dark',db.settings.theme==='dark');
      document.documentElement.style.zoom=String(uiScaleValue());
    }
    function saveUiScale(value){
      const next=Math.round(Math.min(1.15,Math.max(.85,Number(value)||1))*100)/100;
      const previous=db.settings.uiScale;
      if(uiScaleValue()===next)return;
      db.settings.uiScale=next;
      if(!persist()){db.settings.uiScale=previous;setTheme();return}
      render();
      toast(`Ukuran tampilan ${Math.round(next*100)}%.`);
    }
    function serviceNumber(){
      const prefix=`ELK-${todayISO().replaceAll('-','')}-`;
      const highest=db.services.filter(s=>s.code.startsWith(prefix)).reduce((n,s)=>Math.max(n,Number(s.code.slice(prefix.length))||0),0);
      return prefix+String(highest+1).padStart(3,'0');
    }
    function setPage(next){page=next;pageNumber=1;moduleSearch='';render()}
    function renderNav(){
      $('#sideNav').innerHTML=NAV.map(([id,icon,label])=>`<button class="nav-link ${page===id?'active':''}" data-page="${id}"><i data-lucide="${icon}" class="w-[18px] h-[18px]"></i>${label}${id==='spareparts'&&lowStockCount()?`<span class="ml-auto bg-orange-100 text-orange-700 rounded-full px-2 py-0.5 text-[9px]">${lowStockCount()}</span>`:''}</button>`).join('');
      $('#mobileNav').innerHTML=NAV.filter(x=>['dashboard','services','customers','spareparts'].includes(x[0])).map(([id,icon,label])=>`<button class="mobile-link ${page===id?'active':''}" data-page="${id}"><i data-lucide="${icon}"></i><span>${label==='Dashboard'?'Home':label==='Sparepart'?'Stok':label}</span></button>`).join('')+`<button class="mobile-link ${['technicians','reports','settings'].includes(page)?'active':''}" data-action="mobile-more"><i data-lucide="menu"></i><span>Lainnya</span></button>`;
    }
    function render(){
      setTheme();renderNav();$('#sidebarName').textContent=db.settings.owner||'Admin Bengkel';
      const notice=$('#noticeDot');if(notice)notice.classList.toggle('hidden',!lowStockCount()&&!db.services.some(s=>s.status==='Selesai'));
      const meta=NAV.find(n=>n[0]===page)||NAV[0];$('#pageTitle').textContent=meta[2];
      $('#pageSub').textContent=({dashboard:'Ringkasan aktivitas bengkel Anda',services:'Pantau dan kelola semua pekerjaan servis',customers:'Kelola pelanggan dan riwayat servis',technicians:'Kelola tim dan penugasan teknisi',spareparts:'Stok barang dan sparepart bengkel',reports:'Ringkasan performa operasional',settings:'Preferensi dan pengelolaan data lokal'})[page];
      const view=$('#view');
      if(page==='dashboard')view.innerHTML=dashboardView();
      else if(page==='services')view.innerHTML=servicesView();
      else if(page==='customers')view.innerHTML=customersView();
      else if(page==='technicians')view.innerHTML=techniciansView();
      else if(page==='spareparts')view.innerHTML=partsView();
      else if(page==='reports')view.innerHTML=reportsView();
      else view.innerHTML=settingsView();
      icons();requestAnimationFrame(initCharts);
    }
    function lowStockCount(){return db.spareparts.filter(p=>Number(p.stock)<=Number(p.minStock)).length}
    function sum(arr,fn){return arr.reduce((n,x)=>n+(Number(fn(x))||0),0)}
    function availableCategories(){return [...new Set([...CATEGORIES,...db.services.map(s=>String(s.category||'').trim()).filter(Boolean)])]}
    function serviceTotal(s){return Number(s.total)||sum(s.jobs||[],x=>x.price)+sum(s.partsUsed||[],x=>Number(x.qty)*Number(x.price))||Number(s.estimate)||0}
    function unpaid(s){return Math.max(0,serviceTotal(s)-(Number(s.paidTotal)||Number(s.deposit)||0))}
    function warrantyActive(s){const base=s.status==='Sudah Diambil'?s.updatedAt||s.createdAt:null;if(!base||!s.warrantyDays)return false;const end=new Date(base);end.setDate(end.getDate()+Number(s.warrantyDays));return end>=new Date()}
    function dashboardView(){
      const today=todayISO(),todays=db.services.filter(s=>s.createdAt===today),transactionsToday=db.transactions.filter(t=>t.date===today);
      const month=todayISO().slice(0,7),transactionsMonth=db.transactions.filter(t=>String(t.date).startsWith(month));
      const statusCards=STATUSES.filter(s=>s!=='Dibatalkan').map(s=>({label:s,count:db.services.filter(x=>x.status===s).length}));
      const active=db.services.filter(s=>!['Selesai','Sudah Diambil','Dibatalkan'].includes(s.status)).sort((a,b)=>String(b.createdAt).localeCompare(a.createdAt));
      const categories={};db.services.forEach(s=>categories[s.category]=(categories[s.category]||0)+1);
      const topCategory=Object.entries(categories).sort((a,b)=>b[1]-a[1])[0];
      const metrics=[
        ['Pendapatan hari ini',money(sum(transactionsToday,t=>t.amount)),'wallet','text-emerald-600','bg-emerald-50'],
        ['Pendapatan bulan ini',money(sum(transactionsMonth,t=>t.amount)),'chart-no-axes-column-increasing','text-blue-600','bg-blue-50'],
        ['Servis hari ini',todays.length,'clipboard-check','text-violet-600','bg-violet-50'],
        ['Servis bulan ini',db.services.filter(s=>String(s.createdAt).startsWith(month)).length,'calendar-days','text-amber-600','bg-amber-50'],
        ['Unit belum diambil',db.services.filter(s=>s.status==='Selesai').length,'package-check','text-orange-600','bg-orange-50'],
        ['Garansi aktif',db.services.filter(warrantyActive).length,'badge-check','text-teal-600','bg-teal-50']
      ];
      const activeRows=active.slice(0,7).map(s=>`<tr>
        <td><button class="font-bold text-brand-700 hover:underline" data-action="service-detail" data-id="${s.id}">${escapeHTML(s.code)}</button><div class="text-[10px] muted mt-1">${dateText(s.createdAt)}</div></td>
        <td><div class="font-semibold">${escapeHTML(s.customerName)}</div><div class="text-[10px] muted">${escapeHTML(s.phone)}</div></td>
        <td>${escapeHTML(s.brand)} ${escapeHTML(s.category)}</td><td>${escapeHTML(s.technician||'Belum ditugaskan')}</td>
        <td><select class="field !w-auto !py-1.5 !px-2 !text-[10px]" data-status-id="${s.id}">${STATUSES.map(x=>`<option ${x===s.status?'selected':''}>${escapeHTML(x)}</option>`).join('')}</select></td>
      </tr>`).join('');
      return `<div class="space-y-6">
        <div class="heading-row flex items-center justify-between gap-4">
          <div><h2 class="text-xl font-extrabold">Selamat ${greeting()}, ${escapeHTML(db.settings.owner||'Admin')} 👋</h2><p class="text-xs muted mt-1">Berikut ringkasan operasional bengkel hari ini.</p></div>
          <button class="btn btn-primary" data-action="new-service"><i data-lucide="plus" class="w-4 h-4"></i>Terima Servis</button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 stat-grid">${statusCards.map(x=>`<div class="card stat-card p-4"><div class="text-[10px] muted font-semibold min-h-7">${x.label}</div><div class="text-2xl font-extrabold mt-1">${x.count}</div><div class="mt-2">${statusBadge(x.label)}</div></div>`).join('')}</div>
        <div class="grid grid-cols-2 lg:grid-cols-3 gap-3 stat-grid">${metrics.map(([label,value,icon,color,bg])=>`<div class="card stat-card p-4"><div class="flex justify-between items-start"><span class="text-[10px] muted font-semibold">${label}</span><span class="${bg} ${color} w-8 h-8 rounded-xl grid place-items-center"><i data-lucide="${icon}" class="w-4 h-4"></i></span></div><div class="font-extrabold text-lg mt-3 truncate">${value}</div></div>`).join('')}</div>
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div class="card p-4"><div class="font-bold text-sm">Pendapatan 7 hari terakhir</div><div class="text-[10px] muted mt-1">Berdasarkan transaksi yang tercatat</div><div class="h-[210px] mt-3"><canvas id="revenueChart"></canvas></div></div>
          <div class="card p-4"><div class="font-bold text-sm">Status servis</div><div class="text-[10px] muted mt-1">Komposisi semua pekerjaan</div><div class="h-[210px] mt-3 flex justify-center"><canvas id="statusChart"></canvas></div></div>
          <div class="card p-4"><div class="font-bold text-sm">Kategori alat</div><div class="text-[10px] muted mt-1">Servis paling sering diterima</div><div class="h-[210px] mt-3"><canvas id="categoryChart"></canvas></div></div>
        </div>
        <div class="card overflow-hidden">
          <div class="flex items-center justify-between px-5 py-4 border-b border-soft"><div><div class="font-bold text-sm">Antrian aktif</div><div class="text-[10px] muted mt-1">${active.length} unit menunggu proses</div></div><button class="btn btn-secondary !py-2 !text-[11px]" data-page="services">Semua servis <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i></button></div>
          ${active.length?`<div class="table-wrap"><table><thead><tr><th>No. Servis</th><th>Pelanggan</th><th>Unit</th><th>Teknisi</th><th>Status (klik untuk ubah)</th></tr></thead><tbody>${activeRows}</tbody></table></div>`:emptyState('check-check','Antrian kosong','Semua pekerjaan aktif sudah ditangani.')}
        </div>
        ${lowStockCount()?`<button class="card p-4 flex w-full items-center gap-3 text-left border-orange-200" data-page="spareparts"><span class="w-10 h-10 rounded-xl bg-orange-100 text-orange-700 grid place-items-center"><i data-lucide="triangle-alert" class="w-5 h-5"></i></span><span class="flex-1"><b class="text-sm">${lowStockCount()} item stok menipis</b><span class="block text-[10px] muted mt-1">Periksa daftar sparepart untuk melakukan restock.</span></span><i data-lucide="chevron-right" class="w-4 h-4 muted"></i></button>`:''}
      </div>`;
    }
    function greeting(){const h=new Date().getHours();return h<11?'pagi':h<15?'siang':h<18?'sore':'malam'}
    function emptyState(icon,title,subtitle){return `<div class="py-14 text-center"><div class="w-12 h-12 rounded-2xl bg-blue-50 text-brand-600 mx-auto grid place-items-center"><i data-lucide="${icon}" class="w-6 h-6"></i></div><div class="font-bold text-sm mt-3">${title}</div><div class="text-xs muted mt-1">${subtitle}</div></div>`}
    function initCharts(){
      chartRefs.forEach(c=>c.destroy());chartRefs=[];
      if(page==='dashboard'&&window.Chart){
        const days=Array.from({length:7},(_,i)=>dateOffset(6-i)),labels=days.map(d=>new Intl.DateTimeFormat('id-ID',{weekday:'short'}).format(new Date(`${d}T00:00:00`)));
        const revenue=days.map(d=>sum(db.transactions.filter(t=>t.date===d),t=>t.amount));
        const shared={responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{font:{size:9}}},y:{beginAtZero:true,grid:{color:'rgba(120,140,170,.12)'},ticks:{font:{size:9},callback:v=>v>=1000000?`${v/1000000}jt`:v>=1000?`${v/1000}rb`:v}}}};
        const ctx=$('#revenueChart');if(ctx)chartRefs.push(new Chart(ctx,{type:'bar',data:{labels,datasets:[{data:revenue,backgroundColor:'#4385f5',borderRadius:7,maxBarThickness:28}]},options:shared}));
        const statusCtx=$('#statusChart');if(statusCtx)chartRefs.push(new Chart(statusCtx,{type:'doughnut',data:{labels:STATUSES,datasets:[{data:STATUSES.map(s=>db.services.filter(x=>x.status===s).length),backgroundColor:['#94a3b8','#4385f5','#f5bd4f','#fb923c','#14a783','#42ad61','#8b79de','#e65d66'],borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{position:'right',labels:{boxWidth:9,boxHeight:9,padding:9,font:{size:9}}}}}}));
        const cats=Object.entries(db.services.reduce((a,s)=>(a[s.category]=(a[s.category]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]).slice(0,6);
        const catCtx=$('#categoryChart');if(catCtx)chartRefs.push(new Chart(catCtx,{type:'bar',data:{labels:cats.map(x=>x[0]),datasets:[{data:cats.map(x=>x[1]),backgroundColor:'#f6b33d',borderRadius:6,maxBarThickness:21}]},options:{...shared,indexAxis:'y',scales:{x:{beginAtZero:true,grid:{color:'rgba(120,140,170,.12)'},ticks:{stepSize:1,font:{size:9}}},y:{grid:{display:false},ticks:{font:{size:9}}}}}}));
      }else if(page==='reports'&&window.Chart){
        const ctx=$('#reportChart');if(ctx){const entries=reportEntries();chartRefs.push(new Chart(ctx,{type:'bar',data:{labels:entries.map(x=>x.label),datasets:[{type:'bar',label:'Pendapatan',data:entries.map(x=>x.amount),backgroundColor:'#4385f5',borderRadius:6,yAxisID:'y'},{type:'line',label:'Jumlah servis',data:entries.map(x=>x.count),borderColor:'#f6b33d',backgroundColor:'#f6b33d',tension:.25,yAxisID:'y1'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'}},scales:{x:{grid:{display:false}},y:{beginAtZero:true,position:'left',ticks:{callback:v=>money(v)}},y1:{beginAtZero:true,position:'right',grid:{drawOnChartArea:false},ticks:{precision:0,stepSize:1}}}}}))}
      }
    }
    function servicesView(){
      const categories=availableCategories();
      if(categoryFilter&&!categories.includes(categoryFilter))categoryFilter='';
      const q=search.toLowerCase(),items=db.services.filter(s=>{
        const matches=[s.code,s.customerName,s.phone,s.brand,s.category,s.technician,s.status,s.model].some(v=>String(v||'').toLowerCase().includes(q));
        return matches&&(serviceFilter==='Semua Status'||s.status===serviceFilter)&&(!categoryFilter||s.category===categoryFilter);
      }).sort((a,b)=>String(b.createdAt).localeCompare(a.createdAt));
      const pages=Math.max(1,Math.ceil(items.length/PAGE_SIZE));pageNumber=Math.min(pageNumber,pages);
      const shown=items.slice((pageNumber-1)*PAGE_SIZE,pageNumber*PAGE_SIZE);
      return `<div class="space-y-5">
        <div class="heading-row flex items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold">Daftar servis</h2><p class="text-xs muted mt-1">${items.length} tiket ditemukan · klik tiket untuk diagnosa dan penagihan</p></div><button class="btn btn-primary" data-action="new-service"><i data-lucide="plus" class="w-4 h-4"></i>Penerimaan baru</button></div>
        <div class="card p-3 flex flex-wrap gap-2 items-center">
          <div class="relative flex-1 min-w-[180px]"><i data-lucide="search" class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 muted"></i><input id="serviceSearch" class="field !pl-9" value="${escapeHTML(search)}" placeholder="Nomor servis, pelanggan, merek..."></div>
          <select id="serviceFilter" class="field !w-auto min-w-[165px]">${['Semua Status',...STATUSES].map(s=>`<option ${s===serviceFilter?'selected':''}>${escapeHTML(s)}</option>`).join('')}</select>
          <select id="categoryFilter" class="field !w-auto min-w-[145px]"><option value="">Semua kategori</option>${categories.map(c=>`<option value="${escapeHTML(c)}" ${categoryFilter===c?'selected':''}>${escapeHTML(c)}</option>`).join('')}</select>
        </div>
        <div class="card overflow-hidden">
          ${shown.length?`<div class="table-wrap"><table><thead><tr><th>Nomor servis</th><th>Pelanggan</th><th>Unit</th><th>Teknisi</th><th>Status</th><th>Estimasi / tagihan</th><th></th></tr></thead><tbody>${shown.map(s=>`<tr>
            <td><button class="font-bold text-brand-700 hover:underline" data-action="service-detail" data-id="${s.id}">${escapeHTML(s.code)}</button><div class="text-[10px] muted mt-1">${dateText(s.createdAt)}</div></td>
            <td><div class="font-semibold">${escapeHTML(s.customerName)}</div><div class="text-[10px] muted">${escapeHTML(s.phone)}</div></td>
            <td><div class="font-semibold">${escapeHTML(s.brand)} ${escapeHTML(s.category)}</div><div class="text-[10px] muted">${escapeHTML(s.model||'—')}</div></td>
            <td>${escapeHTML(s.technician||'—')}</td><td><select class="field !w-auto !py-1.5 !px-2 !text-[10px]" data-status-id="${s.id}">${STATUSES.map(x=>`<option ${x===s.status?'selected':''}>${escapeHTML(x)}</option>`).join('')}</select></td>
            <td class="font-semibold">${money(serviceTotal(s))}<div class="text-[10px] muted mt-1">Sisa ${money(unpaid(s))}</div></td>
            <td><div class="table-actions"><button class="icon-btn" title="Detail" data-action="service-detail" data-id="${s.id}"><i data-lucide="square-pen" class="w-4 h-4"></i></button><button class="icon-btn" title="WhatsApp" data-action="whatsapp" data-id="${s.id}"><i data-lucide="message-circle" class="w-4 h-4"></i></button><button class="icon-btn" title="Hapus" data-action="delete-service" data-id="${s.id}"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div></td>
          </tr>`).join('')}</tbody></table></div>`:emptyState('clipboard-x','Servis tidak ditemukan','Ubah filter atau tambahkan tiket servis baru.')}
          <div class="flex items-center justify-between border-t border-soft px-4 py-3 text-[11px] muted"><span>Halaman ${pageNumber} dari ${pages}</span><div class="flex gap-2"><button class="btn btn-secondary !py-1.5 !px-3" data-action="page-prev" ${pageNumber<=1?'disabled':''}>Sebelumnya</button><button class="btn btn-secondary !py-1.5 !px-3" data-action="page-next" ${pageNumber>=pages?'disabled':''}>Berikutnya</button></div></div>
        </div>
      </div>`;
    }
    function customersView(){
      const q=moduleSearch.toLowerCase(),customers=db.customers.filter(c=>[c.name,c.phone,c.address].some(v=>String(v||'').toLowerCase().includes(q)));
      return `<div class="space-y-5">
        <div class="heading-row flex items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold">Data pelanggan</h2><p class="text-xs muted mt-1">Simpan kontak dan lihat riwayat servis pelanggan.</p></div><button class="btn btn-primary" data-action="customer-form"><i data-lucide="user-plus" class="w-4 h-4"></i>Tambah pelanggan</button></div>
        <div class="grid grid-cols-2 md:grid-cols-3 gap-3"><div class="card p-4"><div class="text-[10px] muted">Total pelanggan</div><div class="font-extrabold text-xl mt-1">${db.customers.length}</div></div><div class="card p-4"><div class="text-[10px] muted">Pelanggan favorit</div><div class="font-extrabold text-xl mt-1">${db.customers.filter(c=>c.favorite).length}</div></div><div class="card p-4 col-span-2 md:col-span-1"><div class="text-[10px] muted">Total tiket servis</div><div class="font-extrabold text-xl mt-1">${db.services.length}</div></div></div>
        <div class="card p-3 flex gap-2 items-center"><i data-lucide="search" class="w-4 h-4 muted ml-2"></i><input id="moduleSearch" class="flex-1 bg-transparent outline-none text-xs py-2" value="${escapeHTML(moduleSearch)}" placeholder="Cari nama, nomor WhatsApp, alamat"></div>
        <div class="card overflow-hidden">${customers.length?`<div class="table-wrap"><table><thead><tr><th>Pelanggan</th><th>Nomor HP / WhatsApp</th><th>Alamat</th><th>Jumlah servis</th><th>Total transaksi</th><th></th></tr></thead><tbody>${customers.map(c=>{const tickets=db.services.filter(s=>s.customerId===c.id||s.phone===c.phone);return `<tr>
          <td><div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full bg-blue-50 text-brand-600 grid place-items-center font-bold">${escapeHTML((c.name||'?')[0].toUpperCase())}</div><div><button class="font-bold hover:text-brand-600" data-action="customer-history" data-id="${c.id}">${escapeHTML(c.name)}</button>${c.favorite?'<span class="text-amber-500 ml-1">★</span>':''}<div class="text-[10px] muted">${escapeHTML(c.note||'')}</div></div></div></td>
          <td>${escapeHTML(c.phone)}</td><td>${escapeHTML(c.address||'—')}</td><td>${tickets.length}</td><td class="font-semibold">${money(sum(tickets,s=>Number(s.total)||0))}</td>
          <td><div class="table-actions"><button class="icon-btn" data-action="customer-form" data-id="${c.id}"><i data-lucide="square-pen" class="w-4 h-4"></i></button><button class="icon-btn" data-action="delete-customer" data-id="${c.id}"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div></td>
        </tr>`}).join('')}</tbody></table></div>`:emptyState('users-round','Belum ada pelanggan','Tambahkan pelanggan atau buat penerimaan servis.')}</div>
      </div>`;
    }
    function techniciansView(){
      const q=moduleSearch.toLowerCase(),techs=db.technicians.filter(t=>[t.name,t.phone,t.specialty].some(v=>String(v||'').toLowerCase().includes(q)));
      return `<div class="space-y-5">
        <div class="heading-row flex items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold">Tim teknisi</h2><p class="text-xs muted mt-1">Kelola keahlian, status, dan beban pekerjaan tim.</p></div><button class="btn btn-primary" data-action="tech-form"><i data-lucide="user-plus" class="w-4 h-4"></i>Tambah teknisi</button></div>
        <div class="card p-3 flex gap-2 items-center"><i data-lucide="search" class="w-4 h-4 muted ml-2"></i><input id="moduleSearch" class="flex-1 bg-transparent outline-none text-xs py-2" value="${escapeHTML(moduleSearch)}" placeholder="Cari teknisi atau keahlian"></div>
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">${techs.map(t=>{const tickets=db.services.filter(s=>s.technician===t.name),active=tickets.filter(s=>!['Selesai','Sudah Diambil','Dibatalkan'].includes(s.status)).length;return `<div class="card p-5"><div class="flex items-start gap-3"><div class="w-11 h-11 rounded-2xl bg-blue-50 text-brand-600 grid place-items-center"><i data-lucide="hard-hat" class="w-5 h-5"></i></div><div class="flex-1 min-w-0"><div class="font-bold truncate">${escapeHTML(t.name)}</div><div class="text-[10px] muted mt-1">${escapeHTML(t.phone||'No. HP belum diisi')}</div></div><span class="status ${t.active?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500'}">${t.active?'Aktif':'Nonaktif'}</span></div><div class="mt-4 text-xs muted">${escapeHTML(t.specialty||'Belum ada spesialisasi')}</div><div class="grid grid-cols-3 gap-2 border-t border-soft mt-4 pt-4 text-center"><div><div class="font-extrabold">${tickets.length}</div><div class="text-[9px] muted">Total servis</div></div><div><div class="font-extrabold">${active}</div><div class="text-[9px] muted">Unit aktif</div></div><div><div class="font-extrabold text-[11px]">${money(sum(tickets,s=>sum(s.jobs||[],j=>j.price)))}</div><div class="text-[9px] muted">Pendapatan jasa</div></div></div><div class="flex justify-end gap-1 mt-2"><button class="btn btn-secondary !py-1.5 !text-[10px]" data-action="tech-toggle" data-id="${t.id}">${t.active?'Nonaktifkan':'Aktifkan'}</button><button class="icon-btn" data-action="tech-form" data-id="${t.id}"><i data-lucide="square-pen" class="w-4 h-4"></i></button><button class="icon-btn" data-action="delete-tech" data-id="${t.id}"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div></div>`}).join('')||emptyState('hard-hat','Teknisi belum ditambahkan','Tambahkan teknisi untuk mulai menugaskan pekerjaan.')}</div>
      </div>`;
    }
    function partsView(){
      const q=moduleSearch.toLowerCase(),parts=db.spareparts.filter(p=>[p.name,p.category].some(v=>String(v||'').toLowerCase().includes(q)));
      return `<div class="space-y-5">
        <div class="heading-row flex items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold">Stok sparepart</h2><p class="text-xs muted mt-1">${db.spareparts.length} item · ${lowStockCount()} stok mencapai batas minimum.</p></div><button class="btn btn-primary" data-action="part-form"><i data-lucide="plus" class="w-4 h-4"></i>Tambah barang</button></div>
        ${lowStockCount()?`<div class="rounded-xl border border-orange-200 bg-orange-50 text-orange-800 px-4 py-3 text-xs flex items-center gap-2"><i data-lucide="triangle-alert" class="w-4 h-4"></i>${lowStockCount()} barang perlu ditambah stoknya.</div>`:''}
        <div class="card p-3 flex gap-2 items-center"><i data-lucide="search" class="w-4 h-4 muted ml-2"></i><input id="moduleSearch" class="flex-1 bg-transparent outline-none text-xs py-2" value="${escapeHTML(moduleSearch)}" placeholder="Cari nama atau kategori sparepart"></div>
        <div class="card overflow-hidden">${parts.length?`<div class="table-wrap"><table><thead><tr><th>Nama barang</th><th>Kategori</th><th>Harga beli</th><th>Harga jual</th><th>Stok</th><th>Stok minimum</th><th></th></tr></thead><tbody>${parts.map(p=>`<tr><td class="font-bold">${escapeHTML(p.name)}</td><td>${escapeHTML(p.category||'—')}</td><td>${money(p.buyPrice)}</td><td>${money(p.sellPrice)}</td><td><span class="font-bold ${Number(p.stock)<=Number(p.minStock)?'text-orange-600':''}">${p.stock}</span> unit ${Number(p.stock)<=Number(p.minStock)?'<span class="status bg-orange-50 text-orange-700 ml-1">Menipis</span>':''}</td><td>${p.minStock}</td><td><div class="table-actions"><button class="icon-btn" data-action="part-form" data-id="${p.id}"><i data-lucide="square-pen" class="w-4 h-4"></i></button><button class="icon-btn" data-action="delete-part" data-id="${p.id}"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div></td></tr>`).join('')}</tbody></table></div>`:emptyState('boxes','Stok belum tersedia','Tambahkan barang sparepart untuk mengelola persediaan.')}</div>
      </div>`;
    }
    function reportEntries(){
      if(Number(reportPeriod)===365){
        const now=new Date();
        return Array.from({length:12},(_,i)=>new Date(now.getFullYear(),i,1)).map(d=>{
          const month=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
          return {label:new Intl.DateTimeFormat('id-ID',{month:'short'}).format(d),amount:sum(db.transactions.filter(t=>String(t.date).startsWith(month)),t=>t.amount),count:db.services.filter(s=>String(s.createdAt).startsWith(month)).length};
        });
      }
      const days=Number(reportPeriod)||30,span=Math.min(days,31),dates=Array.from({length:span},(_,i)=>{const d=new Date();d.setDate(d.getDate()-span+1+i);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`});
      return dates.map(d=>({label:d.slice(5),amount:sum(db.transactions.filter(t=>t.date===d),t=>t.amount),count:db.services.filter(s=>s.createdAt===d).length}));
    }
    function reportsView(){
      const days=Number(reportPeriod)||30,from=new Date();from.setDate(from.getDate()-days+1);const start=`${from.getFullYear()}-${String(from.getMonth()+1).padStart(2,'0')}-${String(from.getDate()).padStart(2,'0')}`;
      const services=db.services.filter(s=>s.createdAt>=start),transactions=db.transactions.filter(t=>t.date>=start);
      const byStatus=STATUSES.map(status=>({status,count:services.filter(s=>s.status===status).length})).filter(x=>x.count);
      const byTech=db.technicians.map(t=>({name:t.name,count:services.filter(s=>s.technician===t.name).length,amount:sum(services.filter(s=>s.technician===t.name),s=>sum(s.jobs||[],j=>j.price))}));
      const byCat=Object.entries(services.reduce((a,s)=>(a[s.category]=(a[s.category]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]);
      return `<div class="space-y-5">
        <div class="heading-row flex items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold">Laporan operasional</h2><p class="text-xs muted mt-1">Ringkasan servis, pendapatan, teknisi, kategori, dan pemakaian sparepart.</p></div><div class="flex gap-2"><button class="btn btn-secondary" data-action="export-excel"><i data-lucide="sheet" class="w-4 h-4"></i>Export Excel</button><button class="btn btn-primary" data-action="print-report"><i data-lucide="printer" class="w-4 h-4"></i>Export PDF</button></div></div>
        <div class="card p-4 flex flex-wrap items-center gap-3"><label class="text-xs font-bold">Periode laporan</label><select id="reportPeriod" class="field !w-auto"><option value="1" ${reportPeriod==='1'?'selected':''}>Hari ini</option><option value="7" ${reportPeriod==='7'?'selected':''}>7 hari terakhir</option><option value="30" ${reportPeriod==='30'?'selected':''}>30 hari terakhir</option><option value="365" ${reportPeriod==='365'?'selected':''}>Tahun ini</option></select><span class="text-[10px] muted">Dari ${dateText(start)} sampai hari ini</span></div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3"><div class="card p-4"><div class="text-[10px] muted">Jumlah servis</div><b class="text-xl">${services.length}</b></div><div class="card p-4"><div class="text-[10px] muted">Pendapatan</div><b class="text-lg">${money(sum(transactions,t=>t.amount))}</b></div><div class="card p-4"><div class="text-[10px] muted">Unit selesai</div><b class="text-xl">${services.filter(s=>['Selesai','Sudah Diambil'].includes(s.status)).length}</b></div><div class="card p-4"><div class="text-[10px] muted">Sparepart terpakai</div><b class="text-xl">${sum(services,s=>sum(s.partsUsed||[],p=>p.qty))}</b></div></div>
        <div class="card p-4"><div class="font-bold text-sm">Tren harian</div><div class="h-[240px] mt-3"><canvas id="reportChart"></canvas></div></div>
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div class="card overflow-hidden"><div class="px-4 py-3 font-bold text-sm border-b border-soft">Per teknisi</div><div class="table-wrap"><table><thead><tr><th>Teknisi</th><th>Unit ditangani</th><th>Pendapatan jasa</th></tr></thead><tbody>${byTech.map(t=>`<tr><td>${escapeHTML(t.name)}</td><td>${t.count}</td><td>${money(t.amount)}</td></tr>`).join('')||'<tr><td colspan="3">Belum ada data.</td></tr>'}</tbody></table></div></div>
          <div class="card overflow-hidden"><div class="px-4 py-3 font-bold text-sm border-b border-soft">Kategori alat</div><div class="table-wrap"><table><thead><tr><th>Kategori</th><th>Jumlah servis</th></tr></thead><tbody>${byCat.map(([cat,count])=>`<tr><td>${escapeHTML(cat)}</td><td>${count}</td></tr>`).join('')||'<tr><td colspan="2">Belum ada data.</td></tr>'}</tbody></table></div></div>
        </div>
        <div class="card overflow-hidden"><div class="px-4 py-3 font-bold text-sm border-b border-soft">Sparepart digunakan</div><div class="table-wrap"><table><thead><tr><th>Nama barang</th><th>Qty terpakai</th><th>Nilai penjualan</th></tr></thead><tbody>${partsReportRows(services)}</tbody></table></div></div>
      </div>`;
    }
    function partsReportRows(services){
      const used={};services.forEach(s=>(s.partsUsed||[]).forEach(p=>{const name=p.name||'Barang';used[name]??={qty:0,amount:0};used[name].qty+=Number(p.qty)||0;used[name].amount+=(Number(p.qty)||0)*(Number(p.price)||0)}));
      return Object.entries(used).map(([name,v])=>`<tr><td>${escapeHTML(name)}</td><td>${v.qty}</td><td>${money(v.amount)}</td></tr>`).join('')||'<tr><td colspan="3" class="muted">Belum ada sparepart digunakan.</td></tr>';
    }
    function settingsView(){
      const scale=uiScaleValue();
      return `<div class="space-y-5 max-w-4xl">
        <div><h2 class="text-xl font-extrabold">Pengaturan</h2><p class="text-xs muted mt-1">Informasi bengkel dan pengelolaan backup LocalStorage.</p></div>
        <form id="settingsForm" class="card p-5 space-y-4"><div><div class="font-bold text-sm">Identitas bengkel</div><div class="text-[10px] muted mt-1">Dicantumkan pada nota servis dan komunikasi pelanggan.</div></div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3"><label class="text-[11px] font-semibold">Nama bengkel<input class="field mt-1.5" name="workshopName" required value="${escapeHTML(db.settings.workshopName||'')}"></label><label class="text-[11px] font-semibold">Nama admin<input class="field mt-1.5" name="owner" value="${escapeHTML(db.settings.owner||'')}"></label><label class="text-[11px] font-semibold">Nomor WhatsApp bengkel<input class="field mt-1.5" name="workshopPhone" value="${escapeHTML(db.settings.workshopPhone||'')}"></label><label class="text-[11px] font-semibold">Ukuran kertas nota<select class="field mt-1.5" name="defaultPaper"><option ${db.settings.defaultPaper==='58mm'?'selected':''}>58mm</option><option ${db.settings.defaultPaper==='80mm'?'selected':''}>80mm</option><option ${db.settings.defaultPaper==='A5'?'selected':''}>A5</option><option ${db.settings.defaultPaper==='A4'?'selected':''}>A4</option></select></label><label class="text-[11px] font-semibold md:col-span-2">Alamat bengkel<textarea class="field mt-1.5" rows="2" name="workshopAddress">${escapeHTML(db.settings.workshopAddress||'')}</textarea></label></div>
          <button class="btn btn-primary" type="submit"><i data-lucide="save" class="w-4 h-4"></i>Simpan pengaturan</button>
        </form>
        <div class="card p-5"><div class="font-bold text-sm">Ukuran tampilan</div><p class="text-[10px] muted mt-1">Sesuaikan skala seluruh aplikasi. Default seimbang adalah 100%.</p><div class="flex flex-wrap items-center gap-2 mt-4"><button class="btn btn-secondary" data-action="ui-scale" data-delta="-0.05" aria-label="Perkecil tampilan" ${scale<=.85?'disabled':''}>A−</button><output class="min-w-16 text-center text-sm font-bold" aria-live="polite">${Math.round(scale*100)}%</output><button class="btn btn-secondary" data-action="ui-scale" data-delta="0.05" aria-label="Perbesar tampilan" ${scale>=1.15?'disabled':''}>A+</button><button class="btn btn-soft" data-action="ui-scale-reset">Seimbang · 100%</button></div></div>
        <div class="card p-5"><div class="font-bold text-sm">Tampilan aplikasi</div><p class="text-[10px] muted mt-1">Preferensi tema tersimpan di browser ini.</p><button class="btn btn-secondary mt-3" data-action="theme"><i data-lucide="${db.settings.theme==='dark'?'sun':'moon'}" class="w-4 h-4"></i>Aktifkan ${db.settings.theme==='dark'?'tema terang':'tema gelap'}</button></div>
        <div class="card p-5"><div class="font-bold text-sm">Backup dan pemulihan data</div><p class="text-[10px] muted mt-1">Ekspor semua data lokal ke JSON. Simpan file backup di lokasi aman.</p><div class="flex flex-wrap gap-2 mt-4"><button class="btn btn-primary" data-action="backup"><i data-lucide="download" class="w-4 h-4"></i>Backup JSON</button><button class="btn btn-secondary" data-action="restore"><i data-lucide="upload" class="w-4 h-4"></i>Restore JSON</button><button class="btn btn-danger" data-action="reset"><i data-lucide="trash-2" class="w-4 h-4"></i>Reset semua data</button></div><div class="mt-4 text-[10px] muted">Data tersimpan di browser ini. Menghapus data browser dapat menghilangkan seluruh data yang belum di-backup.</div></div>
        <div class="card p-4 flex items-center gap-3"><i data-lucide="database" class="w-5 h-5 text-brand-600"></i><div class="flex-1"><div class="text-xs font-bold">Penyimpanan lokal</div><div class="text-[10px] muted">${db.services.length} servis · ${db.customers.length} pelanggan · ${db.spareparts.length} barang · semua data tersimpan di perangkat ini</div></div><span class="status bg-emerald-50 text-emerald-700">Offline</span></div>
      </div>`;
    }
    function openModal(title,content,{wide=false}={}){
      $('#modalRoot').innerHTML=`<div class="modal-backdrop" data-action="backdrop-close"><div class="modal-box scrollbar ${wide?'wide':''}" role="dialog" aria-modal="true"><div class="sticky top-0 surface z-10 flex items-center justify-between border-b border-soft px-5 py-4"><div class="font-extrabold">${escapeHTML(title)}</div><button class="icon-btn" data-action="close-modal"><i data-lucide="x" class="w-5 h-5"></i></button></div><div class="p-5">${content}</div></div></div>`;
      icons();
    }
    function closeModal(){$('#modalRoot').innerHTML='';photoDraft={}}
    function labelField(label,name,value='',type='text',required=false,placeholder=''){
      return `<label class="text-[11px] font-semibold">${label}<input class="field mt-1.5" name="${name}" type="${type}" value="${escapeHTML(value)}" placeholder="${escapeHTML(placeholder)}" ${type==='number'?'min="0"':''} ${required?'required':''}></label>`;
    }
    function checkboxes(name,items,selected=[]){
      return `<div class="flex flex-wrap gap-2">${items.map(x=>`<label class="inline-flex items-center gap-1.5 rounded-lg border border-soft px-2.5 py-2 text-[10px] cursor-pointer"><input type="checkbox" name="${name}" value="${escapeHTML(x)}" ${selected.includes(x)?'checked':''}>${escapeHTML(x)}</label>`).join('')}</div>`;
    }
    function openServiceForm(id=''){
      const s=db.services.find(x=>x.id===id)||null;
      photoDraft={...(s?.photos||{})};
      const customerOptions=db.customers.map(c=>`<option value="${escapeHTML(c.name)}">${escapeHTML(c.phone)}</option>`).join('');
      const selectOptions=(items,value)=>items.map(x=>`<option ${x===value?'selected':''}>${escapeHTML(x)}</option>`).join('');
      const photos=['Depan','Belakang','Kerusakan','Nomor Seri'];
      openModal(s?'Edit penerimaan servis':'Penerimaan servis baru',`<form id="serviceForm" data-id="${s?.id||''}" class="space-y-5">
        <div class="rounded-xl bg-blue-50 dark:bg-blue-950/40 p-3 flex items-center gap-3"><i data-lucide="scan-line" class="w-5 h-5 text-brand-600"></i><div><div class="text-[10px] muted">Nomor servis otomatis</div><div class="font-extrabold text-brand-700">${s?escapeHTML(s.code):escapeHTML(serviceNumber())}</div></div><div class="ml-auto status bg-white text-blue-700">${s?'Edit tiket':'Baru'}</div></div>
        <section><div class="font-bold text-sm mb-3">Data pelanggan</div><div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label class="text-[11px] font-semibold">Nama pelanggan<input class="field mt-1.5" name="customerName" list="customerChoices" value="${escapeHTML(s?.customerName||'')}" required placeholder="Nama lengkap"><datalist id="customerChoices">${customerOptions}</datalist></label>
          ${labelField('Nomor WhatsApp','phone',s?.phone||'','tel',true,'08xxxxxxxxxx')}
          <label class="text-[11px] font-semibold md:col-span-2">Alamat (opsional)<input class="field mt-1.5" name="address" value="${escapeHTML(s?.address||'')}"></label>
          <label class="text-[11px] font-semibold md:col-span-2">Catatan pelanggan<input class="field mt-1.5" name="customerNote" value="${escapeHTML(s?.customerNote||'')}"></label>
        </div></section>
        <section><div class="font-bold text-sm mb-3">Data unit</div><div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label class="text-[11px] font-semibold">Kategori alat<input class="field mt-1.5" name="category" list="categoryChoices" value="${escapeHTML(s?.category||CATEGORIES[0])}" required placeholder="Pilih atau ketik kategori"><datalist id="categoryChoices">${availableCategories().map(c=>`<option value="${escapeHTML(c)}">`).join('')}</datalist></label>
          ${labelField('Merek','brand',s?.brand||'','text',true,'Contoh: Miyako')}
          ${labelField('Tipe / model','model',s?.model||'')}
          ${labelField('Nomor seri','serial',s?.serial||'')}
          <label class="text-[11px] font-semibold">Jenis layanan<select class="field mt-1.5" name="serviceType">${selectOptions(['Drop-Off Bengkel','Home Service'],s?.serviceType||'Drop-Off Bengkel')}</select></label>
          <label class="text-[11px] font-semibold">Estimasi selesai<input class="field mt-1.5" type="date" name="finishDate" value="${escapeHTML(s?.finishDate||'')}"></label>
        </div></section>
        <section><div class="font-bold text-sm mb-2">Keluhan awal</div><div class="flex flex-wrap gap-1.5 mb-3">${QUICK.map(q=>`<button type="button" class="btn btn-secondary !py-1.5 !px-2.5 !text-[10px]" data-action="quick-complaint" data-value="${escapeHTML(q)}">${escapeHTML(q)}</button>`).join('')}</div><textarea class="field" rows="3" name="complaint" required placeholder="Jelaskan keluhan pelanggan...">${escapeHTML(s?.complaint||'')}</textarea></section>
        <section><div class="font-bold text-sm mb-3">Kelengkapan & kondisi fisik</div><div class="text-[10px] muted mb-2">Barang yang disertakan</div>${checkboxes('checklist',['Kabel Power','Remote','Tutup/Casing','Kardus','Aksesoris Tambahan'],s?.checklist||[])}<div class="text-[10px] muted mt-4 mb-2">Kondisi unit</div>${checkboxes('condition',['Pernah Dibongkar','Retak','Pecah','Bekas Terbakar'],s?.condition||[])}<textarea class="field mt-3" rows="2" name="physicalNote" placeholder="Catatan kondisi fisik">${escapeHTML(s?.physicalNote||'')}</textarea></section>
        <section><div class="font-bold text-sm mb-3">Foto unit (opsional)</div><div class="grid grid-cols-2 md:grid-cols-4 gap-3">${photos.map((p,i)=>{const key=['front','back','damage','serial'][i],src=photoDraft[key];return `<label class="cursor-pointer rounded-xl border border-dashed border-soft p-2 text-center"><div class="text-[10px] font-semibold mb-2">Foto ${p}</div><img class="photo-thumb mx-auto ${src?'':'hidden'}" data-photo-preview="${key}" src="${src||''}" alt="Foto ${p}"><span class="text-[10px] muted ${src?'hidden':''}" data-photo-empty="${key}">Pilih atau ambil foto</span><input class="hidden" type="file" accept="image/*" capture="environment" data-photo="${key}"></label>`}).join('')}</div><div class="text-[9px] muted mt-2">Foto dikompresi dan disimpan sebagai Base64 pada perangkat ini.</div></section>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${labelField('Estimasi biaya (Rp)','estimate',s?.estimate||'','number',false,'0')}<label class="text-[11px] font-semibold">Status awal<select class="field mt-1.5" name="status">${selectOptions(STATUSES,s?.status||STATUSES[0])}</select></label></div>
        <div class="flex justify-end gap-2 border-t border-soft pt-4"><button class="btn btn-secondary" type="button" data-action="close-modal">Batal</button><button class="btn btn-primary" type="submit"><i data-lucide="save" class="w-4 h-4"></i>${s?'Simpan perubahan':'Simpan penerimaan'}</button></div>
      </form>`,{wide:true});
    }
    function openServiceDetail(id){
      const s=db.services.find(x=>x.id===id);if(!s)return;
      const technicians=db.technicians.filter(t=>t.active||t.name===s.technician);
      const jobs=s.jobs||[],used=s.partsUsed||[];
      const selectTech=[`<option value="">Belum ditugaskan</option>`,...technicians.map(t=>`<option ${t.name===s.technician?'selected':''}>${escapeHTML(t.name)}</option>`)].join('');
      openModal(`Detail pekerjaan · ${s.code}`,`<div class="space-y-5">
        <div class="flex flex-wrap gap-2 items-center">${statusBadge(s.status)}<span class="text-[10px] muted">${dateText(s.createdAt)} · ${escapeHTML(s.serviceType||'Drop-Off Bengkel')}</span><div class="ml-auto flex gap-2"><button class="btn btn-secondary !py-2 !text-[10px]" data-action="service-edit" data-id="${s.id}"><i data-lucide="square-pen" class="w-3.5 h-3.5"></i>Edit penerimaan</button><button class="btn btn-secondary !py-2 !text-[10px]" data-action="print-doc" data-id="${s.id}" data-type="receipt"><i data-lucide="printer" class="w-3.5 h-3.5"></i>Nota</button><button class="btn btn-soft !py-2 !text-[10px]" data-action="whatsapp" data-id="${s.id}"><i data-lucide="message-circle" class="w-3.5 h-3.5"></i>WhatsApp</button></div></div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4"><div class="font-bold text-xs mb-3">Data penerimaan</div><div class="text-xs font-semibold">${escapeHTML(s.customerName)} · ${escapeHTML(s.phone)}</div><div class="text-[10px] muted mt-1">${escapeHTML(s.address||'Alamat tidak tercatat')}</div><div class="text-xs font-bold mt-3">${escapeHTML(s.brand)} ${escapeHTML(s.category)} ${escapeHTML(s.model)}</div><div class="text-[10px] muted mt-1">No. seri: ${escapeHTML(s.serial||'—')}</div><div class="text-[10px] mt-2">Keluhan: ${escapeHTML(s.complaint)}</div></div>
          <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4"><div class="font-bold text-xs mb-3">Ringkasan pembayaran</div><div class="flex justify-between text-[11px] py-1"><span class="muted">Total jasa</span><b>${money(sum(jobs,j=>j.price))}</b></div><div class="flex justify-between text-[11px] py-1"><span class="muted">Total sparepart</span><b>${money(sum(used,p=>p.qty*p.price))}</b></div><div class="flex justify-between text-xs py-2 border-t border-soft mt-1"><b>Total akhir</b><b>${money(serviceTotal(s))}</b></div><div class="flex justify-between text-[11px] py-1"><span class="muted">Sudah dibayar</span><b>${money(s.paidTotal||s.deposit||0)}</b></div><div class="flex justify-between text-xs py-1 text-orange-600"><b>Sisa pembayaran</b><b>${money(unpaid(s))}</b></div></div>
        </div>
        ${Object.values(s.photos||{}).some(Boolean)?`<div><div class="font-bold text-xs mb-2">Foto penerimaan</div><div class="flex gap-2 flex-wrap">${Object.entries(s.photos).filter(([,v])=>v).map(([k,v])=>`<img class="photo-thumb" src="${v}" alt="${escapeHTML(k)}" title="${escapeHTML(k)}">`).join('')}</div></div>`:''}
        <form id="detailForm" data-id="${s.id}" class="space-y-4">
          <div class="font-bold text-sm border-t border-soft pt-4">Pengecekan & pengerjaan teknisi</div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3"><label class="text-[11px] font-semibold">Status pekerjaan<select class="field mt-1.5" name="status">${STATUSES.map(x=>`<option ${x===s.status?'selected':''}>${escapeHTML(x)}</option>`).join('')}</select></label><label class="text-[11px] font-semibold">Teknisi<select class="field mt-1.5" name="technician">${selectTech}</select></label></div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3"><label class="text-[11px] font-semibold">Hasil pemeriksaan<textarea class="field mt-1.5" name="diagnosis" rows="2">${escapeHTML(s.diagnosis||'')}</textarea></label><label class="text-[11px] font-semibold">Kerusakan aktual<textarea class="field mt-1.5" name="actualDamage" rows="2">${escapeHTML(s.actualDamage||'')}</textarea></label></div>
          <div><div class="flex justify-between items-center mb-2"><div class="font-bold text-xs">Biaya jasa</div><button type="button" class="btn btn-soft !py-1.5 !px-2.5 !text-[10px]" data-action="add-line" data-target="jobRows" data-kind="job"><i data-lucide="plus" class="w-3 h-3"></i>Tambah jasa</button></div><div id="jobRows" class="space-y-2">${jobs.map(j=>lineRow('job',j.name,j.price)).join('')||lineRow('job','','')}</div></div>
          <div><div class="flex justify-between items-center mb-2"><div class="font-bold text-xs">Sparepart terpakai</div><button type="button" class="btn btn-soft !py-1.5 !px-2.5 !text-[10px]" data-action="add-line" data-target="partRows" data-kind="part"><i data-lucide="plus" class="w-3 h-3"></i>Tambah sparepart</button></div><div id="partRows" class="space-y-2">${used.map(p=>lineRow('part',p.name,p.price,p.qty,p.partId)).join('')||lineRow('part','','',1,'')}</div></div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3"><label class="text-[11px] font-semibold">Pembayaran diterima sekarang (Rp)<input class="field mt-1.5" type="number" min="0" name="paymentNow" value="0"></label><label class="text-[11px] font-semibold">Garansi<select class="field mt-1.5" name="warrantyDays">${[0,7,14,30,60,90].map(d=>`<option value="${d}" ${Number(s.warrantyDays)===d?'selected':''}>${d===0?'Tanpa garansi':`${d} hari`}</option>`).join('')}</select></label><div class="rounded-xl bg-blue-50 dark:bg-blue-950/40 p-3"><div class="text-[10px] muted">Total akhir</div><div id="detailTotal" class="font-extrabold text-brand-700">${money(serviceTotal(s))}</div><div class="text-[10px] muted mt-1">Sisa setelah DP ${money(unpaid(s))}</div></div></div>
          <div class="flex justify-between gap-2 border-t border-soft pt-4"><button class="btn btn-danger" type="button" data-action="delete-service" data-id="${s.id}"><i data-lucide="trash-2" class="w-4 h-4"></i>Hapus tiket</button><div class="flex gap-2"><button class="btn btn-secondary" type="button" data-action="close-modal">Tutup</button><button class="btn btn-primary" type="submit"><i data-lucide="save" class="w-4 h-4"></i>Simpan pekerjaan</button></div></div>
        </form>
      </div>`,{wide:true});
      updateDetailTotal();
    }
    function lineRow(kind,name='',price='',qty=1,partId=''){
      if(kind==='job')return `<div class="grid grid-cols-[1fr_125px_34px] gap-2 line-row"><input class="field !py-2" name="jobName[]" value="${escapeHTML(name)}" placeholder="Nama jasa"><input class="field !py-2" name="jobPrice[]" type="number" min="0" value="${escapeHTML(price)}" placeholder="Harga"><button type="button" class="icon-btn" data-action="remove-line"><i data-lucide="x" class="w-4 h-4"></i></button></div>`;
      const options=[`<option value="">Pilih stok (opsional)</option>`,...db.spareparts.map(p=>`<option value="${p.id}" ${p.id===partId?'selected':''}>${escapeHTML(p.name)} · stok ${p.stock}</option>`)].join('');
      return `<div class="grid grid-cols-1 sm:grid-cols-[1.2fr_1fr_68px_110px_34px] gap-2 line-row"><select class="field !py-2" name="partId[]" data-part-select>${options}</select><input class="field !py-2" name="partName[]" value="${escapeHTML(name)}" placeholder="Nama sparepart"><input class="field !py-2" name="partQty[]" type="number" min="1" value="${escapeHTML(qty)}" placeholder="Qty"><input class="field !py-2" name="partPrice[]" type="number" min="0" value="${escapeHTML(price)}" placeholder="Harga/unit"><button type="button" class="icon-btn" data-action="remove-line"><i data-lucide="x" class="w-4 h-4"></i></button></div>`;
    }
    function updateDetailTotal(){
      const form=$('#detailForm');if(!form)return;const jobs=$$('[name="jobPrice[]"]',form),parts=$$('[name="partPrice[]"]',form),qty=$$('[name="partQty[]"]',form);
      const total=jobs.reduce((n,x)=>n+(Number(x.value)||0),0)+parts.reduce((n,x,i)=>n+(Number(x.value)||0)*(Number(qty[i]?.value)||0),0);
      const output=$('#detailTotal');if(output)output.textContent=money(total);
    }
    function openCustomerForm(id=''){
      const c=db.customers.find(x=>x.id===id)||{};
      openModal(id?'Edit pelanggan':'Tambah pelanggan',`<form id="customerForm" data-id="${id}" class="space-y-3">
        ${labelField('Nama pelanggan','name',c.name||'','text',true)}${labelField('Nomor HP / WhatsApp','phone',c.phone||'','tel',true)}${labelField('Alamat','address',c.address||'')}
        <label class="text-[11px] font-semibold">Catatan pelanggan<textarea class="field mt-1.5" name="note" rows="2">${escapeHTML(c.note||'')}</textarea></label><label class="flex items-center gap-2 text-xs"><input type="checkbox" name="favorite" ${c.favorite?'checked':''}> Tandai sebagai pelanggan favorit</label>
        <div class="flex justify-end gap-2 pt-3"><button class="btn btn-secondary" type="button" data-action="close-modal">Batal</button><button class="btn btn-primary" type="submit">Simpan pelanggan</button></div>
      </form>`);
    }
    function openTechForm(id=''){
      const t=db.technicians.find(x=>x.id===id)||{};
      openModal(id?'Edit teknisi':'Tambah teknisi',`<form id="techForm" data-id="${id}" class="space-y-3">
        ${labelField('Nama teknisi','name',t.name||'','text',true)}${labelField('Nomor HP','phone',t.phone||'','tel')}${labelField('Keahlian','specialty',t.specialty||'')}
        <label class="flex items-center gap-2 text-xs"><input type="checkbox" name="active" ${t.active!==false?'checked':''}> Status aktif</label>
        <div class="flex justify-end gap-2 pt-3"><button class="btn btn-secondary" type="button" data-action="close-modal">Batal</button><button class="btn btn-primary" type="submit">Simpan teknisi</button></div>
      </form>`);
    }
    function openPartForm(id=''){
      const p=db.spareparts.find(x=>x.id===id)||{};
      openModal(id?'Edit sparepart':'Tambah sparepart',`<form id="partForm" data-id="${id}" class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${labelField('Nama barang','name',p.name||'','text',true)}${labelField('Kategori','category',p.category||'')}
        ${labelField('Harga beli','buyPrice',p.buyPrice||0,'number',true)}${labelField('Harga jual','sellPrice',p.sellPrice||0,'number',true)}
        ${labelField('Stok tersedia','stock',p.stock||0,'number',true)}${labelField('Stok minimum','minStock',p.minStock||0,'number',true)}
        <div class="flex justify-end gap-2 md:col-span-2 pt-3"><button class="btn btn-secondary" type="button" data-action="close-modal">Batal</button><button class="btn btn-primary" type="submit">Simpan barang</button></div>
      </form>`);
    }
    function customerHistory(id){
      const c=db.customers.find(x=>x.id===id);if(!c)return;
      const tickets=db.services.filter(s=>s.customerId===id||s.phone===c.phone);
      openModal(`Riwayat · ${c.name}`,`<div class="space-y-3"><div class="card p-3"><div class="font-bold">${escapeHTML(c.name)}</div><div class="text-xs muted mt-1">${escapeHTML(c.phone)} · ${escapeHTML(c.address||'Alamat belum dicatat')}</div><div class="text-xs mt-2">Catatan: ${escapeHTML(c.note||'—')}</div><div class="font-bold text-sm mt-2">Total transaksi ${money(sum(tickets,s=>Number(s.total)||0))}</div></div>${tickets.length?tickets.map(s=>`<button class="w-full card p-3 text-left flex items-center gap-3" data-action="service-detail" data-id="${s.id}"><i data-lucide="wrench" class="w-4 h-4 text-brand-600"></i><span class="flex-1"><b class="text-xs">${escapeHTML(s.code)} · ${escapeHTML(s.brand)} ${escapeHTML(s.category)}</b><span class="block text-[10px] muted mt-1">${dateText(s.createdAt)} · ${money(serviceTotal(s))}</span></span>${statusBadge(s.status)}</button>`).join(''):emptyState('history','Belum ada riwayat','Servis pelanggan akan muncul di sini.')}</div>`);
    }
    let pendingConfirm=null;
    function confirmWith(title,message,actionLabel,callback){
      pendingConfirm=callback;
      openModal(title,`<div class="text-sm muted leading-relaxed">${message}</div><div class="flex justify-end gap-2 mt-5"><button class="btn btn-secondary" data-action="close-modal">Batal</button><button class="btn btn-danger" data-action="confirm-yes">${escapeHTML(actionLabel)}</button></div>`);
    }
    function changeStatus(id,status){
      const s=db.services.find(x=>x.id===id);if(!s||s.status===status)return;
      s.status=status;s.updatedAt=todayISO();s.statusLog=s.statusLog||[];s.statusLog.push({status,at:new Date().toISOString()});
      if(status==='Sudah Diambil'&&s.warrantyDays)s.updatedAt=todayISO();
      if(!persist())return;render();toast(`Status tiket ${s.code} diperbarui.`);
    }
    function saveService(form){
      const data=new FormData(form),id=form.dataset.id,s=db.services.find(x=>x.id===id);
      const name=String(data.get('customerName')||'').trim(),phone=String(data.get('phone')||'').trim();
      const oldStatus=s?.status;
      let customer=db.customers.find(c=>c.phone===phone);
      if(!customer){customer={id:uid(),name,phone,address:String(data.get('address')||''),note:String(data.get('customerNote')||''),favorite:false,createdAt:new Date().toISOString()};db.customers.push(customer)}
      else Object.assign(customer,{name,address:String(data.get('address')||''),note:String(data.get('customerNote')||'')});
      const values={
        customerId:customer.id,customerName:name,phone,address:String(data.get('address')||''),customerNote:String(data.get('customerNote')||''),
        category:String(data.get('category')||'').trim(),brand:String(data.get('brand')||'').trim(),model:String(data.get('model')||'').trim(),serial:String(data.get('serial')||'').trim(),
        serviceType:String(data.get('serviceType')),finishDate:String(data.get('finishDate')||''),complaint:String(data.get('complaint')||'').trim(),
        checklist:data.getAll('checklist'),condition:data.getAll('condition'),physicalNote:String(data.get('physicalNote')||''),
        estimate:Number(data.get('estimate'))||0,status:String(data.get('status')||STATUSES[0]),photos:{...photoDraft}
      };
      if(s){
        Object.assign(s,values);
        if(oldStatus!==s.status){s.statusLog=s.statusLog||[];s.statusLog.push({status:s.status,at:new Date().toISOString()})}
      }else db.services.unshift({id:uid(),code:serviceNumber(),...values,technician:'',createdAt:todayISO(),diagnosis:'',actualDamage:'',jobs:[],partsUsed:[],deposit:0,total:0,warrantyDays:0,paidTotal:0,statusLog:[{status:values.status,at:new Date().toISOString()}]});
      if(!persist())return;
      closeModal();render();toast(s?'Perubahan penerimaan disimpan.':'Servis berhasil diterima.');
    }
    function collectRows(form,selector,names){
      return $$(selector,form).map(row=>Object.fromEntries(names.map(name=>[name,row.querySelector(`[name="${name}"]`)?.value??'']))).filter(item=>Object.values(item).some(Boolean));
    }
    function saveDetail(form){
      const s=db.services.find(x=>x.id===form.dataset.id);if(!s)return;
      const data=new FormData(form);
      const jobs=collectRows(form,'.line-row:has([name="jobName[]"])',['jobName[]','jobPrice[]']).map(x=>({id:uid(),name:String(x['jobName[]']).trim(),price:Number(x['jobPrice[]'])||0})).filter(x=>x.name);
      const parts=collectRows(form,'.line-row:has([name="partName[]"])',['partId[]','partName[]','partQty[]','partPrice[]']).map(x=>({id:uid(),partId:x['partId[]']||'',name:String(x['partName[]']).trim(),qty:Number(x['partQty[]'])||1,price:Number(x['partPrice[]'])||0})).filter(x=>x.name);
      const oldQty={},newQty={};
      (s.partsUsed||[]).forEach(p=>{if(p.partId)oldQty[p.partId]=(oldQty[p.partId]||0)+Number(p.qty||0)});
      parts.forEach(p=>{if(p.partId)newQty[p.partId]=(newQty[p.partId]||0)+Number(p.qty||0)});
      for(const part of db.spareparts){
        const change=(oldQty[part.id]||0)-(newQty[part.id]||0);
        if(change<0&&Number(part.stock)<-change){toast(`Stok ${part.name} tidak mencukupi.`,'error');return}
      }
      db.spareparts.forEach(p=>{p.stock=(Number(p.stock)||0)+(oldQty[p.id]||0)-(newQty[p.id]||0)});
      s.diagnosis=String(data.get('diagnosis')||'');s.actualDamage=String(data.get('actualDamage')||'');
      s.technician=String(data.get('technician')||'');s.jobs=jobs;s.partsUsed=parts;
      const nextStatus=String(data.get('status')||s.status);
      if(nextStatus!==s.status){s.status=nextStatus;s.statusLog=s.statusLog||[];s.statusLog.push({status:nextStatus,at:new Date().toISOString()});s.updatedAt=todayISO()}
      s.warrantyDays=Number(data.get('warrantyDays'))||0;
      s.total=sum(jobs,j=>j.price)+sum(parts,p=>p.qty*p.price);
      const payment=Number(data.get('paymentNow'))||0;
      if(payment>0){
        s.paidTotal=(Number(s.paidTotal)||Number(s.deposit)||0)+payment;s.deposit=s.paidTotal;
        db.transactions.push({id:uid(),serviceId:s.id,code:s.code,customerName:s.customerName,amount:payment,date:todayISO(),type:unpaid(s)<=0?'Pelunasan':'DP'});
      }
      if(s.status==='Sudah Diambil')s.updatedAt=todayISO();
      if(!persist())return;
      closeModal();render();toast('Diagnosa dan pekerjaan servis diperbarui.');
    }
    function saveCustomer(form){
      const data=new FormData(form),id=form.dataset.id,c=db.customers.find(x=>x.id===id);
      const values={name:String(data.get('name')||'').trim(),phone:String(data.get('phone')||'').trim(),address:String(data.get('address')||''),note:String(data.get('note')||''),favorite:data.has('favorite')};
      if(db.customers.some(x=>x.phone===values.phone&&x.id!==id)){toast('Nomor WhatsApp sudah digunakan pelanggan lain.','error');return}
      if(c)Object.assign(c,values);else db.customers.push({id:uid(),...values,createdAt:new Date().toISOString()});
      if(!persist())return;closeModal();render();toast('Data pelanggan disimpan.');
    }
    function saveTechnician(form){
      const data=new FormData(form),id=form.dataset.id,t=db.technicians.find(x=>x.id===id),values={name:String(data.get('name')||'').trim(),phone:String(data.get('phone')||''),specialty:String(data.get('specialty')||''),active:data.has('active')};
      if(t)Object.assign(t,values);else db.technicians.push({id:uid(),...values});
      if(!persist())return;closeModal();render();toast('Data teknisi disimpan.');
    }
    function savePart(form){
      const data=new FormData(form),id=form.dataset.id,p=db.spareparts.find(x=>x.id===id);
      const values={name:String(data.get('name')||'').trim(),category:String(data.get('category')||''),buyPrice:Number(data.get('buyPrice'))||0,sellPrice:Number(data.get('sellPrice'))||0,stock:Number(data.get('stock'))||0,minStock:Number(data.get('minStock'))||0};
      if(p)Object.assign(p,values);else db.spareparts.push({id:uid(),...values});
      if(!persist())return;closeModal();render();toast('Data sparepart disimpan.');
    }
    function askDelete(type,id){
      const entry={service:db.services.find(x=>x.id===id),customer:db.customers.find(x=>x.id===id),tech:db.technicians.find(x=>x.id===id),part:db.spareparts.find(x=>x.id===id)}[type];
      if(!entry)return;
      if(type==='tech'&&db.services.some(s=>s.technician===entry.name)){toast('Teknisi masih ditugaskan. Pindahkan servis sebelum menghapus.','warning');return}
      confirmWith('Konfirmasi hapus',`Hapus <b>${escapeHTML(entry.code||entry.name)}</b>? Tindakan ini tidak dapat dibatalkan.`, 'Hapus',()=>{
        if(type==='service'){db.services=db.services.filter(x=>x.id!==id);db.transactions=db.transactions.filter(t=>t.serviceId!==id)}
        if(type==='customer')db.customers=db.customers.filter(x=>x.id!==id);
        if(type==='tech')db.technicians=db.technicians.filter(x=>x.id!==id);
        if(type==='part')db.spareparts=db.spareparts.filter(x=>x.id!==id);
        if(!persist())return;closeModal();render();toast('Data berhasil dihapus.');
      });
    }
    async function compressImage(file){
      if(file.size>12*1024*1024)throw new Error('Ukuran foto maksimal 12 MB.');
      const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=reader.result};reader.onerror=reject;reader.readAsDataURL(file)});
      const scale=Math.min(1,1280/Math.max(image.width,image.height)),canvas=document.createElement('canvas');
      canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      return canvas.toDataURL('image/jpeg',.72);
    }
    function openPrintOptions(id,type='receipt'){
      const s=db.services.find(x=>x.id===id);if(!s)return;
      openModal('Preview & cetak dokumen',`<div class="space-y-4"><label class="text-xs font-semibold">Jenis dokumen<select id="printType" class="field mt-1.5"><option value="receipt" ${type==='receipt'?'selected':''}>Tanda terima servis</option><option value="payment">Nota pelunasan</option><option value="home">Nota home service</option><option value="warranty">Kartu garansi</option></select></label><label class="text-xs font-semibold">Ukuran kertas<select id="paperSize" class="field mt-1.5">${['58mm','80mm','A5','A4'].map(x=>`<option ${x===(db.settings.defaultPaper||'80mm')?'selected':''}>${x}</option>`).join('')}</select></label><div class="card p-4 text-xs"><b>${escapeHTML(s.code)} · ${escapeHTML(s.customerName)}</b><div class="muted mt-2">${escapeHTML(s.brand)} ${escapeHTML(s.category)} · ${escapeHTML(s.status)}</div><div class="font-bold mt-2">${money(serviceTotal(s))}</div></div><div class="flex justify-end gap-2"><button class="btn btn-secondary" data-action="close-modal">Batal</button><button class="btn btn-primary" data-action="print-preview" data-id="${s.id}"><i data-lucide="printer" class="w-4 h-4"></i>Preview / Print</button></div></div>`);
    }
    function printDocument(id,type,paper){
      const s=db.services.find(x=>x.id===id);if(!s)return;
      const size=paper==='58mm'?'58mm':paper==='80mm'?'80mm':paper==='A5'?'148mm 210mm':'210mm 297mm';
      const title=type==='warranty'?'KARTU GARANSI':type==='payment'?'NOTA PELUNASAN':type==='home'?'NOTA HOME SERVICE':'TANDA TERIMA SERVIS';
      const extra=type==='warranty'?`<div class="box"><b>Masa garansi:</b> ${s.warrantyDays||0} hari<br><b>Berlaku hingga:</b> ${warrantyEnd(s)}<br><b>Syarat:</b> Garansi berlaku untuk kerusakan yang sama. Tidak berlaku untuk kerusakan akibat kelalaian, bencana, atau pembongkaran tanpa persetujuan.</div>`:'';
      const rows=(s.jobs||[]).map(x=>`<tr><td>${escapeHTML(x.name)}</td><td>${money(x.price)}</td></tr>`).join('')+(s.partsUsed||[]).map(x=>`<tr><td>${escapeHTML(x.name)} × ${x.qty}</td><td>${money(x.qty*x.price)}</td></tr>`).join('');
      const w=window.open('','_blank','width=800,height=700');if(!w){toast('Izinkan pop-up untuk membuka preview cetak.','warning');return}
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title} - ${escapeHTML(s.code)}</title><style>@page{size:${size};margin:8mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#111;max-width:${paper==='58mm'?'58mm':paper==='80mm'?'80mm':'100%'};margin:0 auto;font-size:12px}.center{text-align:center}.brand{font-size:19px;font-weight:bold}.muted{color:#555;font-size:10px}.rule{border-top:1px dashed #555;margin:10px 0}.row{display:flex;justify-content:space-between;gap:8px;margin:6px 0}.box{border:1px solid #aaa;padding:9px;margin:10px 0;line-height:1.55}table{width:100%;border-collapse:collapse;font-size:11px}td{padding:5px 0;border-bottom:1px dotted #aaa}h2{text-align:center;font-size:14px;margin:12px 0}footer{text-align:center;font-size:10px;margin-top:18px}@media screen{body{padding:22px;box-shadow:0 2px 20px #ddd;margin:25px auto}}@media print{body{box-shadow:none;padding:0;margin:0}}</style></head><body><header class="center"><div class="brand">${escapeHTML(db.settings.workshopName||'ServisKu')}</div><div class="muted">${escapeHTML(db.settings.workshopAddress||'')}</div><div class="muted">${escapeHTML(db.settings.workshopPhone||'')}</div></header><div class="rule"></div><h2>${title}</h2><div class="row"><span>No. Servis</span><b>${escapeHTML(s.code)}</b></div><div class="row"><span>Tanggal</span><span>${dateText(s.createdAt)}</span></div><div class="row"><span>Pelanggan</span><span>${escapeHTML(s.customerName)}</span></div><div class="row"><span>WhatsApp</span><span>${escapeHTML(s.phone)}</span></div><div class="row"><span>Unit</span><span>${escapeHTML(s.brand)} ${escapeHTML(s.category)} ${escapeHTML(s.model)}</span></div><div class="row"><span>No. Seri</span><span>${escapeHTML(s.serial||'—')}</span></div><div class="row"><span>Keluhan</span><span>${escapeHTML(s.complaint)}</span></div><div class="row"><span>Status</span><span>${escapeHTML(s.status)}</span></div><div class="rule"></div><table>${rows}</table><div class="row"><b>Total tagihan</b><b>${money(serviceTotal(s))}</b></div><div class="row"><span>Sudah dibayar</span><span>${money(s.paidTotal||s.deposit||0)}</span></div><div class="row"><b>Sisa pembayaran</b><b>${money(unpaid(s))}</b></div><div class="row"><span>Teknisi</span><span>${escapeHTML(s.technician||'—')}</span></div>${extra}<div class="rule"></div><footer>Terima kasih telah mempercayakan servis kepada kami.<br>Dokumen dibuat dari ServisKu</footer><script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></body></html>`);
      w.document.close();
    }
    function warrantyEnd(s){
      const d=new Date(`${s.updatedAt||s.createdAt}T00:00:00`);d.setDate(d.getDate()+Number(s.warrantyDays||0));return dateText(d.toISOString().slice(0,10));
    }
    function sendWhatsApp(id){
      const s=db.services.find(x=>x.id===id);if(!s)return;
      let phone=String(s.phone||'').replace(/\D/g,'');if(phone.startsWith('0'))phone='62'+phone.slice(1);
      const message=`Halo Bapak/Ibu ${s.customerName}\n\nNomor Servis : ${s.code}\nStatus Servis : ${s.status}\nTotal Tagihan : ${money(serviceTotal(s))}\nGaransi : ${s.warrantyDays?`${s.warrantyDays} hari`:'Tanpa Garansi'}\n\nTerima kasih telah menggunakan layanan kami.`;
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`,'_blank','noopener');
    }
    function backupData(){
      const blob=new Blob([JSON.stringify({app:'ServisKu',version:1,exportedAt:new Date().toISOString(),data:db},null,2)],{type:'application/json'});
      downloadBlob(blob,`servisku-backup-${todayISO()}.json`);
      toast('Backup JSON berhasil dibuat.');
    }
    function downloadBlob(blob,name){
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
    }
    function restoreBackup(file){
      const reader=new FileReader();
      reader.onload=()=>{
        try{
          const parsed=JSON.parse(String(reader.result)),source=parsed.data||parsed;
          if(!source||!KEYS.every(k=>source[k]!==undefined)||!Array.isArray(source.services)||!Array.isArray(source.customers)||!Array.isArray(source.technicians)||!Array.isArray(source.spareparts)||!Array.isArray(source.transactions)||typeof source.settings!=='object')throw new Error('Struktur file backup tidak sesuai.');
          if(!source.settings||typeof source.settings!=='object'||Array.isArray(source.settings))throw new Error('Pengaturan pada file backup tidak valid.');
          confirmWith('Konfirmasi restore','Restore akan mengganti seluruh data saat ini dengan data dari file backup.','Restore data',()=>{db=source;if(!persist())return;closeModal();setPage('dashboard');toast('Data berhasil dipulihkan.')});
        }catch(error){toast(`File backup tidak valid: ${error.message}`,'error')}
      };
      reader.onerror=()=>toast('File backup gagal dibaca.','error');
      reader.readAsText(file);
    }
    function exportExcel(){
      const rows=[['Nomor Servis','Tanggal','Pelanggan','WhatsApp','Kategori','Merek','Model','Teknisi','Status','Total','Terbayar','Sisa']];
      db.services.forEach(s=>rows.push([s.code,s.createdAt,s.customerName,s.phone,s.category,s.brand,s.model,s.technician,s.status,serviceTotal(s),s.paidTotal||s.deposit||0,unpaid(s)]));
      const csv='\ufeff'+rows.map(row=>row.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\r\n');
      downloadBlob(new Blob([csv],{type:'text/csv;charset=utf-8'}),`laporan-servis-${todayISO()}.csv`);
      toast('File laporan CSV untuk Excel berhasil diekspor.');
    }
    function printReport(){
      const days=Number(reportPeriod)||30,from=new Date();from.setDate(from.getDate()-days+1);const start=`${from.getFullYear()}-${String(from.getMonth()+1).padStart(2,'0')}-${String(from.getDate()).padStart(2,'0')}`;
      const reportServices=db.services.filter(s=>s.createdAt>=start);
      const reportTransactions=db.transactions.filter(t=>t.date>=start);
      const rows=reportServices.map(s=>`<tr><td>${escapeHTML(s.code)}</td><td>${dateText(s.createdAt)}</td><td>${escapeHTML(s.customerName)}</td><td>${escapeHTML(s.category)}</td><td>${escapeHTML(s.status)}</td><td>${money(serviceTotal(s))}</td></tr>`).join('');
      const w=window.open('','_blank','width=900,height=700');if(!w){toast('Izinkan pop-up untuk membuka laporan.','warning');return}
      w.document.write(`<!doctype html><html><head><title>Laporan Servis</title><style>body{font:12px Arial;padding:24px;color:#172033}h1{font-size:20px}p{color:#64748b}table{border-collapse:collapse;width:100%;margin-top:20px}td,th{padding:8px;border:1px solid #ddd;text-align:left}th{background:#eff6ff}@media print{button{display:none}}</style></head><body><h1>${escapeHTML(db.settings.workshopName||'ServisKu')} — Laporan Servis</h1><p>Dibuat ${dateText(todayISO())} · periode ${reportPeriod} hari · ${reportServices.length} tiket</p><p>Pendapatan tercatat: ${money(sum(reportTransactions,t=>t.amount))}</p><table><thead><tr><th>Nomor</th><th>Tanggal</th><th>Pelanggan</th><th>Kategori</th><th>Status</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></body></html>`);w.document.close();
    }
    function showNotifications(){
      const low=db.spareparts.filter(p=>Number(p.stock)<=Number(p.minStock));
      const pickup=db.services.filter(s=>s.status==='Selesai');
      const warranty=db.services.filter(warrantyActive);
      openModal('Notifikasi bengkel',`<div class="space-y-3">${low.map(p=>`<div class="card p-3 flex items-center gap-3"><i data-lucide="boxes" class="w-5 h-5 text-orange-600"></i><div class="flex-1"><b class="text-xs">Stok menipis · ${escapeHTML(p.name)}</b><div class="text-[10px] muted mt-1">Tersedia ${p.stock}, minimum ${p.minStock}.</div></div></div>`).join('')}${pickup.map(s=>`<div class="card p-3 flex items-center gap-3"><i data-lucide="package-check" class="w-5 h-5 text-amber-600"></i><div class="flex-1"><b class="text-xs">Unit selesai belum diambil · ${escapeHTML(s.code)}</b><div class="text-[10px] muted mt-1">${escapeHTML(s.customerName)} · ${dateText(s.createdAt)}</div></div><button class="btn btn-soft !py-1.5 !text-[10px]" data-action="whatsapp" data-id="${s.id}">Hubungi</button></div>`).join('')}${warranty.map(s=>`<div class="card p-3 flex items-center gap-3"><i data-lucide="badge-check" class="w-5 h-5 text-teal-600"></i><div class="flex-1"><b class="text-xs">Garansi aktif · ${escapeHTML(s.code)}</b><div class="text-[10px] muted mt-1">${escapeHTML(s.customerName)} · ${s.warrantyDays} hari</div></div></div>`).join('')}${!low.length&&!pickup.length&&!warranty.length?emptyState('bell-ring','Tidak ada pengingat','Semua stok dan pekerjaan dalam kondisi baik.') :''}</div>`);
    }
    function showMoreMenu(){
      openModal('Menu lainnya',`<div class="grid gap-2">${NAV.filter(x=>['technicians','reports','settings'].includes(x[0])).map(([id,icon,label])=>`<button class="w-full card p-4 flex items-center gap-3 text-left" data-page="${id}"><i data-lucide="${icon}" class="w-5 h-5 text-brand-600"></i><span class="text-sm font-bold">${label}</span><i data-lucide="chevron-right" class="w-4 h-4 muted ml-auto"></i></button>`).join('')}</div>`);
    }
    function resetData(){
      confirmWith('Reset semua data','Semua pelanggan, servis, teknisi, sparepart, transaksi, dan pengaturan akan dihapus permanen dari browser ini. Ekspor backup sebelum melanjutkan.','Reset data',()=>{
        db={customers:[],services:[],technicians:[],spareparts:[],transactions:[],settings:{theme:'light',workshopName:'ServisKu',workshopPhone:'',workshopAddress:'',owner:'Admin Bengkel',defaultPaper:'80mm'}};
        for(const key of KEYS)localStorage.removeItem(`servisku_${key}`);
        if(!persist())return;closeModal();setPage('dashboard');toast('Semua data lokal telah direset.','warning');
      });
    }
    document.addEventListener('click',event=>{
      if(event.target.matches('.modal-backdrop')){closeModal();pendingConfirm=null;return}
      const pageButton=event.target.closest('[data-page]');
      if(pageButton){closeModal();setPage(pageButton.dataset.page);return}
      const button=event.target.closest('[data-action]');if(!button)return;
      const action=button.dataset.action,id=button.dataset.id;
      switch(action){
        case 'close-modal':pendingConfirm=null;closeModal();break;
        case 'new-service':openServiceForm();break;
        case 'service-detail':openServiceDetail(id);break;
        case 'service-edit':openServiceForm(id);break;
        case 'customer-form':openCustomerForm(id||'');break;
        case 'tech-form':openTechForm(id||'');break;
        case 'part-form':openPartForm(id||'');break;
        case 'customer-history':customerHistory(id);break;
        case 'delete-service':askDelete('service',id);break;
        case 'delete-customer':askDelete('customer',id);break;
        case 'delete-tech':askDelete('tech',id);break;
        case 'delete-part':askDelete('part',id);break;
        case 'tech-toggle':{const t=db.technicians.find(x=>x.id===id);if(t){t.active=!t.active;if(!persist()){t.active=!t.active;break}render();toast(`${t.name} ${t.active?'diaktifkan':'dinonaktifkan'}.`)}break}
        case 'theme':{const oldTheme=db.settings.theme;db.settings.theme=oldTheme==='dark'?'light':'dark';if(!persist()){db.settings.theme=oldTheme;break}render();toast(`Tema ${db.settings.theme==='dark'?'gelap':'terang'} diaktifkan.`);break}
        case 'ui-scale':saveUiScale(uiScaleValue()+Number(button.dataset.delta));break;
        case 'ui-scale-reset':saveUiScale(1);break;
        case 'notifications':showNotifications();break;
        case 'mobile-more':showMoreMenu();break;
        case 'whatsapp':sendWhatsApp(id);break;
        case 'print-doc':openPrintOptions(id,button.dataset.type||'receipt');break;
        case 'print-preview':{const type=$('#printType')?.value||'receipt',paper=$('#paperSize')?.value||'80mm';closeModal();printDocument(id,type,paper);break}
        case 'page-prev':pageNumber=Math.max(1,pageNumber-1);render();break;
        case 'page-next':pageNumber++;render();break;
        case 'backup':backupData();break;
        case 'restore':$('#restoreFile').click();break;
        case 'reset':resetData();break;
        case 'export-excel':exportExcel();break;
        case 'print-report':printReport();break;
        case 'quick-complaint':{const field=$('[name="complaint"]');if(field){field.value=field.value?`${field.value}, ${button.dataset.value}`:button.dataset.value;field.focus()}break}
        case 'add-line':{const container=document.getElementById(button.dataset.target);if(container){container.insertAdjacentHTML('beforeend',lineRow(button.dataset.kind,'','',1,''));icons()}break}
        case 'remove-line':button.closest('.line-row')?.remove();updateDetailTotal();break;
        case 'confirm-yes':{const callback=pendingConfirm;pendingConfirm=null;closeModal();if(callback)callback();break}
        default:break;
      }
    });
    document.addEventListener('submit',event=>{
      const form=event.target;
      if(form.id==='serviceForm'){event.preventDefault();saveService(form)}
      if(form.id==='detailForm'){event.preventDefault();saveDetail(form)}
      if(form.id==='customerForm'){event.preventDefault();saveCustomer(form)}
      if(form.id==='techForm'){event.preventDefault();saveTechnician(form)}
      if(form.id==='partForm'){event.preventDefault();savePart(form)}
      if(form.id==='settingsForm'){event.preventDefault();const data=new FormData(form),previous={...db.settings};for(const key of ['workshopName','owner','workshopPhone','workshopAddress','defaultPaper'])db.settings[key]=String(data.get(key)||'');if(!persist()){db.settings=previous;return}render();toast('Pengaturan bengkel disimpan.')}
    });
    document.addEventListener('input',event=>{
      const target=event.target;
      if(target.id==='globalSearch'||target.id==='serviceSearch'){
        const pos=target.selectionStart;search=target.value;page='services';pageNumber=1;moduleSearch='';
        $('#globalSearch').value=search;
        render();
        const next=target.id==='serviceSearch'?$('#serviceSearch'):$('#globalSearch');
        if(next){next.focus();if(next.setSelectionRange)next.setSelectionRange(pos,pos)}
      }else if(target.id==='moduleSearch'){
        const pos=target.selectionStart;moduleSearch=target.value;render();
        const next=$('#moduleSearch');if(next){next.focus();next.setSelectionRange(pos,pos)}
      }
      if(target.closest('#detailForm')&&(target.name==='jobPrice[]'||target.name==='partPrice[]'||target.name==='partQty[]'))updateDetailTotal();
    });
    document.addEventListener('change',event=>{
      const target=event.target;
      if(target.matches('[data-status-id]'))changeStatus(target.dataset.statusId,target.value);
      if(target.id==='serviceFilter'){serviceFilter=target.value;pageNumber=1;render()}
      if(target.id==='categoryFilter'){categoryFilter=target.value;pageNumber=1;render()}
      if(target.id==='reportPeriod'){reportPeriod=target.value;render()}
      if(target.matches('[data-part-select]')){
        const row=target.closest('.line-row'),part=db.spareparts.find(p=>p.id===target.value);
        if(part){row.querySelector('[name="partName[]"]').value=part.name;row.querySelector('[name="partPrice[]"]').value=part.sellPrice}
        updateDetailTotal();
      }
      if(target.matches('[data-photo]')){
        const file=target.files?.[0];if(!file)return;
        const key=target.dataset.photo;
        compressImage(file).then(data=>{
          photoDraft[key]=data;const image=$(`[data-photo-preview="${key}"]`),empty=$(`[data-photo-empty="${key}"]`);
          if(image){image.src=data;image.classList.remove('hidden')}if(empty)empty.classList.add('hidden');
          toast(`Foto ${key} siap disimpan.`);
        }).catch(error=>toast(`Foto tidak dapat diproses: ${error.message}`,'error'));
      }
      if(target.name==='customerName'&&target.closest('#serviceForm')){
        const customer=db.customers.find(c=>c.name.toLowerCase()===target.value.toLowerCase());
        if(customer){const form=target.closest('form');form.elements.phone.value=customer.phone;form.elements.address.value=customer.address||'';form.elements.customerNote.value=customer.note||''}
      }
    });
    $('#restoreFile').addEventListener('change',event=>{const file=event.target.files?.[0];if(file)restoreBackup(file);event.target.value=''});
    loadDatabase();render();
  })();
