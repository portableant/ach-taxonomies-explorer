import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Play,
  Pause,
  Search,
  X,
  Tag,
  GitBranch,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  Network,
  AlignHorizontalJustifyStart,
  Eye,
  EyeOff,
  Pin,
  PinOff,
  Download,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  Code2,
  Copy,
  Check,
} from 'lucide-react';
import {
  GROUP_META,
  buildTaxonomyGraph,
  getCaseStudyHighlightedNodeIds,
  type GraphNodeGroup,
  type TaxonomyGraphLink,
  type TaxonomyGraphNode,
} from '../data/taxonomyGraph';
import {
  generateNodeJsonLd,
  generateNodeTurtle,
  getNodeCrmType,
  getNodeLodUri,
} from '../data/lodExporter';
import { taxonomyData } from '../data/taxonomy';
import { parseHashState, writeHashParams } from '../utils/urlState';
import { useAccessibility } from '../context/AccessibilityContext';

const FILTERABLE_GROUPS: GraphNodeGroup[] = [
  'stock-domain',
  'stock',
  'enabling-activity',
  'cultural-activity',
  'service',
  'benefit',
  'case-study',
];

function getLinkEndpointId(endpoint: string | TaxonomyGraphNode): string {
  return typeof endpoint === 'string' ? endpoint : endpoint.id;
}

function getNHopNeighbours(
  startId: string,
  links: TaxonomyGraphLink[],
  maxHops: number
): Set<string> {
  const visited = new Set<string>([startId]);
  let frontier = new Set<string>([startId]);
  for (let hop = 0; hop < maxHops; hop++) {
    const nextFrontier = new Set<string>();
    for (const l of links) {
      const s = getLinkEndpointId(l.source);
      const t = getLinkEndpointId(l.target);
      if (frontier.has(s) && !visited.has(t)) {
        visited.add(t);
        nextFrontier.add(t);
      }
      if (frontier.has(t) && !visited.has(s)) {
        visited.add(s);
        nextFrontier.add(s);
      }
    }
    frontier = nextFrontier;
    if (frontier.size === 0) break;
  }
  return visited;
}

export function ForceGraphView() {
  const { settings: a11y } = useAccessibility();
  const canvasWrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(
    null
  );
  const simulationRef = useRef<d3.Simulation<
    TaxonomyGraphNode,
    TaxonomyGraphLink
  > | null>(null);
  const nodesRef = useRef<TaxonomyGraphNode[]>([]);
  const pinOnDragRef = useRef<boolean>(true);

  const [dimensions, setDimensions] = useState({ width: 900, height: 620 });
  const [layoutMode, setLayoutMode] = useState<'cascade' | 'organic'>('cascade');
  const [isPaused, setIsPaused] = useState(false);
  const [showEdgeLabels, setShowEdgeLabels] = useState(false);
  const [pinOnDrag, setPinOnDrag] = useState(true);
  const [egoDepth, setEgoDepth] = useState<'all' | 1 | 2>('all');
  const [showPhysicsPanel, setShowPhysicsPanel] = useState(false);
  const [chargeStrength, setChargeStrength] = useState(-280);
  const [linkDistanceScale, setLinkDistanceScale] = useState(1.0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [searchQuery, setSearchQuery] = useState(() => parseHashState().q ?? '');
  const [activeCaseStudy, setActiveCaseStudy] = useState<string | null>(
    () => parseHashState().caseId ?? null
  );
  const [visibleGroups, setVisibleGroups] = useState<Set<GraphNodeGroup>>(
    () => new Set<GraphNodeGroup>(['root', ...FILTERABLE_GROUPS])
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    () => parseHashState().node ?? 'chc-root'
  );
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'details' | 'lod'>('details');
  const [lodSnippetFormat, setLodSnippetFormat] = useState<'turtle' | 'jsonld'>('turtle');
  const [copiedLod, setCopiedLod] = useState(false);

  useEffect(() => {
    writeHashParams({
      view: 'graph',
      node: selectedNodeId === 'chc-root' ? null : selectedNodeId,
      case: activeCaseStudy,
      q: searchQuery.trim() || null,
    });
  }, [selectedNodeId, activeCaseStudy, searchQuery]);

  useEffect(() => {
    pinOnDragRef.current = pinOnDrag;
  }, [pinOnDrag]);

  const rawGraph = useMemo(() => buildTaxonomyGraph(), []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.floor(entry.contentRect.width));
        const h = isFullscreen
          ? Math.max(580, window.innerHeight - 90)
          : Math.max(520, Math.min(680, Math.floor(window.innerHeight * 0.65)));
        setDimensions({ width: w, height: h });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Filtered nodes & links (including optional N-hop Ego-Network isolation)
  const filteredGraph = useMemo(() => {
    let allowedNodes = rawGraph.nodes
      .filter((n) => visibleGroups.has(n.group))
      .map((n) => ({ ...n }));
    let allowedIds = new Set(allowedNodes.map((n) => n.id));
    let allowedLinks = rawGraph.links
      .filter(
        (l) =>
          allowedIds.has(getLinkEndpointId(l.source)) &&
          allowedIds.has(getLinkEndpointId(l.target))
      )
      .map((l) => ({ ...l }));

    if (egoDepth !== 'all' && allowedIds.has(selectedNodeId)) {
      const egoIds = getNHopNeighbours(selectedNodeId, allowedLinks, egoDepth);
      allowedNodes = allowedNodes.filter((n) => egoIds.has(n.id));
      allowedIds = egoIds;
      allowedLinks = allowedLinks.filter(
        (l) =>
          egoIds.has(getLinkEndpointId(l.source)) &&
          egoIds.has(getLinkEndpointId(l.target))
      );
    }

    return { nodes: allowedNodes, links: allowedLinks };
  }, [rawGraph, visibleGroups, egoDepth, selectedNodeId]);

  const searchMatchIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return new Set<string>();
    const matches = new Set<string>();
    for (const node of filteredGraph.nodes) {
      const haystacks = [
        node.code,
        node.label,
        node.description,
        ...node.tags,
        ...(node.details?.examples ?? []),
        ...(node.details?.sicExamples ?? []),
        ...(node.details?.measurementTools ?? []),
        ...(node.details?.serviceTypes?.flatMap((t) => [
          t.name,
          t.description,
          ...t.examples,
        ]) ?? []),
        ...(node.details?.benefitSubdomains?.flatMap((s) => [
          s.id,
          s.name,
          ...s.indicators,
        ]) ?? []),
      ];
      if (haystacks.some((h) => h.toLowerCase().includes(q))) {
        matches.add(node.id);
      }
    }
    return matches;
  }, [filteredGraph.nodes, searchQuery]);

  const highlightedNodeIds = useMemo(() => {
    if (activeCaseStudy) {
      return getCaseStudyHighlightedNodeIds(activeCaseStudy);
    }
    if (searchQuery.trim() !== '') {
      return searchMatchIds;
    }
    const focusId = hoveredNodeId ?? selectedNodeId;
    if (!focusId) return null;
    const neighbours = new Set<string>([focusId]);
    for (const l of filteredGraph.links) {
      const s = getLinkEndpointId(l.source);
      const t = getLinkEndpointId(l.target);
      if (s === focusId) neighbours.add(t);
      if (t === focusId) neighbours.add(s);
    }
    return neighbours;
  }, [
    activeCaseStudy,
    searchQuery,
    searchMatchIds,
    hoveredNodeId,
    selectedNodeId,
    filteredGraph.links,
  ]);

  const selectedNode = useMemo(
    () =>
      filteredGraph.nodes.find((n) => n.id === selectedNodeId) ??
      filteredGraph.nodes[0] ??
      null,
    [filteredGraph.nodes, selectedNodeId]
  );

  const selectedConnections = useMemo(() => {
    if (!selectedNode) return { outgoing: [], incoming: [] };
    const nodeMap = new Map(filteredGraph.nodes.map((n) => [n.id, n]));
    const outgoing: { relation: string; node: TaxonomyGraphNode }[] = [];
    const incoming: { relation: string; node: TaxonomyGraphNode }[] = [];
    for (const link of filteredGraph.links) {
      const s = getLinkEndpointId(link.source);
      const t = getLinkEndpointId(link.target);
      if (s === selectedNode.id) {
        const target = nodeMap.get(t);
        if (target) outgoing.push({ relation: link.relation, node: target });
      } else if (t === selectedNode.id) {
        const source = nodeMap.get(s);
        if (source) incoming.push({ relation: link.relation, node: source });
      }
    }
    return { outgoing, incoming };
  }, [filteredGraph, selectedNode]);

  const nodeLodSnippet = useMemo(() => {
    if (!selectedNode) return '';
    return lodSnippetFormat === 'turtle'
      ? generateNodeTurtle(selectedNode)
      : generateNodeJsonLd(selectedNode);
  }, [selectedNode, lodSnippetFormat]);

  // Build & run D3 force simulation
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const { width, height } = dimensions;
    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');
    const markerTypes: { id: string; color: string }[] = [
      { id: 'arrow-default', color: '#94a3b8' },
      { id: 'arrow-case', color: '#7c3aed' },
      { id: 'arrow-describes', color: '#475569' },
    ];
    for (const m of markerTypes) {
      defs
        .append('marker')
        .attr('id', m.id)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 22)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-4L9,0L0,4')
        .attr('fill', m.color);
    }

    const rootG = svg.append('g').attr('class', 'graph-root');

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.35, 2.8])
      .on('zoom', (event) => {
        rootG.attr('transform', event.transform.toString());
      });
    zoomBehaviorRef.current = zoom;
    svg.call(zoom);

    const nodes = filteredGraph.nodes;
    const links = filteredGraph.links;
    nodesRef.current = nodes;

    const colPositions: Record<number, number> = {
      0: width * 0.1,
      1: width * 0.28,
      2: width * 0.49,
      3: width * 0.69,
      4: width * 0.88,
    };

    const simulation = d3
      .forceSimulation<TaxonomyGraphNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<TaxonomyGraphNode, TaxonomyGraphLink>(links)
          .id((d) => d.id)
          .distance((d) => {
            const base =
              d.type === 'contains' ? 75 : d.type === 'case_pathway' ? 155 : 115;
            return base * linkDistanceScale;
          })
          .strength((d) => (d.type === 'case_pathway' ? 0.08 : 0.45))
      )
      .force('charge', d3.forceManyBody().strength(chargeStrength))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force(
        'collide',
        d3.forceCollide<TaxonomyGraphNode>().radius((d) => d.radius + 17)
      );

    if (layoutMode === 'cascade') {
      simulation
        .force(
          'x',
          d3
            .forceX<TaxonomyGraphNode>((d) => colPositions[d.stageColumn] ?? width / 2)
            .strength(0.35)
        )
        .force('y', d3.forceY<TaxonomyGraphNode>(height / 2).strength(0.06));
    } else {
      simulation
        .force('x', d3.forceX<TaxonomyGraphNode>(width / 2).strength(0.05))
        .force('y', d3.forceY<TaxonomyGraphNode>(height / 2).strength(0.05));
    }

    simulationRef.current = simulation;

    const linkGroup = rootG.append('g').attr('class', 'links');
    const linkSel = linkGroup
      .selectAll<SVGLineElement, TaxonomyGraphLink>('line')
      .data(links)
      .join('line')
      .attr('stroke', (d) => {
        if (d.type === 'case_pathway') return '#8b5cf6';
        if (d.type === 'describes') return '#475569';
        return '#cbd5e1';
      })
      .attr('stroke-width', (d) => (d.type === 'case_pathway' ? 1.5 : 1.4))
      .attr('stroke-dasharray', (d) =>
        d.type === 'case_pathway'
          ? '5 4'
          : d.type === 'describes'
          ? '3 3'
          : null
      )
      .attr('marker-end', (d) => {
        if (d.type === 'case_pathway') return 'url(#arrow-case)';
        if (d.type === 'describes') return 'url(#arrow-describes)';
        return 'url(#arrow-default)';
      });

    const edgeLabelGroup = rootG.append('g').attr('class', 'edge-labels');
    const edgeLabelSel = edgeLabelGroup
      .selectAll<SVGTextElement, TaxonomyGraphLink>('text')
      .data(links)
      .join('text')
      .attr('text-anchor', 'middle')
      .attr('font-size', 9)
      .attr('fill', '#64748b')
      .attr('pointer-events', 'none')
      .text((d) => d.relation);

    const nodeGroup = rootG.append('g').attr('class', 'nodes');
    const nodeSel = nodeGroup
      .selectAll<SVGGElement, TaxonomyGraphNode>('g')
      .data(nodes)
      .join('g')
      .attr('cursor', 'grab')
      .on('click', (event, d) => {
        event.stopPropagation();
        setSelectedNodeId(d.id);
        if (d.group === 'case-study') {
          setActiveCaseStudy((prev) => (prev === d.id ? null : d.id));
        }
      })
      .on('dblclick', (event, d) => {
        event.stopPropagation();
        d.fx = null;
        d.fy = null;
        simulation.alpha(0.25).restart();
      })
      .on('mouseenter', (_event, d) => setHoveredNodeId(d.id))
      .on('mouseleave', () => setHoveredNodeId(null));

    const drag = d3
      .drag<SVGGElement, TaxonomyGraphNode>()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        if (!pinOnDragRef.current) {
          d.fx = null;
          d.fy = null;
        }
      });
    nodeSel.call(drag);

    nodeSel
      .append('circle')
      .attr('class', 'node-halo')
      .attr('r', (d) => d.radius + 5)
      .attr('fill', 'none')
      .attr('stroke', '#0f172a')
      .attr('stroke-width', 2)
      .attr('opacity', 0);

    // Main node shape: distinct SVG symbols in High-Contrast/Shape mode, circles otherwise
    const symbolForGroup = (group: GraphNodeGroup) => {
      switch (group) {
        case 'enabling-activity':
          return d3.symbolSquare;
        case 'cultural-activity':
          return d3.symbolTriangle;
        case 'service':
          return d3.symbolDiamond;
        case 'benefit':
          return d3.symbolStar;
        case 'case-study':
          return d3.symbolCross;
        default:
          return d3.symbolCircle;
      }
    };

    if (a11y.highContrast) {
      nodeSel
        .append('path')
        .attr('class', 'node-circle')
        .attr('d', (d) =>
          d3
            .symbol()
            .type(symbolForGroup(d.group))
            .size(d.radius * d.radius * 3.1)()
        )
        .attr('fill', (d) => GROUP_META[d.group].fill)
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 2);
    } else {
      nodeSel
        .append('circle')
        .attr('class', 'node-circle')
        .attr('r', (d) => d.radius)
        .attr('fill', (d) => GROUP_META[d.group].fill)
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 2);
    }

    nodeSel
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.32em')
      .attr('font-size', (d) => (d.radius >= 17 ? 9 : 7.5))
      .attr('font-weight', 700)
      .attr('fill', '#ffffff')
      .attr('pointer-events', 'none')
      .text((d) =>
        d.code.length <= 5 ? d.code : d.code.replace('Stock ', 'S').replace('MNW ', '')
      );

    nodeSel
      .append('text')
      .attr('class', 'node-label')
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => d.radius + 13)
      .attr('font-size', 10)
      .attr('font-weight', 600)
      .attr('fill', '#1e293b')
      .attr('pointer-events', 'none')
      .text((d) => d.shortLabel);

    simulation.on('tick', () => {
      linkSel
        .attr('x1', (d) => (d.source as TaxonomyGraphNode).x ?? 0)
        .attr('y1', (d) => (d.source as TaxonomyGraphNode).y ?? 0)
        .attr('x2', (d) => (d.target as TaxonomyGraphNode).x ?? 0)
        .attr('y2', (d) => (d.target as TaxonomyGraphNode).y ?? 0);

      edgeLabelSel
        .attr(
          'x',
          (d) =>
            (((d.source as TaxonomyGraphNode).x ?? 0) +
              ((d.target as TaxonomyGraphNode).x ?? 0)) /
            2
        )
        .attr(
          'y',
          (d) =>
            (((d.source as TaxonomyGraphNode).y ?? 0) +
              ((d.target as TaxonomyGraphNode).y ?? 0)) /
              2 -
            4
        );

      nodeSel.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`);
    });

    if (a11y.reducedMotion) {
      simulation.stop();
      for (let i = 0; i < 160; i++) simulation.tick();
      linkSel
        .attr('x1', (d) => (d.source as TaxonomyGraphNode).x ?? 0)
        .attr('y1', (d) => (d.source as TaxonomyGraphNode).y ?? 0)
        .attr('x2', (d) => (d.target as TaxonomyGraphNode).x ?? 0)
        .attr('y2', (d) => (d.target as TaxonomyGraphNode).y ?? 0);
      edgeLabelSel
        .attr(
          'x',
          (d) =>
            (((d.source as TaxonomyGraphNode).x ?? 0) +
              ((d.target as TaxonomyGraphNode).x ?? 0)) /
            2
        )
        .attr(
          'y',
          (d) =>
            (((d.source as TaxonomyGraphNode).y ?? 0) +
              ((d.target as TaxonomyGraphNode).y ?? 0)) /
              2 -
            4
        );
      nodeSel.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`);
    } else if (isPaused) {
      simulation.stop();
    }

    return () => {
      simulation.stop();
    };
  }, [
    filteredGraph,
    dimensions,
    layoutMode,
    chargeStrength,
    linkDistanceScale,
    a11y.highContrast,
    a11y.reducedMotion,
  ]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const svg = d3.select(svgEl);

    svg
      .selectAll<SVGGElement, TaxonomyGraphNode>('.nodes g')
      .attr('opacity', (d) => {
        if (!highlightedNodeIds || highlightedNodeIds.size === 0) return 1;
        return highlightedNodeIds.has(d.id) ? 1 : 0.18;
      });

    svg
      .selectAll<SVGCircleElement, TaxonomyGraphNode>('.node-halo')
      .attr('opacity', (d) => (d.id === selectedNodeId ? 1 : 0));

    svg
      .selectAll<SVGLineElement, TaxonomyGraphLink>('.links line')
      .attr('opacity', (d) => {
        const s = getLinkEndpointId(d.source);
        const t = getLinkEndpointId(d.target);
        if (activeCaseStudy) {
          return d.caseStudyId === activeCaseStudy ? 0.95 : 0.06;
        }
        if (!highlightedNodeIds || highlightedNodeIds.size === 0) {
          return d.type === 'case_pathway' ? 0.22 : 0.65;
        }
        return highlightedNodeIds.has(s) && highlightedNodeIds.has(t)
          ? 0.9
          : 0.08;
      });

    svg
      .selectAll<SVGTextElement, TaxonomyGraphLink>('.edge-labels text')
      .attr('opacity', (d) => {
        if (!showEdgeLabels) return 0;
        const s = getLinkEndpointId(d.source);
        const t = getLinkEndpointId(d.target);
        if (activeCaseStudy) {
          return d.caseStudyId === activeCaseStudy ? 0.95 : 0;
        }
        if (!highlightedNodeIds || highlightedNodeIds.size === 0) return 0.75;
        return highlightedNodeIds.has(s) && highlightedNodeIds.has(t) ? 0.95 : 0;
      });
  }, [highlightedNodeIds, selectedNodeId, activeCaseStudy, showEdgeLabels]);

  const togglePause = () => {
    const sim = simulationRef.current;
    if (!sim) return;
    if (isPaused) {
      sim.alpha(0.3).restart();
      setIsPaused(false);
    } else {
      sim.stop();
      setIsPaused(true);
    }
  };

  const handleUnpinAll = () => {
    for (const n of nodesRef.current) {
      n.fx = null;
      n.fy = null;
    }
    simulationRef.current?.alpha(0.4).restart();
    setIsPaused(false);
  };

  const handleZoom = (factor: number) => {
    const svgEl = svgRef.current;
    const zoom = zoomBehaviorRef.current;
    if (!svgEl || !zoom) return;
    d3.select(svgEl).transition().duration(250).call(zoom.scaleBy, factor);
  };

  const handleResetView = () => {
    const svgEl = svgRef.current;
    const zoom = zoomBehaviorRef.current;
    if (!svgEl || !zoom) return;
    d3.select(svgEl)
      .transition()
      .duration(300)
      .call(zoom.transform, d3.zoomIdentity);
    setActiveCaseStudy(null);
    setSearchQuery('');
    setEgoDepth('all');
  };

  const handleExportSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('width', '100%');
    bg.setAttribute('height', '100%');
    bg.setAttribute('fill', '#ffffff');
    clone.insertBefore(bg, clone.firstChild);
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(clone);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ach-taxonomy-graph-${layoutMode}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleFullscreen = async () => {
    const el = canvasWrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen API may be restricted
    }
  };

  const focusNode = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    const node = nodesRef.current.find((n) => n.id === nodeId);
    const svgEl = svgRef.current;
    const zoom = zoomBehaviorRef.current;
    if (!node || !svgEl || !zoom || node.x == null || node.y == null) return;
    const scale = 1.25;
    const tx = dimensions.width / 2 - node.x * scale;
    const ty = dimensions.height / 2 - node.y * scale;
    d3.select(svgEl)
      .transition()
      .duration(350)
      .call(zoom.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
  };

  const toggleGroup = (group: GraphNodeGroup) => {
    setVisibleGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) {
        if (next.size > 2) next.delete(group);
      } else {
        next.add(group);
      }
      return next;
    });
  };

  const handleCopyNodeLod = async () => {
    try {
      await navigator.clipboard.writeText(nodeLodSnippet);
      setCopiedLod(true);
      window.setTimeout(() => setCopiedLod(false), 1800);
    } catch {
      // Clipboard may be unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section
        aria-labelledby="force-graph-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              D3 Force-Directed Knowledge Graph · Linked-Art Viewer Style
            </p>
            <h1
              id="force-graph-heading"
              className="mt-1 text-3xl font-semibold tracking-tight text-slate-900"
            >
              Interactive Taxonomy Network
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              Drag &amp; pin nodes, isolate 1-hop or 2-hop ego neighbourhoods, tune physics,
              export publication SVGs, and inspect per-node SKOS / CIDOC CRM Linked Open Data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Graph layout mode"
              className="inline-flex rounded-lg border border-stone-200 bg-stone-100 p-0.5"
            >
              <button
                type="button"
                onClick={() => setLayoutMode('cascade')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                  layoutMode === 'cascade'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <AlignHorizontalJustifyStart className="h-3.5 w-3.5" aria-hidden="true" />
                Cascade Flow
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('organic')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                  layoutMode === 'organic'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Network className="h-3.5 w-3.5" aria-hidden="true" />
                Organic
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPinOnDrag((v) => !v)}
              title="Pin dragged nodes in place (double-click a node to unpin)"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                pinOnDrag
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
              }`}
            >
              {pinOnDrag ? (
                <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {pinOnDrag ? 'Pin on Drag' : 'Free Drag'}
            </button>

            <button
              type="button"
              onClick={handleUnpinAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50"
            >
              Unpin All
            </button>

            <button
              type="button"
              onClick={() => setShowEdgeLabels((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50"
            >
              {showEdgeLabels ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Edges
            </button>

            <button
              type="button"
              onClick={() => setShowPhysicsPanel((v) => !v)}
              aria-expanded={showPhysicsPanel}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                showPhysicsPanel
                  ? 'border-slate-900 bg-stone-100 text-slate-900'
                  : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Physics
            </button>

            <button
              type="button"
              onClick={togglePause}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50"
            >
              {isPaused ? (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isPaused ? 'Resume' : 'Pause'}
            </button>

            <button
              type="button"
              onClick={handleExportSvg}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              SVG
            </button>
          </div>
        </div>

        {/* Collapsible Physics Tuning Controls */}
        {showPhysicsPanel && (
          <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <label htmlFor="slider-charge">Node Repulsion (Charge)</label>
                <span className="font-mono text-slate-500">{chargeStrength}</span>
              </div>
              <input
                id="slider-charge"
                type="range"
                min={-600}
                max={-100}
                step={20}
                value={chargeStrength}
                onChange={(e) => setChargeStrength(Number(e.target.value))}
                className="mt-1.5 w-full accent-slate-900"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <label htmlFor="slider-distance">Link Distance Scale</label>
                <span className="font-mono text-slate-500">
                  {linkDistanceScale.toFixed(1)}×
                </span>
              </div>
              <input
                id="slider-distance"
                type="range"
                min={0.6}
                max={1.8}
                step={0.1}
                value={linkDistanceScale}
                onChange={(e) => setLinkDistanceScale(Number(e.target.value))}
                className="mt-1.5 w-full accent-slate-900"
              />
            </div>
          </div>
        )}

        {/* Search + Ego-Network Depth + Case Study Spotlight */}
        <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
          {/* Flex-aligned Search Box */}
          <div className="flex items-center gap-2 rounded-lg border border-stone-300 bg-stone-50/70 px-3 py-2 transition focus-within:border-slate-900 focus-within:bg-white focus-within:ring-2 focus-within:ring-slate-900/10 lg:col-span-5">
            <Search
              className="h-4 w-4 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="graph-search" className="sr-only">
              Search graph nodes
            </label>
            <input
              id="graph-search"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveCaseStudy(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setSearchQuery('');
                if (e.key === 'Enter' && searchMatchIds.size > 0) {
                  focusNode(Array.from(searchMatchIds)[0]);
                }
              }}
              placeholder="Search nodes, SIC codes, FISH, UNESCO, ONS4..."
              className="w-full flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear graph search"
                className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-stone-200 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Ego-Network Hop Depth */}
          <div className="flex flex-wrap items-center gap-1.5 lg:col-span-3">
            <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Depth:
            </span>
            {(['all', 1, 2] as const).map((d) => (
              <button
                key={String(d)}
                type="button"
                onClick={() => setEgoDepth(d)}
                className={`rounded-md border px-2 py-1 text-xs font-semibold transition ${
                  egoDepth === d
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                }`}
              >
                {d === 'all' ? 'All' : `${d}-Hop`}
              </button>
            ))}
          </div>

          {/* Case Study Spotlight */}
          <div className="flex flex-wrap items-center gap-2 lg:col-span-4 lg:justify-end">
            <label
              htmlFor="graph-case-spotlight"
              className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase"
            >
              Spotlight:
            </label>
            <select
              id="graph-case-spotlight"
              value={activeCaseStudy ?? ''}
              onChange={(e) => {
                const val = e.target.value || null;
                setActiveCaseStudy(val);
                if (val) {
                  setSelectedNodeId(val);
                  setEgoDepth('all');
                  setVisibleGroups((prev) => new Set([...prev, 'case-study']));
                }
              }}
              className="max-w-full rounded-lg border border-violet-200 bg-violet-50/60 px-2.5 py-1.5 text-xs font-semibold text-violet-950 focus:border-violet-700"
            >
              <option value="">Full Taxonomy Graph</option>
              {taxonomyData.caseStudies.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.id.toUpperCase()} — {cs.organisation}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive Legend Filters */}
        <div
          role="group"
          aria-label="Toggle node types"
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3.5"
        >
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Layers:
          </span>
          {FILTERABLE_GROUPS.map((group) => {
            const meta = GROUP_META[group];
            const active = visibleGroups.has(group);
            return (
              <button
                key={group}
                type="button"
                aria-pressed={active}
                onClick={() => toggleGroup(group)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'border-stone-300 bg-white text-slate-800 shadow-2xs'
                    : 'border-stone-200 bg-stone-100 text-slate-400 line-through'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: active ? meta.fill : '#cbd5e1',
                  }}
                />
                {meta.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split Pane: D3 Canvas + Linked-Art Inspector */}
      <div
        ref={canvasWrapperRef}
        className={`grid grid-cols-1 gap-6 lg:grid-cols-12 ${
          isFullscreen ? 'bg-stone-50 p-4' : ''
        }`}
      >
        <div
          ref={containerRef}
          tabIndex={0}
          aria-label="Interactive graph canvas. Use Left and Right arrow keys to step through connected nodes."
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' && selectedConnections.outgoing.length > 0) {
              e.preventDefault();
              focusNode(selectedConnections.outgoing[0].node.id);
            } else if (
              e.key === 'ArrowLeft' &&
              selectedConnections.incoming.length > 0
            ) {
              e.preventDefault();
              focusNode(selectedConnections.incoming[0].node.id);
            }
          }}
          className="relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs lg:col-span-8"
        >
          {layoutMode === 'cascade' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-3 right-14 left-3 z-10 hidden grid-cols-5 text-center text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:grid"
            >
              <span>Hub &amp; Cases</span>
              <span>01 · Stocks</span>
              <span>02 · Activities</span>
              <span>03 · Services</span>
              <span>04 · Wellbeing</span>
            </div>
          )}

          <div className="absolute top-3 right-3 z-10 flex flex-col gap-1 rounded-xl border border-stone-200 bg-white/95 p-1 shadow-xs backdrop-blur-xs">
            <button
              type="button"
              onClick={() => handleZoom(1.25)}
              aria-label="Zoom in"
              title="Zoom in"
              className="rounded-lg p-1.5 text-slate-700 hover:bg-stone-100"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(0.8)}
              aria-label="Zoom out"
              title="Zoom out"
              className="rounded-lg p-1.5 text-slate-700 hover:bg-stone-100"
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset zoom and filters"
              title="Reset view"
              className="rounded-lg p-1.5 text-slate-700 hover:bg-stone-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="rounded-lg p-1.5 text-slate-700 hover:bg-stone-100"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <svg
            ref={svgRef}
            width={dimensions.width}
            height={dimensions.height}
            role="img"
            aria-label="Force-directed network graph of the ACH Taxonomies Culture and Heritage Capital framework"
            className="block w-full bg-[radial-gradient(#e7e5e4_1px,transparent_1px)] [background-size:18px_18px]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 bg-stone-50/80 px-4 py-2 text-[11px] text-slate-500">
            <span>
              {filteredGraph.nodes.length} nodes · {filteredGraph.links.length} relationships
              {egoDepth !== 'all' ? ` (${egoDepth}-hop ego view)` : ''}
            </span>
            <span>Drag to pin · Double-click node to release · Scroll to zoom</span>
          </div>
        </div>

        {/* Linked-Art-Style Entity Inspector with LOD Tab */}
        <aside
          aria-label="Selected taxonomy node details"
          className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-4"
        >
          {selectedNode ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                <div>
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      GROUP_META[selectedNode.group].badgeClass
                    }`}
                  >
                    {GROUP_META[selectedNode.group].label} · {selectedNode.code}
                  </span>
                  <h2 className="mt-2 text-lg font-semibold text-slate-900">
                    {selectedNode.label}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => focusNode(selectedNode.id)}
                  title="Centre graph on this node"
                  className="shrink-0 rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-stone-50"
                >
                  Focus
                </button>
              </div>

              {/* Inspector Mode Switcher: Details vs Linked Open Data */}
              <div className="inline-flex w-full rounded-lg border border-stone-200 bg-stone-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setInspectorTab('details')}
                  className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                    inspectorTab === 'details'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Details &amp; Links
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('lod')}
                  className={`inline-flex flex-1 items-center justify-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                    inspectorTab === 'lod'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  RDF / JSON-LD
                </button>
              </div>

              {inspectorTab === 'details' ? (
                <div className="space-y-4">
                  <p className="text-xs leading-relaxed text-slate-600">
                    {selectedNode.description}
                  </p>

                  {selectedNode.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNode.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                        >
                          <Tag className="h-2.5 w-2.5 text-slate-400" aria-hidden="true" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {selectedNode.details?.examples &&
                    !selectedNode.details.benefitSubdomains && (
                      <div className="space-y-1.5">
                        <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                          {selectedNode.group === 'case-study'
                            ? 'Cascade Pathway Steps'
                            : 'Examples'}
                        </h3>
                        {selectedNode.group === 'case-study' ? (
                          <ul className="space-y-1.5 text-xs text-slate-700">
                            {selectedNode.details.examples.map((ex) => (
                              <li
                                key={ex}
                                className="rounded-lg bg-violet-50/60 px-2.5 py-1.5 text-violet-950"
                              >
                                {ex}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {selectedNode.details.examples.map((ex) => (
                              <span
                                key={ex}
                                className="rounded bg-stone-100 px-2 py-0.5 text-[11px] text-slate-700"
                              >
                                {ex}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                  {selectedNode.details?.sicExamples && (
                    <div className="space-y-1.5">
                      <h3 className="text-[11px] font-semibold tracking-wider text-amber-800 uppercase">
                        UK SIC 2007 Mappings
                      </h3>
                      <ul className="space-y-1 text-xs text-slate-600">
                        {selectedNode.details.sicExamples.map((sic) => (
                          <li key={sic}>• {sic}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedNode.details?.serviceTypes && (
                    <div className="space-y-1.5">
                      <h3 className="text-[11px] font-semibold tracking-wider text-teal-800 uppercase">
                        Service Sub-Types
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {selectedNode.details.serviceTypes.map((st) => (
                          <li
                            key={st.name}
                            className="rounded-lg bg-teal-50/40 px-2.5 py-1.5"
                          >
                            <strong className="text-teal-950">{st.name}:</strong>{' '}
                            {st.examples.slice(0, 5).join(', ')}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedNode.details?.measurementTools && (
                    <div className="space-y-1">
                      <h3 className="text-[11px] font-semibold tracking-wider text-teal-800 uppercase">
                        Measurement Tools
                      </h3>
                      <p className="text-xs text-slate-600">
                        {selectedNode.details.measurementTools.join(' · ')}
                      </p>
                    </div>
                  )}

                  {selectedNode.details?.benefitSubdomains && (
                    <div className="space-y-1.5">
                      <h3 className="text-[11px] font-semibold tracking-wider text-emerald-800 uppercase">
                        ONS UK MNW Sub-Domains
                      </h3>
                      <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                        {selectedNode.details.benefitSubdomains.map((sub) => (
                          <div
                            key={sub.id}
                            className={`rounded px-2 py-1 text-[11px] ${
                              sub.name.toLowerCase() === 'other'
                                ? 'border border-dashed border-emerald-300 bg-emerald-50 font-medium text-emerald-900'
                                : 'bg-stone-50 text-slate-700 ring-1 ring-stone-200'
                            }`}
                          >
                            <span className="font-mono font-semibold text-emerald-800">
                              {sub.id}
                            </span>{' '}
                            <span className="font-medium">{sub.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Graph Traversal */}
                  <div className="space-y-3 border-t border-stone-100 pt-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                      Connected Nodes (
                      {selectedConnections.outgoing.length +
                        selectedConnections.incoming.length}
                      )
                    </div>

                    {selectedConnections.outgoing.length > 0 && (
                      <div className="space-y-1">
                        <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          Outgoing
                        </p>
                        <div className="max-h-32 space-y-1 overflow-y-auto pr-1">
                          {selectedConnections.outgoing.map(({ relation, node }, i) => (
                            <button
                              key={`out-${node.id}-${i}`}
                              type="button"
                              onClick={() => focusNode(node.id)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 text-left text-xs transition hover:border-slate-400 hover:bg-white"
                            >
                              <span className="truncate font-medium text-slate-800">
                                {node.label}
                              </span>
                              <span className="shrink-0 text-[10px] text-slate-500">
                                {relation}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedConnections.incoming.length > 0 && (
                      <div className="space-y-1">
                        <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                          <ArrowDownLeft className="h-3 w-3" aria-hidden="true" />
                          Incoming
                        </p>
                        <div className="max-h-32 space-y-1 overflow-y-auto pr-1">
                          {selectedConnections.incoming.map(({ relation, node }, i) => (
                            <button
                              key={`in-${node.id}-${i}`}
                              type="button"
                              onClick={() => focusNode(node.id)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 text-left text-xs transition hover:border-slate-400 hover:bg-white"
                            >
                              <span className="truncate font-medium text-slate-800">
                                {node.label}
                              </span>
                              <span className="shrink-0 text-[10px] text-slate-500">
                                {relation}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Per-node Linked Open Data Inspector */
                <div className="space-y-3">
                  <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-[11px]">
                    <p className="font-semibold text-slate-500 uppercase">
                      Explorer Deep-Link URI (Local Identifier)
                    </p>
                    <a
                      href={getNodeLodUri(selectedNode.id)}
                      className="mt-0.5 block break-all font-mono text-teal-900 underline hover:text-slate-950"
                    >
                      {getNodeLodUri(selectedNode.id)}
                    </a>
                    <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
                      Historic England does not currently publish official Linked Data URIs for the
                      ACH taxonomies; URIs link to this explorer and reference the official Historic
                      England hub via <code className="font-mono">rdfs:seeAlso</code>.
                    </p>
                    <p className="mt-2 font-semibold text-slate-500 uppercase">
                      CIDOC CRM / SKOS Class
                    </p>
                    <p className="mt-0.5 font-mono text-teal-900">
                      skos:Concept · {getNodeCrmType(selectedNode)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex rounded-md border border-stone-200 bg-stone-100 p-0.5">
                      <button
                        type="button"
                        onClick={() => setLodSnippetFormat('turtle')}
                        className={`rounded px-2 py-1 text-[11px] font-semibold ${
                          lodSnippetFormat === 'turtle'
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600'
                        }`}
                      >
                        Turtle (.ttl)
                      </button>
                      <button
                        type="button"
                        onClick={() => setLodSnippetFormat('jsonld')}
                        className={`rounded px-2 py-1 text-[11px] font-semibold ${
                          lodSnippetFormat === 'jsonld'
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600'
                        }`}
                      >
                        JSON-LD
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyNodeLod}
                      className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-stone-50"
                    >
                      {copiedLod ? (
                        <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                      {copiedLod ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <pre className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                    {nodeLodSnippet}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center text-slate-500">
              <Sparkles className="h-6 w-6 text-slate-400" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                Select any node to inspect
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
