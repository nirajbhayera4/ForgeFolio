import { diagramLayout } from './reportFormat.js';
const layers=['Client','Application','Services','Data','External'];

export default function ArchitectureDiagram({ architecture }) {
  const {width,height,groups,positions,edges}=diagramLayout(architecture);
  if(!positions.size)return <div className="architecture-empty">No architecture diagram could be inferred from the indexed source files.</div>;
  return <div className="architecture-scroll"><svg className="architecture-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Project architecture diagram"><defs><marker id="report-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#94aa91"/></marker></defs>
    {[...groups.keys()].map(layer=><text key={`layer-${layer}`} x={35+layer*210} y="31" className="architecture-layer">{layers[layer]||`Layer ${layer+1}`}</text>)}
    {edges.map((edge,index)=>{const from=positions.get(edge.from),to=positions.get(edge.to);if(!from||!to)return null;const sx=from.x+from.width,sy=from.y+from.height/2,ex=to.x,ey=to.y+to.height/2,mx=(sx+ex)/2;return <g key={`edge-${index}`}><path d={`M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ey}, ${ex} ${ey}`} className="architecture-edge" markerEnd="url(#report-arrow)"/><text x={mx} y={(sy+ey)/2-5} textAnchor="middle" className="architecture-edge-label">{edge.label}</text></g>})}
    {[...positions.values()].map(node=><g key={node.id}><rect x={node.x} y={node.y} width={node.width} height={node.height} rx="8" className="architecture-node"/><text x={node.x+12} y={node.y+22} className="architecture-node-title">{node.label}</text><text x={node.x+12} y={node.y+40} className="architecture-node-path">{(node.path||node.kind||'component').slice(0,34)}</text></g>)}
  </svg></div>;
}
