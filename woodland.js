/* The clearing. Original low-resolution artwork drawn directly onto a pixel grid. */
(() => {
  "use strict";

  const HEIGHT = 152;
  const palettes = {
    spring: {
      sky: ['#839f9f','#9cb2a8','#b7c2ac','#d1cdae','#e8d7b1','#f3dfb6'],
      cloud: '#f3ddb1', cloudShade: '#cad0b6', sun: '#fff0ba', sunLine: '#f8e4b8',
      land: ['#a4b3a3','#859e90','#668d80','#4b796e'],
      needles: ['#4c776b','#355f55','#274f48'], treeLight: '#749277',
      grass: ['#a8b381','#a1ad70','#8a9e6b','#607e56','#45694e','#344f41'],
      light: '#c0c28c', straw: '#cca875', flower: '#e6d4a1', refuge: '#879d53',
      bark: '#4f5647', barkLight: '#938668', barkShade: '#38463c',
      rock: '#879791', rockLight: '#aab8a5', rockDark: '#697d77'
    },
    autumn: {
      sky: ['#a296a6','#bc9ca4','#d7aa9e','#eab99e','#efcba8','#f7d8ad'],
      cloud: '#f6d5ad', cloudShade: '#d6b6a3', sun: '#ffe8ab', sunLine: '#f6d5ac',
      land: ['#b2abb0','#98969b','#777f87','#676e75'],
      needles: ['#617266','#485e55','#394c48'], treeLight: '#8d9274',
      grass: ['#c8b183','#beaa79','#ae956a','#967f58','#786e4e','#535b47'],
      light: '#d7bd87', straw: '#cda76e', flower: '#b9909a', refuge: '#a89157',
      bark: '#5c524a', barkLight: '#a1876a', barkShade: '#403f3c',
      rock: '#978f88', rockLight: '#b5a99b', rockDark: '#756e6c'
    },
  };

  function seeded(seed) {
    let state = seed | 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) | 0;
      return (state >>> 0) / 4294967296;
    };
  }

  function block(ctx, colour, x, y, w, h = 1) {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Scanline shapes retain their pixel edges at any browser zoom level.
  function shape(ctx, points, colour) {
    const vertices = points.map(([x, y]) => [Math.round(x), Math.round(y)]);
    const ys = vertices.map(v => v[1]);
    const minY = Math.max(0, Math.min(...ys));
    const maxY = Math.min(HEIGHT - 1, Math.max(...ys));
    ctx.fillStyle = colour;
    for (let y = minY; y <= maxY; y++) {
      const edges = [];
      const centre = y + 0.5;
      for (let a = 0, b = vertices.length - 1; a < vertices.length; b = a++) {
        const [ax, ay] = vertices[a];
        const [bx, by] = vertices[b];
        if ((ay > centre) === (by > centre)) continue;
        edges.push(ax + (centre - ay) * (bx - ax) / (by - ay));
      }
      edges.sort((a, b) => a - b);
      for (let i = 0; i + 1 < edges.length; i += 2) {
        const x = Math.round(edges[i]);
        const width = Math.round(edges[i + 1]) - x;
        if (width > 0) ctx.fillRect(x, y, width, 1);
      }
    }
  }

  function disc(ctx, x, y, radius, colour) {
    for (let dy = -radius; dy <= radius; dy++) {
      const dx = Math.round(Math.sqrt(radius * radius - dy * dy));
      block(ctx, colour, x - dx, y + dy, dx * 2 + 1);
    }
  }

  function branchLine(ctx, x, y, endX, endY, thickness, colour) {
    const points = Math.max(1, Math.ceil(Math.max(Math.abs(x - endX), Math.abs(y - endY))));
    for (let step = 0; step <= points; step++) {
      const t = step / points;
      block(ctx, colour, x + (endX - x) * t, y + (endY - y) * t, thickness, thickness);
    }
  }

  function sky(ctx, w, p) {
    const colours = p.sky;
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    // Close, flat colour bands evoke a dusky sky on a limited colour palette.
    for (let y = 0; y < 89; y += 2) {
      const t = Math.min(0.9999, y / 80) * (colours.length - 1);
      const i = Math.floor(t);
      const a = rgb(colours[i]), b = rgb(colours[i + 1]);
      const shade = a.map((v, j) => Math.round(v + (b[j] - v) * (t - i)));
      block(ctx, 'rgb(' + shade.join(',') + ')', 0, y, w, 2);
    }
    const sx = Math.round(w * .34);
    const sy = 38;
    disc(ctx, sx, sy, 13, p.sun);
    // Wisps sit at different heights, a little darker under the rising sun.
    const clouds = [[.06,23, .08],[.15,35,.12],[.28,44,.1],[.46,20,.13],[.54,41,.055],[.67,31,.095],[.89,19,.13],[.96,48,.10]];
    clouds.forEach(([fx, y, fraction], i) => {
      const x = Math.round(w * fx), l = Math.round(w * fraction);
      const tint = i % 3 === 0 ? p.cloudShade : p.cloud;
      block(ctx, tint, x, y, l, 1);
      block(ctx, tint, x + l * .26, y - 1, l * .54);
      if (i % 2 === 0) block(ctx, tint, x + l * .43, y - 2, l * .23);
      if (i === 2) block(ctx, p.sunLine, x - 5, y + 2, l * .6);
    });
  }

  function hills(ctx,w,p) {
    const contours = [
      [[0,52],[.07,46],[.12,46],[.19,54],[.24,52],[.30,49],[.36,53],[.41,56],[.50,52],[.59,41],[.66,36],[.72,42],[.78,39],[.90,49],[1,45]],
      [[0,62],[.08,56],[.14,49],[.19,52],[.25,58],[.33,65],[.39,63],[.45,65],[.52,60],[.58,55],[.65,53],[.71,58],[.77,60],[.85,52],[.93,46],[1,46]],
      [[0,69],[.08,65],[.14,67],[.23,73],[.31,78],[.39,72],[.48,71],[.57,64],[.65,64],[.72,68],[.79,67],[.86,63],[.94,64],[1,60]]
    ];
    function at(contour, fx) {
      let n = 1;
      while(n < contour.length - 1 && contour[n][0] < fx) n++;
      const [a,y1] = contour[n-1], [b,y2] = contour[n];
      return y1 + (fx-a) / (b-a) * (y2-y1);
    }
    contours.forEach((line,layer) => {
      const rand = seeded(41 + layer);
      const profile = [];
      for(let x = 0; x <= w + 3; x += 3) profile.push([x, at(line, Math.min(x / w,1)) + rand()*1.8]);
      shape(ctx,[...profile,[w+3,105],[0,105]],p.land[layer]);
      if (layer < 1) return;
      for(let x = 0; x < w; x+=1+Math.floor(rand()*3)) {
        const y = at(line,x/w) + 2;
        const h = layer + 1 + Math.floor(rand() * (layer + 2));
        block(ctx,p.land[layer],x,y-h,1,h);
        block(ctx,p.land[layer],x-1,y-h+2,3,Math.max(1,h-2));
      }
    });
    // Distinct folded ground and a strip of light between plantations.
    shape(ctx,[[0,79],[w*.12,73],[w*.24,81],[w*.38,84],[w*.53,78],[w*.63,74],[w*.78,76],[w*.93,69],[w,70],[w,98],[0,98]],p.land[3]);
    shape(ctx,[[w*.15,82],[w*.33,81],[w*.42,78],[w*.51,76],[w*.62,75],[w*.56,79],[w*.43,83],[w*.48,85],[w*.34,87],[w*.23,85]],p.land[1]);
    shape(ctx,[[w*.29,83],[w*.46,81],[w*.42,83],[w*.36,84]],p.land[0]);
  }

  function pine(ctx, x, y, h, width, colour, light, seed) {
    const rand = seeded(seed);
    const wh = width / 2;
    const tip = y - h;
    const lean = (rand()-.5)*h*.065;
    const at = t => x + lean * (1 - t);
    block(ctx,colour,x-1,tip+1,2,h);
    // Spruces have an irregular layered skirt, rising from a fine leader.
    const edges = [[at(0),tip]];
    const right = [], left = [];
    for (let j=1;j<=6;j++) {
      const t=j/7.3;
      const breadth = wh * (0.13 + .94 * t) * (.90 + rand()*.18);
      const yy = tip+h*t;
      left.push([at(t)-breadth*.38, yy-h*.076],[at(t)-breadth,yy+rand()*2],[at(t)-breadth*.38,yy-h*.013]);
      right.push([at(t)+breadth*.36,yy-h*.08],[at(t)+breadth*(.96+rand()*.12),yy+rand()*2],[at(t)+breadth*.34,yy-h*.015]);
    }
    edges.push(...left,[x,tip+h*.88], ...right.reverse());
    shape(ctx,edges,colour);
    if (light && h>25) {
      for (let j=2;j<=5;j++) {
        const t = j/7.3, y0 = tip+t*h, w0 = t*wh;
        shape(ctx,[[at(t)-.4,y0-h*.09],[at(t)-w0*.88,y0],[at(t)-w0*.41,y0-1],[at(t)-.4,y0-2]],light);
      }
    }
  }

  function ground(ctx,w,p) {
    shape(ctx,[[0,89],[w*.07,85],[w*.14,88],[w*.27,90],[w*.38,88],[w*.51,87],[w*.68,80],[w*.80,79],[w,83],[w,152],[0,152]],p.grass[0]);
    shape(ctx,[[0,96],[w*.15,92],[w*.25,95],[w*.36,94],[w*.47,90],[w*.58,90],[w*.69,84],[w*.78,86],[w*.9,80],[w,80],[w,152],[0,152]],p.grass[1]);
    // A softly broken glade sweeps from the left mid-ground into the foreground.
    shape(ctx,[[0,101],[w*.12,98],[w*.26,101],[w*.38,98],[w*.24,106],[w*.15,113],[w*.2,116],[w*.32,117],[w*.44,114],[w*.59,103],[w*.74,97],[w*.85,95],[w,97],[w,152],[0,152]],p.grass[2]);
    shape(ctx,[[0,108],[w*.09,104],[w*.17,106],[w*.24,104],[w*.18,109],[w*.07,112],[0,115]],p.grass[0]);
    shape(ctx,[[w*.07,126],[w*.22,122],[w*.38,125],[w*.49,116],[w*.66,113],[w*.77,106],[w*.90,107],[w,97],[w,152],[0,152],[0,126]],p.grass[3]);
    shape(ctx,[[0,140],[w*.08,136],[w*.18,138],[w*.30,133],[w*.40,137],[w*.49,132],[w*.63,134],[w*.80,129],[w*.94,123],[w,121],[w,152],[0,152]],p.grass[4]);
    const r = seeded(72);
    // Long patches group the grass texture into patches rather than optical noise.
    for(let i=0;i<Math.round(w*.32);i++) {
      const x=r()*w, y=89+r()*52;
      const l=1+r()*(y<103?6:7);
      const c=y<98?p.grass[0]:y<116?p.grass[2]:p.grass[3];
      block(ctx, c, x,y,l,1);
      if(i%5===0) block(ctx,p.grass[y<114?1:4],x-1,y+1,l*.55,1);
    }
  }

  function grass(ctx, x, y, height, p, seed, bloom, dark) {
    const r = seeded(seed);
    const c = dark ? p.grass[5] : p.grass[3];
    // A tussock is built from a few tapered blades and a common shaded root.
    const n=3+Math.floor(r()*3);
    for(let i=0;i<n;i++) {
      const h=height*(.48+r()*.52);
      const offset=(i/(n-1)-.5)*height*.83;
      shape(ctx,[[x+offset*.43-1,y],[x+offset*.75,y-h*.42],[x+offset*1.65,y-h],[x+offset*.66+1,y-h*.35],[x+offset*.3+2,y]],i%2===0?c:p.grass[dark?4:2]);
      if (bloom && i%2===0) {
        block(ctx,p.straw,x+offset*1.65,y-h-1,1,2);
        block(ctx,p.flower,x+offset*1.65-1,y-h-2,2,1);
      }
    }
  }

  function stone(ctx,x,y,s,p) {
    const parts = arr => arr.map(([a,b])=>[x+a*s,y+b*s]);
    shape(ctx,parts([[-7,0],[-5,-3],[-2,-4],[2,-4],[5,-2],[7,0],[5,1],[-6,1]]),p.rockDark);
    shape(ctx,parts([[-6,-1],[-3,-4],[1,-4],[4,-2],[3,-1]]),p.rock);
    block(ctx,p.rockLight,x-s*2,y-s*3,3*s,s);
  }

  function forest(ctx,w,p) {
    const r=seeded(145);
    shape(ctx,[[0,82],[w*.08,79],[w*.19,83],[w*.31,84],[w*.38,82],[w*.46,84],[w*.51,81],[w*.58,83],[w*.69,76],[w*.76,78],[w*.86,76],[w,74],[w,94],[0,94]],p.land[3]);
    for(let x=-2; x<w+8;) {
      const edge=Math.abs(x/w-.36);
      const h=6+edge*11+r()*8;
      const base=86+Math.cos(x/w*8)*2;
      pine(ctx,x,base,h,h*(.36+r()*.1),p.land[3],null,Math.floor(r()*100000));
      x+=2+r()*4;
    }
    ground(ctx,w,p);
    // Darker conifers frame the glade. The centre stays open to show the animals.
    [[-.005,99,61],[.035,95,46],[.067,92,28],[.10,89,23],[.125,88,18],
     [.57,84,19],[.596,83,22],[.62,83,30],[.647,84,24],
     [.83,88,28],[.85,87,34],[.89,88,36],[.93,92,48],[.976,96,58],[1.01,99,76]].forEach(([x,y,h],i)=>{
       const k=i<2||i>12?1:0;
       pine(ctx,x*w,y,h,h*.45,p.needles[k],k?p.needles[0]:null,120+i);
     });
    [[-.01,112,81],[.025,106,48],[.958,104,47],[.985,105,68],[1.01,111,84]].forEach(([x,y,h],i)=>{
      pine(ctx,x*w,y,h,h*.46,p.needles[2],p.needles[1],750+i);
    });
    // Fine horizontal bands describe furrows in the glade; only some catch the light.
    [[.13,96,15],[.195,96,6],[.23,99,17],[.40,105,11],[.48,102,16],[.58,99,8],[.735,89,13],
     [.16,115,9],[.25,111,11],[.68,112,11],[.81,104,15]].forEach(([x,y,l],i)=>{
      block(ctx,i%3===0?p.light:p.grass[0],x*w,y,l,1);
      if(i%4===0)block(ctx,p.grass[0],x*w+l+3,y-1,4);
    });
    // Low bracken and stone groups interrupt the woodland floor.
    [[.045,119,1.2],[.074,119,.7],[.52,102,.73],[.548,102,.38],[.861,121,1.35],[.91,121,.8]].forEach(([x,y,s])=>stone(ctx,w*x,y,s,p));
    for(let i=0;i<Math.round(w*.075);i++){
      const x=r()*w,y=97+r()*48;
      grass(ctx,x,y,1.5+(y-96)*.13+r()*2,p,i*53,y>119&&i%5===0,false);
    }
  }

  function snag(ctx,w,p) {
    const x=Math.round(w*.67);
    // A broken trunk and its horizontal limb create a clear perch at eye level.
    const pts=arr=>arr.map(([a,b])=>[x+a,b]);
    shape(ctx,pts([[-13,128],[-7,124],[-5,106],[-3,93],[-7,83],[-10,75],[-16,73],[-19,69],[-25,64],[-24,62],[-16,67],[-14,65],[-13,67],[-11,69],[-6,70],[-3,75],[-3,68],[0,57],[2,60],[4,67],[6,66],[5,78],[7,83],[14,77],[19,74],[23,69],[28,64],[29,65],[25,71],[22,76],[15,81],[9,86],[6,92],[4,108],[5,120],[10,124],[11,126],[3,125],[1,127],[-3,126],[-7,128]]),p.barkShade);
    shape(ctx,pts([[-9,126],[-5,120],[-4,106],[-1,92],[-5,82],[-10,74],[-16,70],[-18,67],[-10,71],[-5,73],[-1,78],[-2,72],[0,65],[0,58],[2,61],[3,68],[2,80],[4,88],[4,96],[1,109],[1,119],[3,124],[-2,125]]),p.bark);
    shape(ctx,pts([[-8,124],[-4,118],[-3,103],[0,92],[-2,82],[0,83],[2,92],[0,104],[-1,109],[-1,120],[-4,123]]),p.barkLight);
    branchLine(ctx,x-22,64,x-15,69,1,p.barkLight);
    branchLine(ctx,x+11,80,x+21,74,1,p.barkLight);
    for(let y=84;y<123;y+=6){
      block(ctx,p.barkShade,x+(y>102?-3:0),y,2,2);
    }
    grass(ctx,x-9,129,6,p,29,false,true);
    grass(ctx,x+6,126,5,p,51,false,false);
    return {x:x-14,y:67};
  }

  function refuge(ctx,w,p) {
    const cx = Math.round(w*.34);
    let random = seeded(781);
    const span = Math.min(84,w*.27);
    for (let i=0;i<50;i++) {
      const x=cx+(random()-.5)*span;
      const y=114+random()*10;
      const h=4+random()*8;
      grass(ctx,x,y,h,p,i*37,true,false);
      if(i%7===0) block(ctx,p.refuge,x-2,y-2,4,1);
    }
  }

  // Character sheet. Dots are transparent and neither brow is extended into ear tufts.
  const faceHalf = [
    '........dddd','.....dddbhbh','....dbbhhhbh','...dbbqhjqhh',
    '..dbjccqqhhh','.dbjcccqqjjh','.dqccjjjccjh','dbqcjkookcjh',
    'dbqcjoooocjh','dbqccwoookjh','dbqcckoookjh','dbjqcckkccjh',
    '.dbjcccccjqb','.dbbjcccjhqb','..dbbjjjhqqb','...dbbbhqqqh',
    '.....dbbhhqh','.......ddbbh'
  ];
  const face=faceHalf.map(row=>row+[...row].reverse().join(''));
  const owlColours={d:'#483c37',b:'#775640',h:'#a17b54',q:'#bb9364',c:'#ddbd88',j:'#ad855c',k:'#735941',o:'#322f2d',w:'#fae7b5',z:'#d6a572'};
  function sprite(ctx,data,colours,x,y,mirror=false) {
    const w = data.reduce((max,row)=>Math.max(max,row.length),0);
    for(let j=0;j<data.length;j++){
      const row=data[j];
      for(let i=0;i<row.length;i++){
        const key=row[i];
        if(key!=='.' && colours[key])block(ctx,colours[key],x+(mirror?w-i-1:i),y+j,1);
      }
    }
  }

  function owl(ctx,perch,frame) {
    const x=perch.x-10,y=perch.y-30;
    const pts=a=>a.map(([i,j])=>[x+i,y+j]);
    shape(ctx,pts([[4,12],[15,12],[19,15],[21,22],[20,28],[23,34],[20,34],[17,32],[15,34],[12,30],[7,29],[4,25],[2,19]]),'#483c37');
    shape(ctx,pts([[5,12],[15,14],[19,17],[20,23],[18,28],[20,32],[17,30],[13,29],[8,28],[4,24],[3,18]]),'#9d7854');
    shape(ctx,pts([[5,15],[13,15],[14,21],[12,27],[9,28],[6,26],[4,22]]),'#c09a6d');
    for(const [i,j] of [[6,17],[9,18],[12,18],[7,20],[10,21],[5,22],[8,23],[11,24],[9,26]]){
      block(ctx,'#835f47',x+i,y+j,1,2);
      block(ctx,'#dec096',x+i+1,y+j,1,1);
    }
    const wingT=frame%256;
    const lift=wingT>=227 && wingT<234?1:0;
    shape(ctx,pts([[14,14-lift],[17,14-lift],[20,17-lift],[21,22],[19,29],[18,31],[16,28],[14,24],[12,18]]),'#775640');
    for(const [i,j,width] of [[15,16,3],[14,19,3],[17,18,2],[15,22,3],[17,25,3],[18,28,2]]){
      block(ctx,'#b68b61',x+i,y+j-lift,width);
      block(ctx,'#654e3e',x+i,y+j+1-lift,width-1);
    }
    sprite(ctx,face,owlColours,x-2,y-3);
    // A dark upper beak separates the facial discs, tapering to a horn-coloured tip.
    block(ctx,'#77593f',x+9,y+6,2,3);
    block(ctx,'#554438',x+9,y+9,2,2);
    block(ctx,'#b99460',x+10,y+10,1,2);
    // Lids close for two frames each cycle.
    if(frame%49<2 && frame>1){
      block(ctx,'#af855d',x+3,y+5,5,3); block(ctx,'#71533e',x+3,y+7,5,1);
      block(ctx,'#af855d',x+12,y+5,5,3); block(ctx,'#71533e',x+12,y+7,5,1);
    }
    for(const dx of [5,8,12,15]){
      block(ctx,'#b89a6d',x+dx,y+28,2,2);
      block(ctx,'#544237',x+dx+1,y+30,1);
    }
  }

  const voleShape=[
    '.......de...','....ddbvbd..','..dbbbhhebb.',
    '.dbhhhhhobed','ddbbbhhbbb..','..ddfddff...'
  ];
  const voleColours={d:'#504638',b:'#836b51',h:'#a18a67',e:'#b09973',v:'#806953',o:'#2d302b',f:'#69563f'};
  function vole(ctx,x,y,frame,facing,p){
    block(ctx,p.grass[3],x-1,y+5,13,1);
    block(ctx,voleColours.d,x+(facing?10:-3),y+3,4);
    sprite(ctx,voleShape,voleColours,x,y,facing);
    if(frame%5===0)block(ctx,voleColours.f,x+(facing?5:7),y+6,2);
  }

  function edge(ctx,w,p) {
    const r=seeded(882);
    // A few legible, arching bracken fronds anchor the front of the glade.
    const frond=(x,y,span,height)=>{
      const dir=Math.sign(span);
      let px=x,py=y;
      for(let i=1;i<=7;i++){
        const t=i/7, nx=x+span*t, ny=y-height*Math.sin(t*1.95);
        branchLine(ctx,px,py,nx,ny,1,p.grass[5]);
        const size=(1-t)*5+1;
        branchLine(ctx,nx,ny,nx-size*dir,ny-size,1,p.grass[5]);
        branchLine(ctx,nx,ny,nx+size*.6*dir,ny-size*.55,1,p.grass[5]);
        px=nx;py=ny;
      }
    };
    [[.046,-12,16],[.046,13,20],[.046,20,12],[.9,-15,15],[.9,11,21],[.9,19,14],[.978,-14,19],
     [.12,-9,10],[.12,13,12]].forEach(([x,s,h])=>frond(x*w,150,s,h));
    for(let i=0;i<Math.round(w*.15);i++) {
      const x=r()*w, y=143+r()*12;
      const h=5+Math.pow(Math.abs(x/w-.48)*1.7,2)*11+r()*4;
      grass(ctx,x,y,h,p,Math.floor(r()*10000),i%8===0,true);
    }
  }

  let display, backdrop, overlay, perch;
  let width=0, frame=0, lastDraw=0, handle=0, resizeObserver, motion, motionListener, visibilityListener;
  let state={season:'spring',phase:'Low',year:1,protected:false,resolved:false,finished:false};
  const makeSurface = () => document.createElement('canvas');
  function rebuild() {
    if(!display) return;
    const bounds = display.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    width=Math.max(150,Math.min(1280,Math.round(HEIGHT*bounds.width/bounds.height)));
    for(const surface of [display,backdrop,overlay]){
      surface.width=width;
      surface.height=HEIGHT;
    }
    const p=palettes[state.season] || palettes.spring;
    const bg=backdrop.getContext('2d');
    sky(bg,width,p);hills(bg,width,p);forest(bg,width,p);
    if(state.protected)refuge(bg,width,p);
    perch=snag(bg,width,p);
    edge(overlay.getContext('2d'),width,p);
    paint();
  }
  function paint() {
    if(!display || !perch)return;
    const ctx=display.getContext('2d'),p=palettes[state.season] || palettes.spring;
    ctx.imageSmoothingEnabled=false;
    ctx.clearRect(0,0,width,HEIGHT);
    ctx.drawImage(backdrop,0,0);
    const density = Number(state.voleDensity);
    const n=Number.isFinite(density)?Math.max(1,Math.min(5,Math.round(density/35))):({'Low':2,'Increasing':4,'Decreasing':3}[state.phase]||2);
    const homes = [[.36,113],[.48,126],[.20,119],[.76,114],[.55,99]];
    homes.slice(0,n).forEach(([fx,y],i)=>{
      const step=(frame+i*19)%85;
      // Short scurries are interspersed with pauses to look or feed.
      const walk=step<20?step:step<44?20:step<65?64-step:0;
      const x=Math.round(width*fx+walk*.43);
      vole(ctx,x,y+(step<20&&step%4===0?-1:0),frame+i,step>=44,p);
    });
    owl(ctx,perch,frame);
    ctx.drawImage(overlay,0,0);
  }
  function advance(time) {
    if(!display || motion?.matches || document.hidden){handle=0;return;}
    if(time-lastDraw>=135){
      frame++;paint();lastDraw=time;
    }
    handle=requestAnimationFrame(advance);
  }
  function syncMotion() {
    cancelAnimationFrame(handle);handle=0;
    if(!motion?.matches && !document.hidden) handle=requestAnimationFrame(advance);
    else paint();
  }
  function mount(canvas) {
    if (!canvas || typeof canvas.getContext!=='function') return;
    resizeObserver?.disconnect();
    if(motion && motionListener) motion.removeEventListener?.('change',motionListener);
    if(visibilityListener)document.removeEventListener('visibilitychange',visibilityListener);
    cancelAnimationFrame(handle);
    display=canvas;
    display.style.imageRendering='pixelated';
    backdrop=makeSurface();overlay=makeSurface();frame=0;
    motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    motionListener=syncMotion;motion?.addEventListener?.('change',motionListener);
    visibilityListener=syncMotion;document.addEventListener('visibilitychange',visibilityListener);
    if(typeof ResizeObserver!=='undefined') {
      resizeObserver=new ResizeObserver(entries=>{
        const bounds=entries[0]?.contentRect;
        if(bounds?.height && Math.abs(width - Math.round(HEIGHT*bounds.width/bounds.height))>0)rebuild();
      });
      resizeObserver.observe(display);
    }
    rebuild();syncMotion();
  }
  function update(options={}) {
    const next={...state,...options};
    const newScene=state.season!==next.season||state.protected!==next.protected;
    state=next;
    if (display) {
      if(newScene || !perch)rebuild();
      else paint();
    }
  }
  window.WoodlandScene={mount,update};
})();
