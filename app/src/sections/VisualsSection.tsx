import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Images } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const VisualsSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    const caption = captionRef.current;

    if (!section || !frame || !caption) return;

    const leftImage = frame.querySelector('.left-image');
    const rightTopImage = frame.querySelector('.right-top-image');
    const rightBottomImage = frame.querySelector('.right-bottom-image');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=130%',
          pin: true,
          scrub: 0.6,
          onLeaveBack: () => {
            gsap.set([frame, caption, leftImage, rightTopImage, rightBottomImage], {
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
        leftImage,
        { x: '-6vw', opacity: 0 },
        { x: 0, opacity: 1, ease: 'power2.out' },
        0.08
      );

      tl.fromTo(
        rightTopImage,
        { x: '6vw', opacity: 0 },
        { x: 0, opacity: 1, ease: 'power2.out' },
        0.12
      );

      tl.fromTo(
        rightBottomImage,
        { x: '6vw', opacity: 0 },
        { x: 0, opacity: 1, ease: 'power2.out' },
        0.16
      );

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
        { x: '18vw', opacity: 0.25, ease: 'power2.in' },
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
      className="relative w-full h-screen flex items-center justify-center overflow-hidden z-40"
    >
      <div className="w-full px-6 lg:px-12 flex flex-col items-center">
        {/* Output Frame */}
        <div
          ref={frameRef}
          className="output-frame border-amber-glow shadow-glow-amber w-full max-w-[1180px] h-[60vh] lg:h-[66vh] p-4 lg:p-6 opacity-0"
        >
          {/* Header */}
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-amber/10 flex items-center justify-center">
              <Images className="w-5 h-5 text-amber" />
            </div>
            <span className="font-heading text-lg text-foreground">
              Visuals
            </span>
          </div>

          {/* Image Grid */}
          <div className="flex gap-3 lg:gap-4 h-[calc(100%-60px)]">
            {/* Left Large Image */}
            <div className="left-image w-[58%] h-full rounded-2xl overflow-hidden">
              <img
                src="/visuals-left.jpg"
                alt="Study materials"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Right Column */}
            <div className="w-[42%] h-full flex flex-col gap-3 lg:gap-4">
              {/* Top Right Image */}
              <div className="right-top-image h-1/2 rounded-2xl overflow-hidden">
                <img
                  src="/visuals-right-top.jpg"
                  alt="Student studying"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Bottom Right Image */}
              <div className="right-bottom-image h-1/2 rounded-2xl overflow-hidden">
                <img
                  src="/visuals-right-bottom.jpg"
                  alt="Textbooks with notes"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Caption */}
        <p
          ref={captionRef}
          className="mt-8 text-sm lg:text-base text-muted-foreground opacity-0"
        >
          <span className="text-amber font-medium">Visuals</span> — diagrams +
          real-world context, instantly.
        </p>
      </div>

      {/* Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-amber/5 rounded-full blur-[100px] pointer-events-none" />
    </section>
  );
};

export default VisualsSection;
