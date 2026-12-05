export interface HologramNode {
  id: number;
  group: number;
  label: string;
  size: number;
  x: number;
  y: number;
  z: number;
}

// Synthetic, deterministic data: never expose private platform activity.
export function createHologramGraph(count = 420) {
  const nodes: HologramNode[] = Array.from({ length: count }, (_, id) => {
    const group = id % 7;
    const angle = group * Math.PI * 2 / 7;
    const spread = (id * 2.3999632297);
    const radius = 12 + (id * 17 % 65);
    return {
      id, group, label: `Connexion ${id + 1}`, size: id % 41 === 0 ? 4 : 1,
      x: Math.cos(angle) * 150 + Math.cos(spread) * radius,
      y: Math.sin(angle) * 150 + Math.sin(spread) * radius,
      z: Math.sin(id * 1.7) * radius,
    };
  });
  const links = nodes.flatMap((node) => {
    if (node.id < 7) return [];
    return [{ source: node.id, target: node.id - 7 },
      ...(node.id % 3 === 0 ? [{ source: node.id, target: node.group }] : [])];
  });
  for (let id = 1; id < Math.min(count, 7); id++) links.push({ source: id, target: 0 });
  return { nodes, links };
}