import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Search, ClipboardList, Image, MessageCircle, CheckCircle } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const PipelineSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const ribbonRef = useRef<HTMLDivElement>(null);
  const bridgesRef = useRef<HTMLDivElement>(null);

  const steps = [
    {
      label: 'Analyze',
      description: 'Break down the problem.',
      color: 'cyan',
      icon: Search,
    },
    {
      label: 'Plan',
      description: 'Build a learning path.',
      color: 'violet',
      icon: ClipboardList,
    },
    {
      label: 'Visualize',
      description: 'Create helpful diagrams.',
      color: 'amber',
      icon: Image,
    },
    {
      label: 'Teach',
      description: 'Explain step by step.',
      color: 'rose',
      icon: MessageCircle,
    },
    {
      label: 'Verify',
      description: 'Check and summarize.',
      color: 'teal',
      icon: CheckCircle,
    },
  ];

  useEffect(() => {
    const section = sectionRef.current;
    const title = titleRef.current;
    const ribbon = ribbonRef.current;
    const bridges = bridgesRef.current;

    if (!section || !title || !ribbon || !bridges) return;

    const cards = ribbon.querySelectorAll('.pipeline-step-card');
    const bridgeElements = bridges.querySelectorAll('.bridge');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=130%',
          pin: true,
          scrub: 0.6,
          onLeaveBack: () => {
            // Reset all elements when scrolling back to top
            gsap.set([title, ribbon, ...cards, ...bridgeElements], {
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
        title,
        { y: '-6vh', opacity: 0 },
        { y: 0, opacity: 1, ease: 'power2.out' },
        0
      );

      tl.fromTo(
        ribbon,
        { scale: 0.92, opacity: 0 },
        { scale: 1, opacity: 1, ease: 'power2.out' },
        0.05
      );

      cards.forEach((card, i) => {
        tl.fromTo(
          card,
          { y: '10vh', opacity: 0 },
          { y: 0, opacity: 1, ease: 'power2.out' },
          0.08 + i * 0.03
        );
      });

      bridgeElements.forEach((bridge, i) => {
        tl.fromTo(
          bridge,
          { scaleX: 0 },
          { scaleX: 1, ease: 'power2.out' },
          0.15 + i * 0.03
        );
      });

      // Phase 2: SETTLE (30-70%) - Hold position

      // Phase 3: EXIT (70-100%)
      tl.fromTo(
        ribbon,
        { x: 0, opacity: 1 },
        { x: '-18vw', opacity: 0.25, ease: 'power2.in' },
        0.7
      );

      tl.fromTo(
        title,
        { y: 0, opacity: 1 },
        { y: '-4vh', opacity: 0.2, ease: 'power2.in' },
        0.75
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="pipeline"
      className="relative w-full h-screen flex items-center justify-center overflow-hidden z-10"
    >
      <div className="w-full px-6 lg:px-12">
        {/* Section Title */}
        <h2
          ref={titleRef}
          className="font-heading text-2xl sm:text-3xl lg:text-4xl text-foreground text-center mb-12 lg:mb-16 opacity-0"
        >
          A 5-step teaching pipeline—
          <span className="text-gradient">built for real understanding.</span>
        </h2>

        {/* Pipeline Ribbon */}
        <div
          ref={ribbonRef}
          className="relative max-w-[1200px] mx-auto opacity-0"
        >
          {/* Steps Container */}
          <div className="flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-0">
            {steps.map((step, index) => (
              <div key={step.label} className="flex items-center w-full lg:w-auto">
                {/* Step Card */}
                <div
                  className={`pipeline-step-card pipeline-card w-full lg:w-[180px] xl:w-[200px] h-[160px] lg:h-[180px] opacity-0`}
                >
                  {/* Color Dot */}
                  <div
                    className={`w-2.5 h-2.5 rounded-full bg-${step.color}`}
                  />

                  {/* Icon */}
                  <div
                    className={`w-12 h-12 rounded-2xl bg-${step.color}/10 flex items-center justify-center`}
                  >
                    <step.icon className={`w-6 h-6 text-${step.color}`} />
                  </div>

                  {/* Label */}
                  <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                    {step.label}
                  </span>

                  {/* Description */}
                  <p className="text-sm text-foreground text-center px-2">
                    {step.description}
                  </p>
                </div>

                {/* Bridge (hidden on mobile, shown between cards) */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:block w-6 xl:w-8 h-[2px] bg-white/10 mx-1" />
                )}
              </div>
            ))}
          </div>

          {/* Bridges Container (for animation) */}
          <div
            ref={bridgesRef}
            className="hidden lg:flex absolute top-1/2 left-0 right-0 -translate-y-1/2 justify-center pointer-events-none"
          >
            {steps.slice(0, -1).map((_, index) => (
              <div
                key={index}
                className="bridge w-6 xl:w-8 h-[2px] bg-gradient-to-r from-white/20 to-white/20 mx-[90px] xl:mx-[100px] origin-left"
                style={{ transform: 'scaleX(0)' }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-teal/5 rounded-full blur-[120px] pointer-events-none" />
    </section>
  );
};

export default PipelineSection;
