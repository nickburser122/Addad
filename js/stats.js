const VISIT_STATS = (() => {
  const {esc,icons} = UI;
  const bar = (n,total) => `<span class="stat-bar"><i style="width:${total ? n*100/total : 0}%"></i></span>`;
  const day = iso => Date.parse(iso)/86400000;
  const rate = n => n == null ? '—' : `${+n.toFixed(2)} يوم`;
  function table(v,title,description,headers,rows,display,summary='') {
    v.innerHTML = `<section class="panel stats"><div class="panel-hd"><div><h2>${title}</h2><p>${description}</p></div><button class="btn sm" id="stats-export">${icons.sheet}تصدير الجدول</button></div>${summary}<div class="stats-scroll"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${display.join('')}</tbody></table></div>${!rows.length?'<div class="empty">لا توجد زيارات مطابقة<br><button class="lnk" data-clear-all>مسح التصفية</button></div>':''}</section>`;
    v.querySelector('#stats-export').onclick = () => UI.download(title+'.xlsx',XL.write([{name:title,cols:headers.map(()=>22),rows:[headers,...rows]}]));
  }
  function cars(v) {
    const R = currentResult(), f = S.filters, b = bounds();
    const a = f.from || b.a, z = f.to || b.z;
    const months = new Map();
    for(let m = a.slice(0,7);m<=z.slice(0,7);) {
      const [y,n] = m.split('-').map(Number), next = new Date(Date.UTC(y,n,1)).toISOString().slice(0,7);
      if (f.from || f.to || !f.months.length || f.months.includes(m)) months.set(m,{n:0,c:0,days:new Set(),span:Math.min(day(next+'-01'),day(z)+1)-Math.max(day(a),day(m+'-01'))});
      m = next;
    }
    for (const visit of R.visits) {
      const group = months.get(visit.m);
      if (!group) continue;
      group.n++;
      if (R.vm.get(visit).car) {group.c++; group.days.add(visit.d);}
    }
    let total=0,span=0,days=0;
    const rows = [...months].map(([m,g])=>{
      total+=g.c; span+=g.span; days+=g.days.size;
      const ds = [...g.days].sort();
      return [MONTH_LABEL[+m.slice(5)-1]+' '+m.slice(0,4),g.n,g.c,g.n?Math.round(100*g.c/g.n)+'%':'—',ds.length,g.c?+(g.span/g.c).toFixed(2):null,ds.length>1?+((day(ds.at(-1))-day(ds[0]))/(ds.length-1)).toFixed(2):null];
    });
    const summary = `<div class="stats-line"><span>بالسيارة <b>${total}</b> من ${R.visits.length} زيارة</span><span>أيام الاستخدام <b>${days}</b></span><span>زيارة بالسيارة كل <b>${rate(total?span/total:null)}</b></span></div>`;
    table(v,'زيارات سيارة الهيئة','المعدل = أيام الفترة ÷ زيارات السيارة، بما فيها المختلطة. الفاصل بين أيام الاستخدام المختلفة.',['الشهر','الزيارات','بالسيارة','النسبة','أيام الاستخدام','يوم لكل زيارة','متوسط الفاصل بالأيام'],rows,rows.map(([m,n,c,p,d,r,g])=>`<tr><th>${m}</th><td>${n}</td><td><strong>${c}</strong>${bar(c,n)}</td><td>${p}</td><td>${d}</td><td>${rate(r)}</td><td>${rate(g)}</td></tr>`),summary);
  }
  function rank(list) {
    const sorted = [...list].sort((a,b)=>b.visits-a.visits || a.name.localeCompare(b.name,'ar'));
    let rank=0;
    return sorted.map((p,i)=>{
      if(!i || sorted[i-1].visits!==p.visits) rank=i+1;
      return {...p,rank};
    });
  }
  let source, all;
  function ranking(v) {
    if (source !== ENG.M.items) {
      source = ENG.M.items;
      const totals = new Map();
      for (const {v,p} of source) {
        if (!totals.has(p.key)) totals.set(p.key,{key:p.key,name:p.name,seen:new Set()});
        totals.get(p.key).seen.add(v.V);
      }
      all = new Map(rank([...totals.values()].map(({key,name,seen})=>({key,name,visits:seen.size}))).map(p=>[p.key,p]));
    }
    const filtered = rank(currentResult().persons);
    const rows = filtered.map(p=>[p.name,p.visits,p.rank,all.get(p.key).visits,all.get(p.key).rank,new Set(p.items.filter(i=>i.p.car).map(i=>i.v.V)).size]);
    table(v,'ترتيب الأفراد حسب الزيارات','الزيارة الواحدة تُحسب مرة لكل فرد. للمتساوين الترتيب نفسه. الملف كاملًا يشمل المستبعد.',['الفرد','زيارات العرض','ترتيب العرض','زيارات الملف','ترتيب الملف','بالسيارة في العرض'],rows,rows.map(([name,n,r,count,place,c],i)=>`<tr><th><button class="lnk" data-f="people" data-k="${esc(filtered[i].key)}">${esc(name)}</button></th><td>${n}${bar(n,filtered[0].visits)}</td><td><strong>${r}</strong></td><td>${count}</td><td>${place}</td><td>${c}</td></tr>`));
  }
  return {cars,ranking};
})();
