import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FileText, BookOpen, Calculator, Lightbulb } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const NotesSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);

  const sidebarItems = [
    { label: 'Concept', icon: BookOpen },
    { label: 'Formula', icon: Calculator },
    { label: 'Example', icon: Lightbulb },
  ];

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    const caption = captionRef.current;

    if (!section || !frame || !caption) return;

    const sidebarElements = frame.querySelectorAll('.sidebar-item');
    const contentLines = frame.querySelectorAll('.content-line');
    const thumbnails = frame.querySelectorAll('.thumb-item');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=130%',
          pin: true,
          scrub: 0.6,
          onLeaveBack: () => {
            gsap.set([frame, caption, ...sidebarElements, ...contentLines, ...thumbnails], {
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

      sidebarElements.forEach((item, i) => {
        tl.fromTo(
          item,
          { x: '-4vw', opacity: 0 },
          { x: 0, opacity: 1, ease: 'power2.out' },
          0.08 + i * 0.04
        );
      });

      contentLines.forEach((line, i) => {
        tl.fromTo(
          line,
          { y: '3vh', opacity: 0 },
          { y: 0, opacity: 1, ease: 'power2.out' },
          0.12 + i * 0.03
        );
      });

      thumbnails.forEach((thumb, i) => {
        tl.fromTo(
          thumb,
          { y: '2vh', opacity: 0 },
          { y: 0, opacity: 1, ease: 'power2.out' },
          0.2 + i * 0.03
        );
      });

      tl.fromTo(
        caption,
        { opacity: 0 },
        { opacity: 1, ease: 'power2.out' },
        0.18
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
      id="features"
      className="relative w-full h-screen flex items-center justify-center overflow-hidden z-20"
    >
      <div className="w-full px-6 lg:px-12 flex flex-col items-center">
        {/* Output Frame */}
        <div
          ref={frameRef}
          className="output-frame border-cyan-glow shadow-glow-cyan w-full max-w-[1180px] h-[60vh] lg:h-[66vh] opacity-0"
        >
          <div className="flex h-full">
            {/* Sidebar */}
            <div className="w-[26%] h-full border-r border-white/5 p-4 lg:p-6 flex flex-col gap-3">
              {sidebarItems.map((item, index) => (
                <div
                  key={item.label}
                  className={`sidebar-item flex items-center gap-3 p-3 lg:p-4 rounded-xl cursor-pointer transition-all ${
                    index === 0
                      ? 'bg-cyan/10 border border-cyan/20'
                      : 'bg-white/5 border border-white/5 hover:bg-white/10'
                  }`}
                >
                  <item.icon
                    className={`w-5 h-5 ${
                      index === 0 ? 'text-cyan' : 'text-muted-foreground'
                    }`}
                  />
                  <span
                    className={`text-sm font-medium ${
                      index === 0 ? 'text-foreground' : 'text-muted-foreground'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Content Area */}
            <div className="w-[74%] h-full p-4 lg:p-8 overflow-auto">
              {/* Header */}
              <div className="content-line flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-cyan/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-cyan" />
                </div>
                <h3 className="font-heading text-xl lg:text-2xl text-foreground">
                  Pythagorean Theorem
                </h3>
              </div>

              {/* Content Lines */}
              <div className="space-y-4">
                <div className="content-line">
                  <p className="text-sm lg:text-base text-muted-foreground leading-relaxed">
                    In a right triangle, the square of the hypotenuse equals the sum
                    of the squares of the other two sides.
                  </p>
                </div>

                <div className="content-line p-4 lg:p-5 rounded-xl bg-cyan/5 border border-cyan/10">
                  <p className="font-heading text-lg lg:text-xl text-cyan mb-2">
                    a² + b² = c²
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Where c is the hypotenuse, a and b are the legs.
                  </p>
                </div>

                <div className="content-line">
                  <p className="text-sm lg:text-base text-muted-foreground leading-relaxed">
                    Use this formula to find missing side lengths in any right
                    triangle. It's fundamental to trigonometry and geometry.
                  </p>
                </div>

                {/* Thumbnail Row */}
                <div className="content-line pt-4">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
                    Related visuals
                  </p>
                  <div className="flex gap-3">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="thumb-item w-20 h-14 lg:w-24 lg:h-16 rounded-lg bg-white/5 border border-white/10 overflow-hidden"
                      >
                        <img
                          src="/notes-thumb.jpg"
                          alt={`Visual ${i}`}
                          className="w-full h-full object-cover opacity-60"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Caption */}
        <p
          ref={captionRef}
          className="mt-8 text-sm lg:text-base text-muted-foreground opacity-0"
        >
          <span className="text-cyan font-medium">Smart Notes</span> — concise,
          visual, easy to review.
        </p>
      </div>

      {/* Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-cyan/5 rounded-full blur-[100px] pointer-events-none" />
    </section>
  );
};

export default NotesSection;
