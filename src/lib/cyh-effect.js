// @ts-nocheck -- the approved engine, kept as supplied (see below).
/*
 * The CYH Effect animation on the Theory of Change page (EffectBlock.astro).
 *
 * This is the engine the owner approved in the Section 4 handoff
 * (cyh-effect.js), unchanged in its camera, brush rendering, timing,
 * registration, colour matching and viewer. Do not tune it here: the
 * registration figures and panel coordinates are measured against the eight
 * supplied images, byte for byte, in src/assets/pages/theory-of-change-new/
 * cyh-effect/, and the timing was signed off.
 *
 * Adapted for the site in three ways only:
 *  1. Mounting: the original ran once on the first [data-effect-animation]
 *     in the document; here it is a function the block calls once for each
 *     section it renders.
 *  2. Words: the button labels, the time readout and the viewer's alt texts
 *     come from data attributes on the host (the site's `ui` strings in
 *     src/content/settings/site.yaml, and the block's own alt texts), so
 *     every visible string stays editable in one place.
 *  3. Nothing else. The hidden timing sliders stay in the markup because
 *     the engine reads them; showTimingControls stays false.
 */
/* Approved animation engine: keep timing, registration, brush masks, camera and modal behavior intact. Load after markup. */
export function mountEffect(host) {
  "use strict";
  const W = 2048, H = 1959, ratio = W/H;
  // Change these two values to adjust the production animation.
  const SETTINGS = { durationSeconds: 56, panSeconds: 50, zoomSeconds: 6, panFraction: 50/56, showTimingControls: false };
  if (!host) return;
  // The words, from the site's ui strings (adaptation 2 above).
  const words = JSON.parse(host.dataset.effectWords || "{}");
  const fill = (template,now,all) => template.replace("{now}",now).replace("{total}",all);
  const canvas = host.querySelector("canvas");
  const fallback = host.querySelector(".effect-static");
  const controls = host.querySelector(".effect-controls");
  const seek = host.querySelector("[data-seek]");
  const duration = host.querySelector("[data-duration]");
  const durationValue = host.querySelector("[data-duration-value]");
  const zoomDuration = host.querySelector("[data-zoom-duration]");
  const zoomDurationValue=host.querySelector("[data-zoom-duration-value]");
  const play = host.querySelector("[data-play]");
  const replay = host.querySelector("[data-replay]");
  const time = host.querySelector("[data-time]");
  const frameEl=host.querySelector(".effect-animation-frame");
  const expand=host.querySelector("[data-expand]");
  const dialog=host.querySelector("[data-effect-dialog]");
  const ctx = canvas.getContext("2d", { alpha:false });
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const makeCanvas = (w,h) => Object.assign(document.createElement("canvas"),{width:w,height:h});
  const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
  // Let the painted panels remain framed for longer. The continuous,
  // monotone camera curve drifts gently at the beginning, follows the
  // newly painted panels, then decelerates into the pullback.
  const cameraKnots=[[0,0],[.18,.045],[.30,.14],[.43,.31],[.57,.49],[.72,.69],[.86,.88],[1,1]];
  function easeCamera(x) {
    x=clamp(x);if(x===1)return 1;
    let i=0;while(i<cameraKnots.length-2&&x>cameraKnots[i+1][0])i++;
    const [a,y0]=cameraKnots[i],[b,y1]=cameraKnots[i+1],h=b-a,t=(x-a)/h;
    const slope=k=>k===0?.12:k===cameraKnots.length-1?0:(cameraKnots[k+1][1]-cameraKnots[k-1][1])/(cameraKnots[k+1][0]-cameraKnots[k-1][0]);
    const m0=slope(i),m1=slope(i+1);
    return (2*t*t*t-3*t*t+1)*y0+(t*t*t-2*t*t+t)*h*m0+(-2*t*t*t+3*t*t)*y1+(t*t*t-t*t)*h*m1;
  }
  const loadImage = src => new Promise((resolve,reject)=>{
    const im=new Image(); im.onload=()=>resolve(im); im.onerror=reject; im.src=src;
  });
  let strip, inkStrip, circle, shared, sharedRaw, layer, mask, progress=0, playing=false, started=false, raf=0, last=0, ready=false, visible=false;
  let total = SETTINGS.durationSeconds;
  // Registration is measured against the shared drawings. All positions below
  // are in the 2048 × 1959 circle's coordinate system.
  const reg = {x:1139.50124, y:699.75774, sx:.870245447, sy:.870838706};
  const firstX = reg.x-(422+362)*reg.sx;
  const stripW = (422+362+1064)*reg.sx;
  const stripH = 760*reg.sy;
  // The first three panels are relatively short. Frame them closely, then
  // widen gently for the tall right-hand branch without cutting off its art.
  const openingW=595, endingW=760, centerY=reg.y+stripH/2;
  // The opening trio is centered in the frame before the camera travels right.
  const begin={x:330,y:centerY-openingW/ratio/2,w:openingW};
  const end={x:W-endingW+4,y:centerY-endingW/ratio/2,w:endingW};
  function journeyWidth(q){return mix(openingW,endingW,smooth((q-.25)/.41));}
  const white = "#fff";

  // Generate transparent dark linework from the original drawing. The original
  // colors arrive a little after the pen marks; no illustration is redrawn.
  function inkLayer(source) {
    const c=makeCanvas(source.width,source.height), t=c.getContext("2d",{willReadFrequently:true});
    t.drawImage(source,0,0);
    const im=t.getImageData(0,0,c.width,c.height), d=im.data;
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2],lum=.23*r+.66*g+.11*b;
      const dark=clamp((232-lum)/130)*clamp((205-lum)/58);
      d[i]=32; d[i+1]=26; d[i+2]=27; d[i+3]=Math.round(255*dark);
    }
    t.putImageData(im,0,0); return c;
  }
  // Match the slide's richer coral reds while leaving paper white and neutrals
  // nearly unchanged. The matched image becomes the final static frame.
  function matchColor(source) {
    const c=makeCanvas(W,H), t=c.getContext("2d",{willReadFrequently:true});
    t.drawImage(source,0,0,W,H);
    const im=t.getImageData(0,0,W,H), d=im.data;
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2], red=Math.max(0,r-(g+b)/2);
      const tone = v => clamp(255-(255-v)*1.022,0,255);
      d[i]=tone(r+.27*red); d[i+1]=tone(g-.17*red); d[i+2]=tone(b-.12*red);
    }
    t.putImageData(im,0,0); return c;
  }
  // Fade the edge of the precisely registered right panel so its surrounding
  // white paper does not cut a visible rectangular seam into the circle.
  function featherShared(source) {
    const c=makeCanvas(source.width,source.height), t=c.getContext("2d");
    t.drawImage(source,0,0);
    t.globalCompositeOperation="destination-in";
    const w=c.width,h=c.height,f=34;
    const horizontal=t.createLinearGradient(0,0,w,0);
    horizontal.addColorStop(0,"transparent"); horizontal.addColorStop(f/w,"#000");
    horizontal.addColorStop(1-f/w,"#000"); horizontal.addColorStop(1,"transparent");
    t.fillStyle=horizontal;t.fillRect(0,0,w,h);
    const vertical=t.createLinearGradient(0,0,0,h);
    vertical.addColorStop(0,"transparent");vertical.addColorStop(f/h,"#000");
    vertical.addColorStop(1-f/h,"#000");vertical.addColorStop(1,"transparent");
    t.fillStyle=vertical;t.fillRect(0,0,w,h);
    return c;
  }
  // Each panel is an individual painted object. Trace its frame, sketch its
  // contents, then lay overlapping textured watercolor swipes over the ink.
  // Coordinates reference the unmodified, native PDF illustration panels.
  const regions=[
    {r:[92,90,243,169],a:.005,b:.137,o:[[133,122],[276,122],[276,224],[135,225],[133,122]]},
    {r:[90,257,246,185],a:.026,b:.16,classroom:"left",o:[[115,297],[302,295],[304,416],[115,417],[115,297]]},
    {r:[100,440,237,231],a:.050,b:.181,o:[[134,470],[259,468],[259,615],[135,614],[134,470]]},
    {r:[310,166,113,387],a:.13,b:.245,o:[[336,197],[414,197],[417,505],[337,506],[336,197]]},
    {r:[418,128,370,460],a:.205,b:.405,o:[[445,150],[770,146],[774,557],[449,566],[445,150]]},
    {r:[780,176,168,367],a:.35,b:.49,o:[[792,192],[884,193],[889,506],[806,508],[792,192]]},
    {r:[927,100,218,195],a:.40,b:.565,o:[[945,124],[1130,124],[1131,261],[948,268],[945,124]]},
    {r:[950,285,232,180],a:.44,b:.607,classroom:"right",o:[[970,326],[1170,322],[1167,452],[972,451],[970,326]]},
    {r:[924,454,162,218],a:.48,b:.636,o:[[944,472],[1069,471],[1070,646],[940,646],[944,472]]},
    {r:[1105,0,331,242],a:.51,b:.704,o:[[1120,17],[1415,23],[1418,220],[1131,225],[1120,17]]},
    {r:[1149,240,374,248],a:.58,b:.784,o:[[1167,256],[1507,259],[1513,470],[1177,474],[1167,256]]},
    {r:[1068,474,340,286],a:.64,b:.853,o:[[1080,503],[1383,499],[1389,730],[1087,739],[1080,503]]},
    {r:[1414,0,434,245],a:.69,b:.88},
    {r:[1510,243,338,242],a:.76,b:.942},
    {r:[1400,476,448,284],a:.80,b:.973},
    // Stray tiny arrowheads and watercolor along the very edges are revealed by
    // the last few full-coverage finishing strokes, outside the painted panels.
    {r:[0,0,422,760],a:.185,b:.248,finishing:true},
    {r:[422,0,362,760],a:.392,b:.453,finishing:true},
    {r:[784,0,1064,760],a:.967,b:.998,finishing:true}
  ];
  let paintMask, inkMask, paintLayer, lineLayer, brushTip, procQ=-1;
  const strokePath = (points,width) => {
    const segments=[];let length=0;
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[xx,yy]=points[i],d=Math.hypot(xx-x,yy-y);
      if(d>.001){segments.push({x,y,xx,yy,d,start:length});length+=d;}
    }
    return {segments,length,width};
  };
  function swipes(r,width,angle,seed){
    const [x,y,w,h]=r,co=Math.cos(angle),si=Math.sin(angle);
    const u=(xx,yy)=>xx*co+yy*si, v=(xx,yy)=>-xx*si+yy*co;
    const corners=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]];
    const us=corners.map(p=>u(...p)),vs=corners.map(p=>v(...p));
    const lo=Math.min(...us)-width*.42,hi=Math.max(...us)+width*.42;
    const vl=Math.min(...vs),vh=Math.max(...vs);
    const n=Math.max(1,Math.ceil((vh-vl)/(width*.56)));
    const paths=[];
    for(let i=0;i<=n;i++){
      const vv=mix(vl,vh,i/n), rev=(i+seed)%2;
      const coords=[];
      for(let j=0;j<=5;j++){
        const f=rev?1-j/5:j/5, uu=mix(lo,hi,f);
        const wiggle=(j===0||j===5?0:Math.sin(j*2.14+i*1.49+seed)*Math.min(width*.12,8));
        const tv=vv+wiggle;coords.push([uu*co-tv*si,uu*si+tv*co]);
      }
      paths.push(strokePath(coords,width));
    }
    return paths;
  }
  function classroomBrushes(g){
    const left=g.classroom==="left";
    if(left){
      g.lines=[
        strokePath([[220,328],[220,313],[269,311],[269,345],[220,345],[219,328]],22),
        strokePath([[232,318],[244,328],[254,336],[262,327],[219,342],[220,355]],27),
        strokePath([[106,377],[136,378],[160,376],[187,374],[215,376],[244,375],[276,376]],72),
        strokePath([[282,347],[309,346],[337,345]],29)
      ];
      g.washes=[
        strokePath([[72,354],[132,354],[192,357],[250,353],[300,356],[350,355]],166)
      ];
    } else {
      g.lines=[
        strokePath([[1099,352],[1100,335],[1148,335],[1148,370],[1100,369],[1099,352]],23),
        strokePath([[1110,344],[1122,352],[1130,361],[1140,354],[1098,365],[1096,383]],28),
        strokePath([[978,405],[1009,404],[1038,398],[1067,402],[1095,402],[1121,402],[1155,403]],78),
        strokePath([[910,382],[949,383],[974,384]],32)
      ];
      g.washes=[
        strokePath([[912,387],[967,382],[1024,385],[1082,389],[1139,386],[1206,387]],175)
      ];
    }
  }
  function prepBrushes(){
    brushTip=makeCanvas(128,128);
    const t=brushTip.getContext("2d");
    // A flat, slightly splayed bristle brush. The core is solid pigment; the
    // dry edges are hundreds of minute individual hairs, not a blurred edge.
    t.fillStyle="#000";
    t.beginPath();
    t.moveTo(19,19);t.quadraticCurveTo(37,11,103,23);
    t.quadraticCurveTo(116,63,103,108);t.quadraticCurveTo(45,116,17,106);
    t.quadraticCurveTo(8,63,19,19);t.fill();
    for(let i=0;i<116;i++){
      const y=6+i, edge=Math.abs(y-64)/64;
      const fuzz=.5+.5*Math.sin(i*2.917+1.17);
      const x0=9+12*edge+9*fuzz,x1=118-9*edge-13*(.5+.5*Math.cos(i*4.73));
      const alpha=clamp(1.09-edge*.63)*(i%9===0?.48:1);
      t.fillStyle="rgba(0,0,0,"+alpha+")";
      t.fillRect(x0,y,Math.max(4,x1-x0),1.35);
    }
    for(let i=0;i<regions.length;i++){
      const g=regions[i],r=g.r;
      if(g.finishing)continue;
      const inkW=Math.max(28,Math.min(58,Math.min(r[2],r[3])*.25));
      const fillW=Math.max(66,Math.min(142,Math.min(r[2],r[3])*.42));
      g.lines=swipes(r,inkW,(i%3===0?.18:i%3===1?1.35:-.33),i);
      g.washes=swipes(r,fillW,(i%3===0?-.24:i%3===1?.60:1.43),i+1);
      if(g.o)g.border=strokePath(g.o,32);
      if(g.classroom)classroomBrushes(g);
    }
    inkMask=makeCanvas(1848,760);paintMask=makeCanvas(1848,760);
    lineLayer=makeCanvas(1848,760);paintLayer=makeCanvas(1848,760);
  }
  function dab(t,x,y,theta,w){
    t.save();t.translate(x,y);t.rotate(theta);
    t.drawImage(brushTip,-w*.32,-w*.5,w*.64,w);t.restore();
  }
  function drawStroke(t,path,p,continuous=false,previous=0){
    if(p<=previous||p<=0)return;
    const limit=path.length*clamp(p), prior=path.length*clamp(previous), w=path.width;
    for(const seg of path.segments){
      if(seg.start>=limit)break;
      if(seg.start+seg.d<=prior)continue;
      const n=Math.min(seg.d,limit-seg.start), from=Math.max(0,prior-seg.start), theta=Math.atan2(seg.yy-seg.y,seg.xx-seg.x);
      const step=Math.max(1.5,w*(continuous?.075:.18));
      for(let d=Math.ceil(from/step)*step;d<n;d+=step){
        const f=d/seg.d, pinch=continuous?.985+.015*Math.sin((seg.start+d)*.041):.94+.06*Math.sin((seg.start+d)*.061);
        dab(t,mix(seg.x,seg.xx,f),mix(seg.y,seg.yy,f),theta,w*pinch);
      }
      const f=n/seg.d;dab(t,mix(seg.x,seg.xx,f),mix(seg.y,seg.yy,f),theta,w);
    }
  }
  function strokeSequence(t,paths,p,previous=0){
    const f=clamp(p)*paths.length, old=clamp(previous)*paths.length;
    for(let i=0;i<paths.length;i++)if(f>i)drawStroke(t,paths[i],clamp(f-i),false,clamp(old-i));else break;
  }
  function continuousSequence(t,paths,p,previous=0){
    const length=paths.reduce((n,path)=>n+path.length,0),distance=length*clamp(p),oldDistance=length*clamp(previous);
    let passed=0;
    for(const path of paths){
      const f=clamp((distance-passed)/path.length);
      if(f>0)drawStroke(t,path,f,true,clamp((oldDistance-passed)/path.length));else break;
      passed+=path.length;
    }
  }
  function maskPanel(t,g,p,mode,previous=0){
    const [x,y,w,h]=g.r;if(p<=0||p<=previous)return;
    t.save();t.beginPath();t.rect(x,y,w,h);t.clip();
    if(p>=1){t.fillStyle="#000";t.fillRect(x,y,w,h);t.restore();return;}
    if(g.finishing){ // finish previously dry pixels with one flat, bristled sweep
      const finish=strokePath([[x-70,y+h/2],[x+w+70,y+h/2]],h*1.15);
      drawStroke(t,finish,p,false,previous);
    } else if(mode==="ink"){
      const startDetail=g.border?.31:0;
      if(g.border)drawStroke(t,g.border,Math.min(1,p/.39),false,Math.min(1,previous/.39));
      if(g.classroom)continuousSequence(t,g.lines,(p-startDetail)/(1-startDetail),(previous-startDetail)/(1-startDetail));
      else strokeSequence(t,g.lines,(p-startDetail)/(1-startDetail),(previous-startDetail)/(1-startDetail));
    }else {
      if(g.classroom)continuousSequence(t,g.washes,p,previous);
      else strokeSequence(t,g.washes,p,previous);
    }
    t.restore();
  }
  function composite(output,source,m){
    const t=output.getContext("2d");
    t.globalCompositeOperation="source-over";t.clearRect(0,0,1848,760);t.drawImage(source,0,0);
    t.globalCompositeOperation="destination-in";t.drawImage(m,0,0);t.globalCompositeOperation="source-over";
  }
  function paintPanels(q){
    if(q>=.998){ctx.drawImage(strip,firstX,reg.y,stripW,stripH);return;}
    const it=inkMask.getContext("2d"), pt=paintMask.getContext("2d");
    // Accumulate brush masks while playing. Redraw once only on backward
    // seeks/replay, rather than repainting every earlier stroke every frame.
    if(q<procQ||procQ<0){
      it.clearRect(0,0,1848,760);pt.clearRect(0,0,1848,760);procQ=-1;
      for(const g of regions){g.oldInk=0;g.oldWash=0;}
    }
    if(q!==procQ){
      for(const g of regions){
        const p=clamp((q-g.a)/(g.b-g.a));if(p<=0)continue;
        if(g.finishing){maskPanel(pt,g,p,"wash",g.oldWash||0);g.oldWash=p;continue;}
        const i=clamp(p/.76),w=clamp((p-.42)/.58);
        maskPanel(it,g,i,"ink",g.oldInk||0);g.oldInk=i;
        maskPanel(pt,g,w,"wash",g.oldWash||0);g.oldWash=w;
      }
      composite(lineLayer,inkStrip,inkMask);composite(paintLayer,strip,paintMask);procQ=q;
    }
    ctx.drawImage(lineLayer,firstX,reg.y,stripW,stripH);
    ctx.drawImage(paintLayer,firstX,reg.y,stripW,stripH);
  }
  function frame(p) {
    if(!ready) return;
    const dpr=Math.min(devicePixelRatio||1,2.5);
    // Display at native resolution up to the available screen density.
    const width=Math.max(1, Math.round(canvas.clientWidth*dpr));
    const height=Math.max(1, Math.round(width/ratio));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle=white;ctx.fillRect(0,0,width,height);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    let v;
    if (p < SETTINGS.panFraction) {
      const q=clamp(p/SETTINGS.panFraction), pan=easeCamera(q);
      const w=journeyWidth(q);
      v={x:mix(begin.x,end.x,pan),y:centerY-w/ratio/2,w};
      const s=width/v.w;
      ctx.setTransform(s,0,0,s,-v.x*s,-v.y*s);
      paintPanels(q);
    } else {
      const q=clamp((p-SETTINGS.panFraction)/(1-SETTINGS.panFraction));
      // Smooth exponential pullback anchored to the right-hand drawing.
      const e=smooth(q);
      const w=endingW*Math.pow(W/endingW,e), f=(w-endingW)/(W-endingW);
      v={x:mix(end.x,0,f),y:mix(end.y,0,f),w};
      const s=width/v.w;
      ctx.setTransform(s,0,0,s,-v.x*s,-v.y*s);
      if(q>=1){ctx.drawImage(circle,0,0,W,H);}
      else {
        // The initial camera view is literally the last panel of the strip.
        // The registered circle is revealed behind it as the lens pulls back.
        ctx.globalAlpha=smooth(q/.27);
        ctx.drawImage(circle,0,0,W,H);
        ctx.globalAlpha=1-smooth((q-.08)/.74);
        ctx.drawImage(shared,reg.x,reg.y,1064*reg.sx,stripH);
        ctx.globalAlpha=1-smooth(q/.30);
        ctx.drawImage(sharedRaw,reg.x,reg.y,1064*reg.sx,stripH);
        ctx.globalAlpha=1;
      }
    }
    ctx.setTransform(1,0,0,1,0,0);
    seek.value=String(Math.round(p*1000));
    seek.setAttribute("aria-valuetext",fill(words.progressText,Math.round(p*total),total));
    time.textContent=fill(words.time,(p*total).toFixed(1),total);
    if(expand && frameEl){const done=p>=1;expand.hidden=!done;frameEl.classList.toggle("is-finished",done);}
  }
  function refresh(){frame(progress);play.textContent=playing?words.pause:progress>=1?words.playAgain:words.play;}
  function stopPlayback(){playing=false;cancelAnimationFrame(raf);last=0;}
  function pause(){stopPlayback();refresh();}
  function tick(now){
    if(!playing)return;
    if(last) progress=clamp(progress+(now-last)/(total*1000));
    last=now;frame(progress);
    if(progress>=1){pause();return;}
    raf=requestAnimationFrame(tick);
  }
  function start(fromBeginning=false){
    if(!ready)return;
    if(fromBeginning||progress>=1)progress=0;
    started=true;playing=true;last=0;cancelAnimationFrame(raf);refresh();raf=requestAnimationFrame(tick);
  }

  function setupExpansion(){
    if(!dialog||!expand||!frameEl)return;
    const image=dialog.querySelector("[data-enlarged-image]"),scroller=dialog.querySelector("[data-zoom-scroll]");
    const zoom=dialog.querySelector("[data-zoom]"),value=dialog.querySelector("[data-zoom-value]");
    const close=dialog.querySelector("[data-close]");
    const circleButton=dialog.querySelector("[data-view-circle]"),journeyButton=dialog.querySelector("[data-view-journey]");
    let active="circle",activeWidth=W,activeHeight=H;
    const cache={};
    function picture(which){
      if(!cache[which]){
        if(which==="circle"){
          cache.circle={src:circle.toDataURL("image/png"),w:W,h:H,alt:words.circleAlt};
        } else {
          // The entire original pitch-deck illustration, reconstructed from
          // its three native-resolution artwork assets without the slide text
          // or portraits. Only the blank left margin is trimmed.
          const art=makeCanvas(1760,760),t=art.getContext("2d");
          t.fillStyle="#fff";t.fillRect(0,0,1760,760);
          t.drawImage(strip,88,0,1760,760,0,0,1760,760);
          cache.journey={src:art.toDataURL("image/png"),w:1760,h:760,alt:words.journeyAlt};
        }
      }
      return cache[which];
    }
    function size(){
      const oldWidth=image.clientWidth||1,oldHeight=image.clientHeight||1;
      const x=(scroller.scrollLeft+scroller.clientWidth/2)/Math.max(scroller.scrollWidth,oldWidth);
      const y=(scroller.scrollTop+scroller.clientHeight/2)/Math.max(scroller.scrollHeight,oldHeight);
      const fit=Math.min(scroller.clientWidth-12,(scroller.clientHeight-12)*activeWidth/activeHeight,activeWidth);
      const factor=Number(zoom.value)/100;
      image.style.width=Math.max(1,fit*factor)+"px";image.style.height="auto";value.textContent=zoom.value+"%";
      if(factor>1){scroller.scrollLeft=Math.max(0,x*scroller.scrollWidth-scroller.clientWidth/2);scroller.scrollTop=Math.max(0,y*scroller.scrollHeight-scroller.clientHeight/2);}
      else {scroller.scrollLeft=0;scroller.scrollTop=0;}
    }
    function select(which){
      active=which;
      const next=picture(which);activeWidth=next.w;activeHeight=next.h;
      image.src=next.src;image.alt=next.alt;image.width=activeWidth;image.height=activeHeight;
      circleButton.setAttribute("aria-pressed",String(active==="circle"));
      journeyButton.setAttribute("aria-pressed",String(active==="journey"));
      zoom.value="100";scroller.scrollLeft=0;scroller.scrollTop=0;
      if(dialog.open){size();requestAnimationFrame(size);}
    }
    function open(){
      if(progress<1||dialog.open)return;
      select("circle");dialog.showModal();size();requestAnimationFrame(size);
    }
    expand.addEventListener("click",e=>{e.stopPropagation();open();});
    frameEl.addEventListener("click",()=>{if(progress>=1)open();});
    circleButton.addEventListener("click",()=>select("circle"));
    journeyButton.addEventListener("click",()=>select("journey"));
    close.addEventListener("click",()=>dialog.close());
    dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
    dialog.addEventListener("close",()=>{if(progress>=1)expand.focus();});
    zoom.addEventListener("input",size);
    new ResizeObserver(()=>{if(dialog.open)size();}).observe(scroller);
  }

  (async()=>{
    try {
      const [left,center,right,radial]=await Promise.all([
        loadImage(host.querySelector("[data-art-left]").src),
        loadImage(host.querySelector("[data-art-center]").src),
        loadImage(host.querySelector("[data-art-right]").src),
        loadImage(fallback.src)
      ]);
      strip=makeCanvas(1848,760);
      const t=strip.getContext("2d");t.fillStyle=white;t.fillRect(0,0,1848,760);
      t.drawImage(left,0,0);t.drawImage(center,422,0);t.drawImage(right,784,0);
      inkStrip=inkLayer(strip);prepBrushes();circle=matchColor(radial);shared=featherShared(right);sharedRaw=right;
      ready=true;canvas.hidden=false;fallback.hidden=true;controls.hidden=false;
      for(const el of host.querySelectorAll('[data-preview-timing]'))el.hidden=!SETTINGS.showTimingControls;
      duration.value=String(SETTINGS.panSeconds);durationValue.textContent=SETTINGS.panSeconds+" s";
      zoomDuration.value=String(SETTINGS.zoomSeconds);zoomDurationValue.textContent=SETTINGS.zoomSeconds+" s";setupExpansion();
      // Start once the visitor actually reaches the animation. Accessible
      // reduced-motion visitors get the complete circle, with manual play.
      progress=reduceMotion.matches?1:0;refresh();
      new ResizeObserver(()=>frame(progress)).observe(canvas);
      const obs=new IntersectionObserver(entries=>{
        for(const ent of entries){visible=ent.isIntersecting && ent.intersectionRatio>=.35;
          if(!started&&visible&&!reduceMotion.matches){start();obs.disconnect();}
        }
      },{threshold:.35});obs.observe(canvas);
      play.addEventListener("click",()=>playing?pause():start());
      replay.addEventListener("click",()=>start(true));
      // Pause on drag without rendering the old frame back into the slider.
      seek.addEventListener("pointerdown",()=>{
        stopPlayback();started=true;play.textContent=progress>=1?words.playAgain:words.play;
      });
      seek.addEventListener("input",()=>{
        const selected=clamp(Number(seek.value)/1000);
        stopPlayback();started=true;progress=selected;refresh();
      });
      function changeTiming(){
        const old=SETTINGS.panFraction;
        SETTINGS.panSeconds=Number(duration.value);SETTINGS.zoomSeconds=Number(zoomDuration.value);
        total=SETTINGS.durationSeconds=SETTINGS.panSeconds+SETTINGS.zoomSeconds;
        SETTINGS.panFraction=SETTINGS.panSeconds/total;
        progress=progress<old?progress/old*SETTINGS.panFraction:
          SETTINGS.panFraction+(progress-old)/(1-old)*(1-SETTINGS.panFraction);
        durationValue.textContent=SETTINGS.panSeconds+" s";
        zoomDurationValue.textContent=SETTINGS.zoomSeconds+" s";last=0;refresh();
      }
      duration.addEventListener("input",changeTiming);
      zoomDuration.addEventListener("input",changeTiming);
      window.CYHEffectPreview={seek:p=>{pause();started=true;progress=clamp(p);refresh();},play:start,pause,settings:SETTINGS};
    } catch(err){console.error("CYH effect animation could not initialize",err);fallback.hidden=false;canvas.hidden=true;}
  })();
}
