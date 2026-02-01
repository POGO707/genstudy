import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Quote } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const TestimonialsSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  const testimonials = [
    {
      quote:
        "I actually understood the steps instead of copying answers. It's like having a patient tutor available 24/7.",
      name: 'Ayesha',
      role: 'High school student',
    },
    {
      quote:
        "The mind map helped me see connections I missed in class. Now I can visualize how concepts relate to each other.",
      name: 'Leo',
      role: 'Undergrad',
    },
    {
      quote:
        'I use the video to review before exams—super clear. The step-by-step explanations make complex topics simple.',
      name: 'Mei',
      role: 'Self-learner',
    },
  ];

  useEffect(() => {
    const section = sectionRef.current;
    const title = titleRef.current;
    const cards = cardsRef.current;

    if (!section || !title || !cards) return;

    const cardElements = cards.querySelectorAll('.testimonial-card');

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
          { y: 30, opacity: 0 },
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
            delay: index * 0.1,
          }
        );
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative w-full py-20 lg:py-28 z-70"
    >
      <div className="w-full px-6 lg:px-12 xl:px-20">
        {/* Title */}
        <h2
          ref={titleRef}
          className="font-heading text-3xl lg:text-4xl text-foreground text-center mb-12 lg:mb-16 opacity-0"
        >
          What <span className="text-gradient">learners</span> say
        </h2>

        {/* Testimonial Cards */}
        <div
          ref={cardsRef}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6 max-w-[1200px] mx-auto"
        >
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="testimonial-card glass-card rounded-[26px] p-6 lg:p-7 opacity-0"
            >
              {/* Quote Icon */}
              <div className="w-10 h-10 rounded-xl bg-teal/10 flex items-center justify-center mb-5">
                <Quote className="w-5 h-5 text-teal" />
              </div>

              {/* Quote Text */}
              <p className="text-sm lg:text-base text-foreground leading-relaxed mb-6">
                "{testimonial.quote}"
              </p>

              {/* Author */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal/30 to-violet/30 flex items-center justify-center">
                  <span className="font-heading font-semibold text-sm text-foreground">
                    {testimonial.name[0]}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {testimonial.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {testimonial.role}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
