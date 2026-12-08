// Pending use_figma script for the v4 Cover (file 2dJvzfDY9FliGmGKwrJA20).
// Blocked by the Figma Starter plan's MCP call limit. Run once the limit resets.
// Adds: intro motion (sectors fan in, outlines ripple), a static hover-state preview frame,
// and a prototype flow starting point.
const W = await figma.getNodeByIdAsync("9:418");
const FL = v => ({type:"FLOAT", value:v}), VE = v => ({type:"VECTOR", value:{x:v, y:v}});
const instIds = ["9:465","9:489","9:511","9:530","9:547","9:568","9:590","9:613"];
const insts = await Promise.all(instIds.map(id => figma.getNodeByIdAsync(id)));
const mutated = [];
const TOTAL = 8;
insts.forEach((n, i) => {
  const t = 0.5 + i * 0.13;
  n.applyManualKeyframeTrack({type:"PROPERTY", name:"OPACITY"}, {keyframes:[{timelinePosition:t, value:FL(0)}, {timelinePosition:t + 0.45, value:FL(1), easing:{type:"EASE_OUT"}}]});
  const sk = [{timelinePosition:t, value:VE(0.82)}, {timelinePosition:t + 0.7, value:VE(1), easing:{type:"EASE_OUT_BACK"}}];
  for (const b of [3.4, 6.0]) { const s = b + i * 0.1; sk.push({timelinePosition:s, value:VE(1)}, {timelinePosition:s + 0.4, value:VE(1.035), easing:{type:"EASE_IN_AND_OUT"}}, {timelinePosition:s + 0.9, value:VE(1), easing:{type:"EASE_IN_AND_OUT"}}); }
  n.applyManualKeyframeTrack({type:"PROPERTY", name:"SCALE_XY"}, {keyframes: sk});
  n.applyManualKeyframeTrack({type:"PROPERTY", name:"ROTATION"}, {keyframes:[{timelinePosition:t, value:FL(-14)}, {timelinePosition:t + 0.7, value:FL(0), easing:{type:"EASE_OUT"}}]});
  mutated.push(n.id);
});
for (const p of W.findAll(n => n.name === "Hex / core" || n.name === "Hex / empty")) {
  const core = p.name === "Hex / core";
  const cx = p.x + p.width / 2 - 990, cy = p.y + p.height / 2 - 470; const d = Math.hypot(cx, cy) / 62;
  const t = core ? 0.1 : 1.4 + d * 0.06;
  p.applyManualKeyframeTrack({type:"PROPERTY", name:"OPACITY"}, {keyframes:[{timelinePosition:t, value:FL(0)}, {timelinePosition:t + 0.4, value:FL(1), easing:{type:"EASE_OUT"}}]});
  const sk = [{timelinePosition:t, value:VE(0)}, {timelinePosition:t + 0.5, value:VE(1), easing:{type:"EASE_OUT_BACK"}}];
  for (const b of [3.4, 6.0]) { const s = b + d * 0.08; sk.push({timelinePosition:s, value:VE(1)}, {timelinePosition:s + 0.35, value:VE(core ? 1.25 : 0.45), easing:{type:"EASE_IN_AND_OUT"}}, {timelinePosition:s + 0.8, value:VE(1), easing:{type:"EASE_OUT"}}); }
  p.applyManualKeyframeTrack({type:"PROPERTY", name:"SCALE_XY"}, {keyframes: sk});
  mutated.push(p.id);
}
for (const [name, t] of [["Wordmark",0.2],["Nav Pill",0.35],["Caption",1.6],["Hint Pill",1.8]]) {
  const n = W.findOne(x => x.name === name);
  n.applyManualKeyframeTrack({type:"PROPERTY", name:"OPACITY"}, {keyframes:[{timelinePosition:t, value:FL(0)}, {timelinePosition:t + 0.6, value:FL(1), easing:{type:"EASE_OUT"}}]});
  n.applyManualKeyframeTrack({type:"PROPERTY", name:"TRANSLATION_Y"}, {keyframes:[{timelinePosition:t, value:FL(10)}, {timelinePosition:t + 0.6, value:FL(0), easing:{type:"EASE_OUT"}}]});
  mutated.push(n.id);
}
const [tl] = insts[0].timelines; if (tl && tl.duration < TOTAL) insts[0].setTimelineDuration(tl.id, TOTAL);

const P = W.clone(); P.name = "01 Cover — Hover preview (Cumulus)"; P.x = W.x + 1440 + 120; P.y = W.y;
for (const n of P.findAll(() => true)) { if ("manualKeyframeTracks" in n && n.manualKeyframeTracks && Object.keys(n.manualKeyframeTracks).length) n.manualKeyframeTracks = {}; }
const pInst = P.findAll(n => n.type === "INSTANCE")[0];
const key = Object.keys(pInst.componentProperties).find(k => k.startsWith("State"));
pInst.setProperties({[key]:"Hover"});
figma.currentPage.flowStartingPoints = [{ nodeId: W.id, name: "Portfolio — Cover" }];
return { mutated: mutated.length, preview: P.id };
