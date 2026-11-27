export function escapeHtml(value='') {
  return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

export function diagramLayout(architecture={}) {
  const nodes=Array.isArray(architecture.nodes)?architecture.nodes.slice(0,16):[];
  const edges=Array.isArray(architecture.edges)?architecture.edges.slice(0,24):[];
  const groups=new Map();
  nodes.forEach(node=>{const layer=Math.max(0,Math.min(4,Number(node.layer)||0));if(!groups.has(layer))groups.set(layer,[]);groups.get(layer).push({...node,layer})});
  const maxLayer=Math.max(0,...groups.keys()),width=Math.max(720,(maxLayer+1)*210+80);
  const maxCount=Math.max(1,...[...groups.values()].map(group=>group.length)),height=Math.max(220,90+maxCount*92);
  const positions=new Map();
  for(const [layer,items] of groups.entries())items.forEach((node,index)=>positions.set(node.id,{...node,x:35+layer*210,y:54+index*92,width:164,height:60}));
  return {width,height,groups,positions,edges};
}

export function buildArchitectureSvg(architecture={}) {
  const {width,height,groups,positions,edges}=diagramLayout(architecture);
  if(!positions.size)return '<svg viewBox="0 0 720 220" xmlns="http://www.w3.org/2000/svg"><text x="28" y="110" fill="#7b8791" font-family="Arial">No architecture diagram could be inferred from the indexed files.</text></svg>';
  const layerNames=['Client','Application','Services','Data','External'];
  const labels=[...groups.keys()].map(layer=>`<text x="${35+layer*210}" y="31" fill="#829188" font-family="Arial" font-size="10" letter-spacing="1">${layerNames[layer]||`Layer ${layer+1}`}</text>`).join('');
  const paths=edges.map(edge=>{const from=positions.get(edge.from),to=positions.get(edge.to);if(!from||!to)return '';const sx=from.x+from.width,sy=from.y+from.height/2,ex=to.x,ey=to.y+to.height/2,mx=(sx+ex)/2;return `<path d="M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ey}, ${ex} ${ey}" fill="none" stroke="#a8b9a2" stroke-width="1.5" marker-end="url(#arrow)"/><text x="${mx}" y="${(sy+ey)/2-5}" text-anchor="middle" fill="#7e8a83" font-family="Arial" font-size="9">${escapeHtml(edge.label||'')}</text>`}).join('');
  const boxes=[...positions.values()].map(node=>`<g><rect x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" rx="8" fill="#ffffff" stroke="#dfe7dd"/><text x="${node.x+12}" y="${node.y+22}" fill="#314239" font-family="Arial" font-size="12" font-weight="700">${escapeHtml(node.label)}</text><text x="${node.x+12}" y="${node.y+40}" fill="#78907b" font-family="Arial" font-size="9">${escapeHtml(node.path||node.kind||'component').slice(0,36)}</text></g>`).join('');
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Project architecture diagram" xmlns="http://www.w3.org/2000/svg"><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#94aa91"/></marker></defs>${labels}${paths}${boxes}</svg>`;
}

export function downloadReportHtml(report, projectTitle) {
  const components=(report.components||[]).map(item=>`<article><h3>${escapeHtml(item.name)}</h3><code>${escapeHtml(item.path)}</code><p>${escapeHtml(item.role)}</p></article>`).join('');
  const flow=(report.flow||[]).map(step=>`<li>${escapeHtml(step)}</li>`).join(''),focus=(report.reviewFocus||[]).map(item=>`<li>${escapeHtml(item)}</li>`).join('');
  const sources=(report.sources||[]).map(source=>`<li><code>${escapeHtml(source.path)}:L${source.startLine}-L${source.endLine}</code></li>`).join('');
  const html=`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(projectTitle)} — Project report</title><style>body{font:15px/1.6 Arial,sans-serif;color:#26382e;max-width:1000px;margin:45px auto;padding:0 24px}header{border-bottom:1px solid #e3e9e1;padding-bottom:18px}small,.meta{color:#819087}h1{font-size:30px;margin:5px 0}h2{font-size:18px;margin-top:35px}article{border:1px solid #e5ebe3;border-radius:8px;padding:14px;margin:9px 0}article h3{margin:0 0 4px}article p{margin-bottom:0}code{font:12px Consolas,monospace;color:#657d68}svg{width:100%;height:auto;background:#f8faf7;border:1px solid #e6ebe4;border-radius:8px;margin-top:10px}li{margin:7px 0}</style></head><body><header><small>FORGEFOLIO · PROJECT REVIEW</small><h1>${escapeHtml(projectTitle)}</h1><div class="meta">Generated ${escapeHtml(new Date(report.generatedAt||Date.now()).toLocaleString())}</div></header><h2>Project summary</h2><p>${escapeHtml(report.summary)}</p><h2>Architecture</h2>${buildArchitectureSvg(report.architecture)}<h2>Key components</h2>${components||'<p>No components identified.</p>'}<h2>Execution flow</h2><ol>${flow}</ol><h2>Teacher review focus</h2><ul>${focus}</ul><h2>Source references</h2><ul>${sources}</ul></body></html>`;
  const blob=new Blob([html],{type:'text/html'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`${String(projectTitle).replace(/[^a-z0-9_-]+/gi,'-').toLowerCase()}-project-report.html`;link.click();URL.revokeObjectURL(url);
}
