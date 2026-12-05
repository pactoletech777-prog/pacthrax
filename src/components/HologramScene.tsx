import { useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph3D, { type ForceGraphMethods } from 'react-force-graph-3d';
import { Maximize, Minus, Pause, Play, Plus, Scan } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { createHologramGraph, type HologramNode } from '@/lib/hologram';

type OrbitControls = { autoRotate: boolean; autoRotateSpeed: number; enableDamping: boolean };

export default function HologramScene() {
  const container = useRef<HTMLDivElement>(null);
  const graph = useRef<ForceGraphMethods<HologramNode> | undefined>(undefined);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [selected, setSelected] = useState<string | null>(null);
  const [colors, setColors] = useState<string[]>([]);
  const [background, setBackground] = useState('');
  const data = useMemo(() => createHologramGraph(window.innerWidth < 768 ? 210 : 420), []);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const readColors = () => {
      const css = getComputedStyle(element);
      setBackground(css.getPropertyValue('--hologram-transparent').trim());
      setColors(['--primary', '--secondary', '--hologram-teal', '--hologram-rose', '--foreground', '--primary-glow', '--secondary-glow'].map(token => `hsl(${css.getPropertyValue(token).trim()})`));
    };
    readColors();
    const themeObserver = new MutationObserver(readColors);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setDimensions({ width: Math.floor(entry.contentRect.width), height: Math.floor(entry.contentRect.height) });
    });
    observer.observe(element);
    return () => { observer.disconnect(); themeObserver.disconnect(); };
  }, []);

  useEffect(() => {
    const instance = graph.current;
    if (!instance) return;
    const controls = instance.controls() as OrbitControls;
    controls.autoRotate = !paused;
    controls.autoRotateSpeed = 0.45;
    controls.enableDamping = true;
    // Keep rendering while paused so manual navigation remains available.
  }, [paused, dimensions, colors]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setPaused(media.matches);
    media.addEventListener('change', change);
    const visibility = () => {
      if (document.hidden) graph.current?.pauseAnimation();
      else graph.current?.resumeAnimation();
    };
    document.addEventListener('visibilitychange', visibility);
    return () => { media.removeEventListener('change', change); document.removeEventListener('visibilitychange', visibility); };
  }, []);

  const zoom = (factor: number) => {
    const instance = graph.current;
    if (!instance) return;
    const { x, y, z } = instance.camera().position;
    instance.cameraPosition({ x: x * factor, y: y * factor, z: z * factor }, undefined, paused ? 0 : 350);
  };

  const actions = [
    { label: paused ? 'Activer la rotation' : 'Arrêter la rotation', icon: paused ? Play : Pause, action: () => setPaused(value => !value) },
    { label: 'Zoom avant', icon: Plus, action: () => zoom(0.8) },
    { label: 'Zoom arrière', icon: Minus, action: () => zoom(1.25) },
    { label: 'Recentrer', icon: Scan, action: () => { setSelected(null); graph.current?.zoomToFit(paused ? 0 : 500, 60); } },
    { label: 'Plein écran', icon: Maximize, action: () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      else void container.current?.requestFullscreen?.().catch(() => undefined);
    } },
  ];

  return (
    <div ref={container} className="hologram-stage relative min-h-[420px] flex-1 overflow-hidden bg-background text-foreground" aria-label="Graphe holographique interactif">
      {dimensions.width > 0 && colors.length > 0 && <ForceGraph3D
        ref={graph} graphData={data} width={dimensions.width} height={dimensions.height}
        controlType="orbit" backgroundColor={background} showNavInfo={false}
        nodeColor={node => colors[node.group] ?? colors[0]} nodeLabel="label" nodeVal="size"
        nodeRelSize={4} nodeResolution={6} nodeOpacity={0.95}
        linkColor={() => colors[4]} linkOpacity={0.25} linkWidth={0.3}
        linkDirectionalParticles={paused ? 0 : 1} linkDirectionalParticleWidth={1}
        linkDirectionalParticleColor={() => colors[1]} linkDirectionalParticleSpeed={0.003}
        warmupTicks={40} cooldownTicks={80} enableNodeDrag={false}
        onEngineStop={() => graph.current?.zoomToFit(paused ? 0 : 700, 65)}
        onNodeClick={node => {
          setSelected(node.label);
          const { x = 0, y = 0, z = 0 } = node;
          graph.current?.cameraPosition({ x: x + 60, y: y + 40, z: z + 130 }, { x, y, z }, paused ? 0 : 650);
        }}
        onBackgroundClick={() => setSelected(null)}
      />}
      <div className="absolute left-4 top-4 pointer-events-none text-sm text-muted-foreground">
        <p>Démonstration · {data.nodes.length} points</p>
        {selected && <p className="mt-2 text-foreground">{selected}</p>}
      </div>
      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-1 rounded-md border border-border bg-background/90 p-1.5" role="toolbar" aria-label="Commandes du graphe">
        {actions.map(({ label, icon: Icon, action }) => <Tooltip key={label}>
          <TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={label} onClick={action}><Icon /></Button></TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>)}
      </div>
    </div>
  );
}