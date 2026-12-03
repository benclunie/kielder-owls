(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const model = window.OwlModel;
  const icons = {
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.1 2c-1.2.7-1.6 1.3-1.6 2.4"/><path d="M12 16.8h.01"/>',
    book:'<path d="M12 6.5C9 4 5.5 4 2.5 5v13c3-.9 6.5-.9 9.5 1.5 3-2.4 6.5-2.4 9.5-1.5V5c-3-1-6.5-1-9.5 1.5Zm0 0v13"/>',
    flag:'<path d="M5 21V4c5-4 8 4 14 0v9c-6 4-9-4-14 0"/>',
    pin:'<path d="M19 10c0 4.7-7 11-7 11S5 14.7 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',
    leaf:'<path d="M4 17C1 9 9 4 20 3c-.4 11-4 17-12 15"/><path d="M4 21c1-6 5.7-10.1 11-13"/>',
    chart:'<path d="M3 3v17h18M6 15l4-5 4 2 6-7"/>',
    reset:'<path d="M4 10a8 8 0 1 1 1 7M3 5v6h6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    spring:'<path d="M12 20v-8m0 4c-6 0-8-3-8-7 5-.3 8 2.2 8 7Zm0-3c0-6 3-9 8-9 0 5-2.3 9-8 9Z"/>',
    autumn:'<path d="M4 20c3-3 5-6 8-11m-6 9c-3-3-2-7 0-10l2 2 3-7 2 3 6-2-1 6 2 1c-2 5-6 8-12 7"/>',
    tick:'<path d="m4 12 5 5L20 6"/>'
  };
  const icon = key => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+(icons[key] || '')+'</svg>';
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML=icon(el.dataset.icon); });
  function drawMark() {
    const ctx=byId('owl-mark').getContext('2d');
    if (!ctx) return;
    const art=['     bbbbbb     ','    bddddddb    ','   bdbbbbbbd b  ','   bwwdbbdwwb   ','  bwwkwbbwkwwb  ','  bwwkkwwkkwwb  ','  bdwwwggwwwdb  ','   bdddggdddb   ','   bcdwddwdcb   ','   bcddwwddcb   ','   bccwddwccb   ','    bcwwwwcb    ','    bbcddcbb    ','     bggggb     '];
    const pal={b:'#493928',d:'#845635',w:'#f4d6a0',k:'#241f1c',c:'#ac7848',g:'#d6a04b'};
    art.forEach((row,y)=>[...row].forEach((ch,x)=>{if(pal[ch]){ctx.fillStyle=pal[ch];ctx.fillRect(1+x*2,3+y*2,2,2);}}));
  }
  drawMark();

  const storeKey='kielder-owls:seasons:v1';
  let actions=[], review=false, selectedMetric='territories';
  try {
    const stored=JSON.parse(localStorage.getItem(storeKey));
    if (stored && Array.isArray(stored.actions)) {
      model.simulate(stored.actions);
      actions=stored.actions.slice();
      review=stored.review===true && actions.length>0;
    }
  } catch { /* A private or offline browser can still play. */ }
  function save(){
    try {localStorage.setItem(storeKey,JSON.stringify({actions,review}));} catch { /* Session-only play. */ }
  }
  const fmt = n => Number(n.toFixed(1)).toString();
  function goalNumber(n){
    if(n<model.goals.territories && Number(n.toFixed(1))===model.goals.territories) return n.toFixed(2);
    return fmt(n);
  }
  const titlecase = s=>s[0].toUpperCase()+s.slice(1);
  const bin = n=>n<62?'scarce':n<104?'moderate':'plentiful';
  const phaseText = n=>n<62?'few voles in the grass':n<104?'a steady vole supply':'plenty of voles';
  const game = ()=>model.simulate(actions);
  function button(container,text,fn,cls,htmlPrefix='',extra=''){
    const b=document.createElement('button');
    b.type='button';b.className=cls;b.innerHTML=htmlPrefix+text+extra;b.addEventListener('click',fn);container.append(b);return b;
  }
  function focusTurn(){byId('decision-title').focus({preventScroll:true});}
  function commit(protect){
    if(review||actions.length===model.turnCount||(protect && game().current.credits===0))return;
    actions.push(protect);review=true;save();render();focusTurn();
  }
  function advance(){review=false;save();render();focusTurn();}
  function undo(){if(actions.length===0)return;actions.pop();review=false;save();render();focusTurn();}
  function restart(){actions=[];review=false;selectedMetric='territories';save();render();focusTurn();}
  function finishRemaining(){if(game().current.credits!==0)return;while(actions.length<model.turnCount)actions.push(false);advance();}
  function snapshots(sim,turn,census){
    const {current}=sim;
    byId('territories').textContent=goalNumber(current.territories);
    byId('meter-fill').style.width=(100*current.territories/34)+'%';
    const latestCensus=1+sim.events.filter(e=>e.season==='autumn').length;
    byId('census-label').textContent='Spring census · Year '+latestCensus;
    byId('credits').textContent=current.credits;
    byId('tokens').innerHTML=Array.from({length:model.budget},(_,i)=>'<span class="token '+(i>=current.credits?'used':'')+'">'+icon('leaf')+'</span>').join('');
    const calendar=byId('calendar');calendar.replaceChildren();
    for(let year=1;year<=6;year++){
      const col=document.createElement('div');col.className='calendar-year';
      const pair=document.createElement('div');pair.className='calendar-pair';
      for(let season=0;season<2;season++){
        const n=(year-1)*2+season;
        const played=n<actions.length;
        const word=played?(actions[n]?'protected':'passed'):n===sim.events.length?'up next':'ahead';
        const cell=document.createElement('i');cell.className='cell'+(played?(actions[n]?' protected':' done'):(!census&&n===actions.length?' current':''));
        cell.title='Year '+year+' '+(season?'autumn':'spring')+' · '+word;
        cell.setAttribute('aria-label',cell.title);cell.setAttribute('role','img');pair.append(cell);
      }
      col.append(document.createTextNode('Y'+year),pair);calendar.append(col);
    }
    byId('year-label').textContent=census?'Year 7 census':'Year '+turn.year+' of 6';
    byId('season-label').textContent=census?'Final spring':titlecase(turn.season);
    const seasonIcon=byId('season-icon');seasonIcon.className='season-icon '+turn.season;seasonIcon.innerHTML=icon(turn.season);
    byId('woodland').setAttribute('aria-label',(census?'Final spring in':titlecase(turn.season)+' in')+' Kielder Forest. A tawny owl overlooks a grassy clearing'+(turn.protected?' protected this season.':'.'));
    window.WoodlandScene.update({year:turn.year,season:turn.season,phase:turn.phase,voleDensity:turn.voleDensity??turn.baseVoles,protected:!!turn.protected,resolved:review,finished:census});
  }
  function activeDecision(sim,turn,title,copy,kicker,choices,context){
    const credits=sim.current.credits;
    kicker.textContent='Vole survey · '+titlecase(bin(turn.baseVoles))+'  /  '+credits+' '+(credits===1?'credit':'credits')+' left';
    title.textContent=credits?'Protect the clearing?':'Watch this season unfold';
    if(turn.season==='spring')
      copy.textContent=credits?(turn.index===0?'Voles are scarce. Spend one credit to keep the grass long for them, giving tawny owls more prey as they start nesting.':'There are '+phaseText(turn.baseVoles)+' this spring. Keeping the grass long gives nesting owls more prey.'):'The budget is spent. See how many owl pairs start nesting with this spring’s food supply.';
    else
      copy.textContent=credits?'Young owls are hunting for themselves. With '+phaseText(turn.baseVoles)+' this autumn, will you keep more grass for their prey?':'The budget is spent. This autumn’s food supply affects how many young owls survive to take up territories next spring.';
    if(credits){
      button(choices,'Protect the clearing',()=>commit(true),'action primary','', '<span class="button-cost">'+icon('leaf')+'1 credit</span>');
      button(choices,'Pass this season',()=>commit(false),'action secondary');
    } else {
      button(choices,'Watch this '+turn.season,()=>commit(false),'action primary');
      if(model.turnCount-actions.length>1) button(context,'Play out remaining seasons',finishRemaining,'alt-link');
    }
  }
  function resolvedDecision(sim,turn,title,copy,kicker,choices,context){
    const isSpring=turn.season==='spring';
    kicker.textContent=(turn.protected?'Refuge protected':'Season passed')+'  /  '+titlecase(turn.season)+' result';
    title.textContent=isSpring?fmt(turn.breedingPairs)+' pairs start nesting':goalNumber(turn.nextTerritories)+' territories next spring';
    if(turn.protected){
      const other=model.simulate(actions.slice(0,-1).concat(false)).events.at(-1);
      const change=isSpring?turn.breedingPairs-other.breedingPairs:turn.nextTerritories-other.nextTerritories;
      if(change>=0.05)copy.textContent=isSpring?'Extra spring prey lets more resident owls breed. Protecting the grass gave about '+fmt(change)+' more breeding pairs than passing this turn.':'More young owls survive to join the territorial population. That gives about '+fmt(change)+' more occupied territories next spring than passing this turn.';
      else if(isSpring)copy.textContent='Extra prey made little difference to nesting this turn. Most resident pairs already had enough to breed.';
      else copy.textContent=turn.juvenileSurvival>=.3&&other.juvenileSurvival>=.3?'There was already enough prey for young owls to reach the game’s highest survival rate. Saving your credit would have given the same result.':'Food helped the young owls, but available territories limit how many can settle. The two choices give almost the same occupancy.';
    }else{
      copy.textContent=isSpring?'The other resident pairs still hold territories. They skip breeding this spring.':'Adult survivors and young owls that find a territory make up next spring’s count. This autumn’s decision comes after the breeding season.';
    }
    const next=sim.next;
    button(choices,next?'Continue to '+titlecase(next.season)+' · Year '+next.year:'See final census',advance,'action primary');
    button(context,'Revisit this decision',undo,'alt-link',icon('reset'));
  }
  function finish(sim,title,copy,kicker,choices){
    const count=sim.current.territories,success=count>=model.goals.territories;
    const baseline=model.baseline().current;
    kicker.textContent='Final census  /  '+(success?'Mission complete':'Target 33');
    title.textContent=goalNumber(count)+' occupied territories';
    const gain=count-baseline.territories;
    copy.textContent=(success?'You reached the target. ':'The woodland finished below the target. ')+(gain>=.05?'Your plan supported '+fmt(gain)+' more territories than an unmanaged woodland. ':'The unmanaged woodland also finishes with '+fmt(baseline.territories)+' territories. ')+'Across the six years, your owls made '+fmt(sim.current.pairYears)+' breeding attempts.';
    button(choices,'Play again',restart,'action primary',icon('reset'));
    button(choices,'Compare the two woodlands',()=>{byId('population-watch').scrollIntoView({block:'start'});byId('population-watch').focus({preventScroll:true});},'action secondary',icon('chart'));
  }
  function render(){
    const sim=game(),census=sim.finished&&!review;
    const turn=census?{year:7,season:'spring',phase:'Low',baseVoles:48.5}:review?sim.events.at(-1):sim.next;
    snapshots(sim,turn,census);
    const t=byId('decision-title'),c=byId('decision-copy'),k=byId('decision-kicker'),choices=byId('choices'),context=byId('context-action');
    choices.replaceChildren();context.replaceChildren();
    if(census)finish(sim,t,c,k,choices);else if(review)resolvedDecision(sim,turn,t,c,k,choices,context);else activeDecision(sim,turn,t,c,k,choices,context);
    byId('phase-note').textContent=census?'Six years complete · Spring census in year 7':(review?'Season '+(turn.index+1)+' recorded':'Season '+(turn.index+1)+' of 12')+' · '+turn.phase+' vole year';
    byId('reset').disabled=!actions.length;
    window.OwlPopulations.render(byId('population-graph'),sim,{review,census});
  }
  function showJournal(switcher,host,sim){
    switcher.replaceChildren();
    const options=[['territories','Occupied territories'],['breeding','Breeding pairs'],['voles','Field voles']];
    options.forEach(([key,name])=>{
      const b=button(switcher,name,()=>{
        selectedMetric=key;
        showJournal(switcher,host,sim);
        switcher.querySelector('[aria-pressed="true"]').focus();
      },'');
      b.setAttribute('aria-pressed',String(key===selectedMetric));
    });
    window.OwlJournal.render(host,sim,selectedMetric);
  }
  const panel=byId('panel'),body=byId('panel-body');
  let modalOpener;
  function openPanel(title,kicker){
    if(!panel.open)modalOpener=document.activeElement;
    byId('panel-title').textContent=title;byId('panel-kicker').textContent=kicker;
    body.replaceChildren();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
  }
  function closePanel(){if(panel.open)panel.close();}
  panel.addEventListener('close',()=>{if(modalOpener?.isConnected)modalOpener.focus({preventScroll:true});});
  byId('close-panel').addEventListener('click',closePanel);
  panel.addEventListener('click',e=>{
    if(e.target!==panel)return;
    const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();
  });
  const guides={
    play:'<h3>Keep the clearing hunting-friendly</h3><p>You look after 100 km² of woodland. Start with 30 territorial tawny owl pairs. Aim for 33 occupied territories at the final spring census.</p><ol><li><strong>Check the vole survey.</strong> Field voles live in rough grass. When voles are plentiful the owls already have a good food supply.</li><li><strong>Protect or pass.</strong> Spend one of your four credits to retain grassy vole habitat for this season, or save it for later.</li><li><strong>Watch what changes.</strong> Spring food affects how many pairs nest. Autumn food affects how many young owls survive to occupy a territory the following spring.</li></ol><p>After each decision, read down the Voles and owls chart for the same season. Compare that spring’s voles with its breeding owl pairs, then compare autumn prey with the number of occupied territories the following spring. The field notebook also records the exact counts.</p>',
    ecology:'<h3>A real Northumberland food web</h3><p>Field voles (<i>Microtus agrestis</i>) feed in grassy clearings in Kielder Forest. They are important prey for tawny owls (<i>Strix aluco</i>). Resident owls can hold a territory even in years when they skip breeding.</p><h3>The measured vole cycle</h3><p>These are mean densities per hectare of grassy habitat. The game plays the three phases twice.</p><table class="rules-table"><thead><tr><th>Phase</th><th>Spring</th><th>Autumn</th></tr></thead><tbody><tr><th>Low</th><td>48.5</td><td>78.7</td></tr><tr><th>Increasing</th><td>125.6</td><td>154.2</td></tr><tr><th>Decreasing</th><td>145.5</td><td>48.6</td></tr></tbody></table><p>In the Kielder study, territorial pairs ranged from 47 to 66 across 176 km², while the number of pairs attempting to breed ranged from 4 to 63. Spring vole density helped explain breeding probability.</p><details><summary>Game assumptions and equations</summary><p>A protected clearing represents access to the equivalent of 25 extra voles per hectare for one season. This is a hypothetical habitat effect. The prey sequence is supplied to the model, so owls respond to voles without changing their cycle.</p><p>For spring vole density V and territorial pairs T, expected breeding pairs B use the fitted Kielder relationship at a winter NAO index of zero.</p><p class="formula">B = T / [1 + exp(7.777 − 1.983 × ln V)]</p><p>Adult survival of 0.83, 2.4 fledglings per breeding pair, half female, and the following first-year survival rule are teaching assumptions. For autumn prey density A, juvenile survival J is 0.10 + 0.002 × (A − 50), bounded between 0.08 and 0.30. Surviving young females can take vacancies with mates available. The game includes 34 territories and excludes immigration.</p><p class="formula">Next spring’s T = min(34, 0.83 × T + 1.2 × B × J)</p><p>Owl counts are model expectations per 100 km². Decimals represent averages across equivalent woodlands. The animated animals illustrate the season.</p></details><h3>Read the field studies</h3><ul><li><a target="_blank" rel="noopener noreferrer" href="https://doi.org/10.1111/j.1365-2656.2009.01637.x">Millon, Petty &amp; Lambin (2010) · Vole cycles and owl breeding</a></li><li><a target="_blank" rel="noopener noreferrer" href="https://doi.org/10.1111/gcb.12546">Millon et al. (2014) · Prey density and owl demography</a></li><li><a target="_blank" rel="noopener noreferrer" href="https://doi.org/10.1111/j.1469-7998.1999.tb01045.x">Petty (1999) · Tawny owl diet in Kielder Forest</a></li></ul>',
  };
  function openGuide(tab){
    openPanel(tab==='play'?'How to play':'Field guide','Kielder Owls');
    const nav=document.createElement('div');nav.className='guide-nav';
    [['play','How to play'],['ecology','Field evidence']].forEach(([key,name])=>{
      const b=button(nav,name,()=>{openGuide(key);body.querySelector('[aria-pressed="true"]').focus();},'');
      b.setAttribute('aria-pressed',String(tab===key));
    });
    const content=document.createElement('div');content.innerHTML=guides[tab];body.append(nav,content);
    const go=document.createElement('div');go.className='choices';button(go,'Back to woodland',closePanel,'action primary');body.append(go);
  }
  document.querySelectorAll('[data-guide]').forEach(b=>b.addEventListener('click',()=>openGuide(b.dataset.guide)));
  byId('open-journal').addEventListener('click',()=>{
    openPanel('Field notebook','Season records');
    const p=document.createElement('p');p.textContent='Compare your woodland with the same vole cycle and no protected refuges.';
    const sw=document.createElement('div');sw.className='metric-switch';sw.style.marginTop='12px';sw.setAttribute('aria-label','Choose a graph');
    const graph=document.createElement('div');body.append(p,sw,graph);showJournal(sw,graph,game());
  });
  byId('reset').addEventListener('click',()=>{
    openPanel('Start a new woodland?','New game');
    const p=document.createElement('p');p.textContent='This clears your current decisions and restores all four habitat credits.';
    const group=document.createElement('div');group.className='choices';body.append(p,group);
    button(group,'Keep playing',closePanel,'action secondary');
    button(group,'Start again',()=>{closePanel();restart();},'action primary');
  });
  window.WoodlandScene.mount(byId('woodland'));
  render();
})();
