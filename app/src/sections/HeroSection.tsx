import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Upload, Type, Sparkles } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const HeroSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subheadlineRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const microRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const headline = headlineRef.current;
    const subheadline = subheadlineRef.current;
    const cta = ctaRef.current;
    const card = cardRef.current;
    const micro = microRef.current;

    if (!section || !headline || !subheadline || !cta || !card || !micro) return;

    const ctx = gsap.context(() => {
      // Auto-play entrance animation on load
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });

      tl.fromTo(
        headline,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7 }
      )
        .fromTo(
          subheadline,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6 },
          '-=0.5'
        )
        .fromTo(
          cta,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6 },
          '-=0.4'
        )
        .fromTo(
          card,
          { x: '8vw', scale: 0.96, opacity: 0 },
          { x: 0, scale: 1, opacity: 1, duration: 0.9 },
          '-=0.7'
        )
        .fromTo(
          micro,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.5 },
          '-=0.4'
        );

      // Scroll-driven parallax for hero card
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.3,
        onUpdate: (self) => {
          gsap.to(card, {
            y: -self.progress * 32,
            opacity: 1 - self.progress * 0.15,
            duration: 0.1,
          });
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const pipelineSteps = [
    { label: 'Analyze', color: 'bg-cyan', icon: Sparkles },
    { label: 'Plan', color: 'bg-violet', icon: Sparkles },
    { label: 'Visualize', color: 'bg-amber', icon: Sparkles },
    { label: 'Teach', color: 'bg-rose', icon: Sparkles },
    { label: 'Verify', color: 'bg-teal', icon: Sparkles },
  ];

  return (
    <section
      ref={sectionRef}
      className="relative min-h-screen w-full flex items-center overflow-hidden pt-20"
    >
      {/* Background Gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 62% 42%, rgba(45,212,191,0.10), transparent 55%)',
        }}
      />

      <div className="w-full px-6 lg:px-12 xl:px-20 py-12 lg:py-0">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          {/* Left Content */}
          <div className="space-y-6 lg:space-y-8">
            <h1
              ref={headlineRef}
              className="font-heading text-4xl sm:text-5xl lg:text-6xl xl:text-[64px] text-foreground leading-[1.05] opacity-0"
            >
              Turn any question into a{' '}
              <span className="text-gradient">clear, visual lesson.</span>
            </h1>

            <p
              ref={subheadlineRef}
              className="text-lg lg:text-xl text-muted-foreground max-w-xl leading-relaxed opacity-0"
            >
              Upload a photo or type a topic. We'll analyze, plan, and teach—step
              by step.
            </p>

            <div ref={ctaRef} className="flex flex-wrap gap-4 opacity-0">
              <a href="#pipeline" className="btn-primary flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Upload a problem
              </a>
              <a href="#pipeline" className="btn-outline flex items-center gap-2">
                <Type className="w-5 h-5" />
                Type a topic
              </a>
            </div>

            <p
              ref={microRef}
              className="text-sm text-muted-foreground opacity-0"
            >
              Works for math, science, coding, languages, and more.
            </p>
          </div>

          {/* Right Content - Pipeline Preview Card */}
          <div
            ref={cardRef}
            className="relative opacity-0"
          >
            <div className="relative rounded-[36px] overflow-hidden glass-card shadow-card">
              {/* Card Background Image */}
              <div className="absolute inset-0">
                <img
                  src="/hero-pipeline-bg.jpg"
                  alt="Study environment"
                  className="w-full h-full object-cover opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/80 to-transparent" />
              </div>

              {/* Card Content */}
              <div className="relative p-6 lg:p-8">
                <p className="label-micro mb-6 text-teal">Teaching Pipeline</p>

                {/* Pipeline Steps */}
                <div className="flex flex-wrap gap-3">
                  {pipelineSteps.map((step, index) => (
                    <div
                      key={step.label}
                      className="pipeline-card flex-1 min-w-[100px]"
                      style={{ animationDelay: `${index * 0.06}s` }}
                    >
                      <div
                        className={`w-2 h-2 rounded-full ${step.color}`}
                      />
                      <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Preview Text */}
                <div className="mt-8 p-4 rounded-2xl bg-white/5 border border-white/5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-lg bg-teal/20 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-teal" />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      Your lesson is ready
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Pythagorean Theorem explained with diagrams, examples, and a
                    4-minute video.
                  </p>
                </div>
              </div>
            </div>

            {/* Glow Effect */}
            <div className="absolute -inset-4 bg-teal/10 rounded-[48px] blur-3xl -z-10 opacity-50" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
