/* Live population plots. Time runs from spring 1 (index 0) to spring 7 (12).
   A territory value produced by autumn belongs to the following spring. */
(() => {
  'use strict';

  const charts = new WeakMap();
  const ns = 'http://www.w3.org/2000/svg';
  const colours = { voles: '#88530f', territories: '#09664e', breeding: '#59509a' };
  let nextId = 0;
  const season = i => (i % 2 ? 'Autumn ' : 'Spring ') + (Math.floor(i / 2) + 1);
  const fmt = n => n.toFixed(1);

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function graphic(tag, attrs, text) {
    const node = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k,v]) => node.setAttribute(k, v));
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function styles() {
    if (document.getElementById('population-plot-style')) return;
    const node=el('style');
    node.id='population-plot-style';
    node.textContent=`
      .pop-card{margin:0;color:#19382e;box-sizing:border-box;min-width:0;container-type:inline-size;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
      .pop-card *{box-sizing:border-box}
      .pop-card .pop-head{display:flex;align-items:center;justify-content:space-between;gap:6px 16px;flex-wrap:wrap}
      .pop-card .pop-head h2{margin:0;font:700 clamp(1.4rem,2.3vw,1.85rem)/1.1 Georgia,serif;letter-spacing:-.035em;color:#193c30}
      .pop-card .pop-compare{display:inline-flex;align-items:center;gap:5px;font:600 .8rem/1.3 system-ui;color:#526458;cursor:pointer;min-height:30px}
      .pop-card .pop-compare input{accent-color:#285c46;width:16px;height:16px;margin:0}
      .pop-card .pop-reference-key{width:16px;height:0;border-top:2px dashed #667468;display:inline-block}
      .pop-card .pop-legend{display:flex;gap:3px 16px;align-items:center;flex-wrap:wrap;padding:0;margin:7px 0 3px;list-style:none}
      .pop-card .pop-legend li{display:inline-flex;align-items:center;gap:6px;color:#344c40;font-size:.82rem;font-weight:650;line-height:1.45}
      .pop-card .pop-key{display:inline-block;width:9px;height:9px;background:var(--pop-col)}
      .pop-card .pop-voles{--pop-col:${colours.voles};border-radius:100%}
      .pop-card .pop-territories{--pop-col:${colours.territories};border-radius:1px}
      .pop-card .pop-breeding{--pop-col:${colours.breeding};width:0;height:0;border:5px solid transparent;border-top:0;border-bottom:9px solid var(--pop-col);background:none}
      .pop-card .pop-svg{width:100%;height:239px;display:block;touch-action:pan-y;cursor:crosshair}
      .pop-card .pop-readout{margin-top:4px;border:1px solid #ccdacb;border-radius:7px;background:#f2f6ee;padding:8px 10px;display:grid;grid-template-columns:max-content 1fr;column-gap:12px;row-gap:4px;align-items:baseline}
      .pop-card .pop-readout select{max-width:100%;font:650 .87rem/1.4 system-ui;background:#fffdf4;border:1px solid #a1b5a1;border-radius:4px;color:#204633;padding:4px 5px;cursor:pointer}
      .pop-card .pop-value{font-size:.85rem;line-height:1.4;color:#273e32;font-variant-numeric:tabular-nums}
      .pop-card .pop-message{grid-column:1/-1;color:#465e51;font-size:.82rem;line-height:1.4;margin:0}
      .pop-card .pop-help{color:#506659;font-size:.78rem;line-height:1.4;margin:6px 0 0}
      .pop-card .pop-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
      @media(max-width:500px){.pop-card .pop-legend{gap:3px 9px}.pop-card .pop-readout{column-gap:8px}.pop-card .pop-head{gap:2px 7px}.pop-card .pop-value{font-size:.8rem}}
      @container (max-width:435px){.pop-card .pop-readout{grid-template-columns:1fr}.pop-card .pop-readout select{justify-self:start}}
    `;
    document.head.append(node);
  }

  function records(run) {
    const series = { voles: [], territories: [{i:0, v:run.initial.territories}], breeding: [] };
    for (const e of run.events) {
      series.voles.push({i:e.index, v:e.voleDensity});
      if (e.season === 'spring') series.breeding.push({i:e.index, v:e.breedingPairs});
      else series.territories.push({i:e.index + 1, v:e.nextTerritories});
    }
    return series;
  }
  function at(points, i) { return points.find(p => p.i === i)?.v; }
  function marker(group,key,x,y,reference,survey=false) {
    const colour = colours[key];
    const r = reference ? 2.3 : 3.5;
    const a = {fill:reference || survey?'#fffcf4':colour, stroke:colour, 'stroke-width':reference?1:1.5};
    if (key === 'voles') group.append(graphic('circle',{cx:x,cy:y,r,...a}));
    else if (key === 'territories') group.append(graphic('rect',{x:x-r,y:y-r,width:r*2,height:r*2,rx:0.7,...a}));
    else group.append(graphic('path',{d:`M ${x} ${y-r-0.6} l ${r+0.5} ${2*r} h ${-2*r-1} Z`,...a}));
  }
  const shapeNames={voles:'Field voles',territories:'Occupied territories',breeding:'Breeding pairs'};
  function mount(host) {
    styles();
    const id = 'populations-'+ ++nextId;
    const card=el('figure','pop-card');host.replaceChildren(card);
    const head=el('figcaption','pop-head'), heading=el('h2','','Voles and owls');
    const label=el('label','pop-compare'), input=el('input');input.type='checkbox';input.checked=true;
    const dash=el('span','pop-reference-key');dash.setAttribute('aria-hidden','true');
    label.append(input,dash,document.createTextNode('Unmanaged forecast'));
    head.append(heading,label);card.append(head);
    card.append(el('p','pop-intro','Follow spring prey down to nesting pairs. Follow autumn prey across to the next spring’s occupied territories.'));
    const legend=el('ul','pop-legend');
    for (const [key,name] of Object.entries(shapeNames)) {
      const li=el('li'), mark=el('span','pop-key pop-'+key);
      mark.setAttribute('aria-hidden','true');li.append(mark,document.createTextNode(name));legend.append(li);
    }
    card.append(legend);
    const svg=graphic('svg',{class:'pop-svg',role:'img','aria-labelledby':id+'-title '+id+'-desc'});
    const title=graphic('title',{id:id+'-title'},'Vole and owl populations on the same seasonal timeline');
    const desc=graphic('desc',{id:id+'-desc'});
    const drawing=graphic('g',{'aria-hidden':'true'});svg.append(title,desc,drawing);card.append(svg);
    const readout=el('div','pop-readout'), select=el('select');
    select.setAttribute('aria-label','Inspect a season on both plots');
    const values=el('div','pop-value'),message=el('p','pop-message');
    values.setAttribute('aria-live','polite');
    readout.append(select,values,message);card.append(readout);
    const help=el('p','pop-help');card.append(help);
    const state={card,svg,desc,drawing,select,input,values,message,help,selected:0,focus:0,stage:null};
    charts.set(host,state);
    select.addEventListener('change',()=>{state.selected=Number(select.value);update(state);});
    input.addEventListener('change',()=>{update(state);});
    svg.addEventListener('click',ev=>{
      const box=svg.getBoundingClientRect();
      if (!box.width) return;
      const x=(ev.clientX-box.left)*state.plotWidth/box.width;
      const nearest=Math.round(12*(x-state.left)/(state.right-state.left));
      state.selected=Math.min(state.maximum,Math.max(0,nearest));update(state);
    });
    if(typeof ResizeObserver==='function'){
      state.observer=new ResizeObserver(()=>{
        if(state.run && Math.abs(svg.getBoundingClientRect().width-state.plotWidth)>1) draw(state);
      });
      state.observer.observe(svg);
    }
    return state;
  }

  function draw(s) {
    const g=s.drawing;
    g.replaceChildren();
    const W=Math.max(240,Math.round(s.svg.getBoundingClientRect().width)||560),H=239;
    s.plotWidth=W;s.left=34;s.right=W-17;
    s.svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const left=s.left,right=s.right,x=i=>left+(right-left)*i/12;
    const lanes={
      voles:{t:23,b:89,lo:0,hi:200,ticks:[0,100,200],label:'Field voles per ha of grass'},
      owls:{t:127,b:194,lo:10,hi:35,ticks:[10,20,30,35],label:'Owl pairs per 100 km²'}
    };
    const y=(v,key)=>{const l=key==='voles'?lanes.voles:lanes.owls;return l.b-(v-l.lo)*(l.b-l.t)/(l.hi-l.lo);};
    const line=(x1,y1,x2,y2,attrs)=>g.append(graphic('line',{x1,y1,x2,y2,...attrs}));
    const text=(xx,yy,t,attrs={})=>g.append(graphic('text',{x:xx,y:yy,fill:'#42594c','font-size':11,'text-anchor':'middle',...attrs},t));
    // Shared vertical guides make different biological units comparable in time.
    for(let i=0;i<=12;i+=2) line(x(i),lanes.voles.t,x(i),lanes.owls.b,{stroke:'#dde5d9','stroke-width':1});
    for(const [key,l] of Object.entries(lanes)){
      g.append(graphic('rect',{x:Math.max(left,x(s.selected)-5),y:l.t,width:s.selected===0 || s.selected===12?5:10,height:l.b-l.t,fill:'#dce9d8'}));
      text(left,l.t-8,l.label,{'font-size':12,'font-weight':650,'text-anchor':'start',fill:'#314c3d'});
      for(const tick of l.ticks) {
        const yy=y(tick,key);line(left,yy,right,yy,{stroke:'#d3ded1','stroke-width':1});
        text(left-7,yy+3.5,String(tick),{'text-anchor':'end'});
      }
      line(x(s.selected),l.t,x(s.selected),l.b,{stroke:'#577563','stroke-width':1.1,'stroke-dasharray':'2 3'});
    }
    if(s.selected % 2 === 1) {
      const from=x(s.selected), to=x(s.selected+1);
      const yy=lanes.owls.t-4;
      // Carry the highlighted autumn across to the following spring census.
      line(from,yy,to-3,yy,{stroke:'#1c7359','stroke-width':1.6});
      g.append(graphic('path',{d:`M ${to-6} ${yy-3} L ${to} ${yy} L ${to-6} ${yy+3}`,fill:'none',stroke:'#1c7359','stroke-width':1.6}));
      line(to,lanes.owls.t,to,lanes.owls.b,{stroke:'#1c7359','stroke-width':1.1,'stroke-dasharray':'2 3'});
    }
    function series(points,key,reference) {
      const parent=graphic('g',{'data-series':key,'data-run':reference?'unmanaged':'managed',opacity:reference?0.62:1});
      if(points.length>1)parent.append(graphic('polyline',{
        points:points.map(p=>x(p.i)+','+y(p.v,key)).join(' '),fill:'none',stroke:colours[key],
        'stroke-width':reference?1.6:2.6,'stroke-linejoin':'round','stroke-linecap':'round',
        ...(reference?{'stroke-dasharray':'4 5'}:{})
      }));
      points.forEach(p=>marker(parent,key,x(p.i),y(p.v,key),reference));
      g.append(parent);
    }
    for(const key of Object.keys(shapeNames)){
      if(s.input.checked)series(s.reference[key],key,true);
      series(s.recorded[key],key,false);
    }
    if(s.survey)marker(g,'voles',x(s.survey.i),y(s.survey.v,'voles'),false,true);
    // A refuge tick is tied to its decision season on the common time axis.
    for(let i=0;i<=12;i++){
      if(s.run.events[i]?.protected)g.append(graphic('path',{
        d:`M ${x(i)-4} 201 L ${x(i)} 195 L ${x(i)+4} 201 Z`,fill:'#a67024',stroke:'#794d16','stroke-width':0.6
      }));
      text(x(i),215,i%2?'A':'S',{'font-weight':s.selected===i?800:500,fill:s.selected===i?'#0e5138':'#516757'});
      if(i%2===0) text(x(i===12?12:i+0.5),231,'Y'+(i/2+1),{'font-size':11,'font-weight':650});
    }
  }

  function update(s) {
    const {run,reference,recorded}=s;
    const hasRef=s.input.checked;
    const latestTerritory=recorded.territories.at(-1).i;
    s.maximum=hasRef?12:Math.max(s.focus,latestTerritory);
    s.selected=Math.min(s.selected,s.maximum);
    const idx=s.selected;
    if(s.select.options.length!==s.maximum+1){
      s.select.replaceChildren();
      for(let i=0;i<=s.maximum;i++){const option=el('option','',season(i));option.value=String(i);s.select.append(option);}
    }
    s.select.value=String(idx);
    const event=run.events[idx],future=idx>Math.max(s.focus,latestTerritory);
    const projected=future && hasRef;
    const data=projected?reference:recorded;
    const v=at(data.voles,idx) ?? (s.survey?.i===idx?s.survey.v:null);
    const b=at(data.breeding,idx),t=at(data.territories,idx);
    const pieces=[];
    if(v!=null)pieces.push(fmt(v)+' voles/ha');
    if(b!=null)pieces.push(fmt(b)+' breeding pairs');
    if(t!=null)pieces.push(fmt(t)+' occupied territories');
    if(projected)pieces.unshift('Unmanaged forecast');
    s.values.textContent=pieces.join(' · ');
    let note;
    if(projected)note='A projected season with no refuges. Your own trajectory appears as you play.';
    else if(idx===12)note='Final spring census, after the last autumn’s young have had a chance to recruit.';
    else if(event?.season==='autumn')note='Autumn prey affects recruitment. The next spring census records '+fmt(event.nextTerritories)+' occupied territories.';
    else if(event?.season==='spring')note=(event.protected?'The refuge increased spring prey. ':'')+'Of '+fmt(event.before.territories)+' resident pairs, '+fmt(event.breedingPairs)+' attempted to breed.';
    else if(s.survey?.i===idx)note=idx%2?'Pre-decision vole survey. The next owl census is in spring.':'Pre-decision vole survey. Breeding pairs will be counted after your choice.';
    else note='This spring census follows the previous autumn’s survival. Breeding will be recorded after the spring decision.';
    s.message.textContent=note;
    s.help.textContent='S = spring · A = autumn. Solid lines follow your woodland. Owl points are spring censuses.'+(hasRef?' Dashed lines project all six years with no refuges.':'')+(run.events.some(e=>e.protected)?' ▲ below the plot marks a refuge.':'');
    s.desc.textContent='Both plots share the same season axis. '+season(idx)+'. '+s.values.textContent+'. '+note+' Choose a season below the chart to read its values.';
    draw(s);
  }
  function render(host,sim,options={}) {
    const s=charts.get(host)||mount(host);
    s.run=sim;
    s.recorded=records(sim);
    s.reference ||= records(globalThis.OwlModel.baseline());
    s.focus=options.census?12:options.review && sim.events.length?sim.events.at(-1).index:sim.next?.index??12;
    s.survey=!options.review && !options.census && sim.next?{i:sim.next.index,v:sim.next.baseVoles}:null;
    const stage=sim.events.map(e=>e.protected?'1':'0').join('')+'/'+s.focus;
    if(stage!==s.stage){s.selected=s.focus;s.stage=stage;}
    update(s);
  }
  globalThis.OwlPopulations=Object.freeze({render});
})();
