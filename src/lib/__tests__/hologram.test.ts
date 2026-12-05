import { describe, expect, it } from 'vitest';
import { createHologramGraph } from '@/lib/hologram';

describe('hologram graph', () => {
  it('only connects existing distinct nodes', () => {
    const graph = createHologramGraph();
    const ids = new Set(graph.nodes.map(node => node.id));
    expect(ids.size).toBe(420);
    expect(graph.links.length).toBeGreaterThan(420);
    for (const link of graph.links) {
      expect(ids.has(link.source)).toBe(true);
      expect(ids.has(link.target)).toBe(true);
      expect(link.source).not.toBe(link.target);
    }
  });
  it('builds reproducible lightweight data for mobile', () => {
    expect(createHologramGraph(210).nodes).toHaveLength(210);
    expect(createHologramGraph(210)).toEqual(createHologramGraph(210));
  });
});