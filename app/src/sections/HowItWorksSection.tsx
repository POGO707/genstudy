import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Upload, Cpu, BookOpen } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const HowItWorksSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  const steps = [
    {
      number: '01',
      title: 'Upload or type your topic',
      description:
        'Snap a problem or ask anything. We read the context and intent.',
      icon: Upload,
      color: 'teal',
    },
    {
      number: '02',
      title: 'We build a lesson',
      description:
        'Our pipeline plans steps, creates visuals, and writes explanations.',
      icon: Cpu,
      color: 'violet',
    },
    {
      number: '03',
      title: 'Learn your way',
      description:
        'Review notes, explore the map, watch the video—at your pace.',
      icon: BookOpen,
      color: 'amber',
    },
  ];

  useEffect(() => {
    const section = sectionRef.current;
    const title = titleRef.current;
    const cards = cardsRef.current;

    if (!section || !title || !cards) return;

    const cardElements = cards.querySelectorAll('.step-card');

    const ctx = gsap.context(() => {
      // Title animation
      gsap.fromTo(
        title,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: title,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // Cards animation
      cardElements.forEach((card, index) => {
        gsap.fromTo(
          card,
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 85%',
              toggleActions: 'play none none reverse',
            },
            delay: index * 0.12,
          }
        );
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="relative w-full py-20 lg:py-28 bg-navy-light border-t border-white/5 z-60"
    >
      <div className="w-full px-6 lg:px-12 xl:px-20">
        {/* Title */}
        <h2
          ref={titleRef}
          className="font-heading text-3xl lg:text-4xl text-foreground text-center mb-12 lg:mb-16 opacity-0"
        >
          How it <span className="text-gradient">works</span>
        </h2>

        {/* Steps */}
        <div
          ref={cardsRef}
          className="max-w-[860px] mx-auto space-y-5"
        >
          {steps.map((step) => (
            <div
              key={step.number}
              className="step-card glass-card rounded-[26px] p-6 lg:p-7 flex items-start gap-5 opacity-0"
            >
              {/* Number Badge */}
              <div
                className={`flex-shrink-0 w-12 h-12 rounded-xl bg-${step.color}/10 flex items-center justify-center`}
              >
                <span className={`font-heading font-bold text-${step.color}`}>
                  {step.number}
                </span>
              </div>

              {/* Content */}
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <step.icon className={`w-5 h-5 text-${step.color}`} />
                  <h3 className="font-heading text-lg lg:text-xl text-foreground">
                    {step.title}
                  </h3>
                </div>
                <p className="text-sm lg:text-base text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
