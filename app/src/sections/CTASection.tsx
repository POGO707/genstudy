import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Sparkles } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const CTASection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const content = contentRef.current;

    if (!section || !content) return;

    const headline = content.querySelector('.cta-headline');
    const subheadline = content.querySelector('.cta-subheadline');
    const button = content.querySelector('.cta-button');

    const ctx = gsap.context(() => {
      gsap.fromTo(
        headline,
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 70%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      gsap.fromTo(
        subheadline,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 65%',
            toggleActions: 'play none none reverse',
          },
          delay: 0.1,
        }
      );

      gsap.fromTo(
        button,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 60%',
            toggleActions: 'play none none reverse',
          },
          delay: 0.2,
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="cta"
      className="relative w-full py-24 lg:py-32 z-80"
    >
      {/* Background Gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, rgba(45,212,191,0.12), transparent 60%)',
        }}
      />

      <div className="w-full px-6 lg:px-12 xl:px-20">
        <div
          ref={contentRef}
          className="max-w-2xl mx-auto text-center"
        >
          {/* Headline */}
          <h2 className="cta-headline font-heading text-3xl sm:text-4xl lg:text-5xl text-foreground mb-6 opacity-0">
            Ready to actually{' '}
            <span className="text-gradient">understand</span> it?
          </h2>

          {/* Subheadline */}
          <p className="cta-subheadline text-lg lg:text-xl text-muted-foreground mb-10 opacity-0">
            Start free. No credit card. One upload away.
          </p>

          {/* CTA Button */}
          <a
            href="#"
            className="cta-button btn-primary inline-flex items-center gap-2 text-base lg:text-lg px-8 py-4 opacity-0"
          >
            <Sparkles className="w-5 h-5" />
            Start learning free
            <ArrowRight className="w-5 h-5" />
          </a>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
