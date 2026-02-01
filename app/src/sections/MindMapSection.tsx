import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { GitBranch } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const MindMapSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const nodes = [
    { id: 'center', label: 'Right Triangle', x: 50, y: 50, size: 'lg' },
    { id: 'sides', label: 'Sides', x: 20, y: 25, size: 'sm' },
    { id: 'angles', label: 'Angles', x: 80, y: 25, size: 'sm' },
    { id: 'hypotenuse', label: 'Hypotenuse', x: 15, y: 70, size: 'sm' },
    { id: 'applications', label: 'Applications', x: 85, y: 70, size: 'sm' },
  ];

  const connections = [
    { from: 'center', to: 'sides' },
    { from: 'center', to: 'angles' },
    { from: 'center', to: 'hypotenuse' },
    { from: 'center', to: 'applications' },
  ];

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    const caption = captionRef.current;
    const svg = svgRef.current;

    if (!section || !frame || !caption || !svg) return;

    const centerNode = frame.querySelector('.center-node');
    const surroundingNodes = frame.querySelectorAll('.surrounding-node');
    const connectors = svg.querySelectorAll('.connector');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=130%',
          pin: true,
          scrub: 0.6,
          onLeaveBack: () => {
            gsap.set([frame, caption, centerNode, ...surroundingNodes, ...connectors], {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
            });
          },
        },
      });

      // Phase 1: ENTRANCE (0-30%)
      tl.fromTo(
        frame,
        { y: '18vh', scale: 0.92, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, ease: 'power2.out' },
        0
      );

      tl.fromTo(
        centerNode,
        { scale: 0.7, opacity: 0 },
        { scale: 1, opacity: 1, ease: 'back.out(1.6)' },
        0.08
      );

      surroundingNodes.forEach((node, i) => {
        tl.fromTo(
          node,
          { y: '6vh', opacity: 0 },
          { y: 0, opacity: 1, ease: 'power2.out' },
          0.12 + i * 0.04
        );
      });

      connectors.forEach((connector, i) => {
        tl.fromTo(
          connector,
          { strokeDashoffset: 200 },
          { strokeDashoffset: 0, ease: 'power2.out' },
          0.15 + i * 0.03
        );
      });

      tl.fromTo(
        caption,
        { opacity: 0 },
        { opacity: 1, ease: 'power2.out' },
        0.2
      );

      // Phase 3: EXIT (70-100%)
      tl.fromTo(
        frame,
        { x: 0, opacity: 1 },
        { x: '-18vw', opacity: 0.25, ease: 'power2.in' },
        0.7
      );

      tl.fromTo(
        caption,
        { opacity: 1 },
        { opacity: 0, ease: 'power2.in' },
        0.85
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative w-full h-screen flex items-center justify-center overflow-hidden z-30"
    >
      <div className="w-full px-6 lg:px-12 flex flex-col items-center">
        {/* Output Frame */}
        <div
          ref={frameRef}
          className="output-frame border-violet-glow shadow-glow-violet w-full max-w-[1180px] h-[60vh] lg:h-[66vh] relative opacity-0"
        >
          {/* Header */}
          <div className="absolute top-4 lg:top-6 left-4 lg:left-6 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet/10 flex items-center justify-center">
              <GitBranch className="w-5 h-5 text-violet" />
            </div>
            <span className="font-heading text-lg text-foreground">
              Mind Map
            </span>
          </div>

          {/* Mind Map SVG */}
          <svg
            ref={svgRef}
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Connections */}
            {connections.map((conn, index) => {
              const fromNode = nodes.find((n) => n.id === conn.from);
              const toNode = nodes.find((n) => n.id === conn.to);
              if (!fromNode || !toNode) return null;

              return (
                <line
                  key={index}
                  className="connector"
                  x1={fromNode.x}
                  y1={fromNode.y}
                  x2={toNode.x}
                  y2={toNode.y}
                  stroke="rgba(167, 139, 250, 0.4)"
                  strokeWidth="0.3"
                  strokeDasharray="200"
                  strokeDashoffset="200"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>

          {/* Nodes */}
          <div className="absolute inset-0">
            {nodes.map((node) => (
              <div
                key={node.id}
                className={`absolute transform -translate-x-1/2 -translate-y-1/2 ${
                  node.id === 'center' ? 'center-node' : 'surrounding-node'
                }`}
                style={{
                  left: `${node.x}%`,
                  top: `${node.y}%`,
                }}
              >
                <div
                  className={`flex items-center justify-center rounded-full border transition-all ${
                    node.size === 'lg'
                      ? 'w-24 h-24 lg:w-32 lg:h-32 bg-violet/15 border-violet/30'
                      : 'w-16 h-16 lg:w-20 lg:h-20 bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <span
                    className={`text-center font-medium leading-tight ${
                      node.size === 'lg'
                        ? 'text-sm lg:text-base text-violet'
                        : 'text-xs lg:text-sm text-muted-foreground'
                    }`}
                  >
                    {node.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Caption */}
        <p
          ref={captionRef}
          className="mt-8 text-sm lg:text-base text-muted-foreground opacity-0"
        >
          <span className="text-violet font-medium">Mind Map</span> — see how
          ideas connect.
        </p>
      </div>

      {/* Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-violet/5 rounded-full blur-[100px] pointer-events-none" />
    </section>
  );
};

export default MindMapSection;
