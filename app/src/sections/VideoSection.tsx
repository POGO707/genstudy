import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Play, Video, Clock } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const VideoSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    const caption = captionRef.current;

    if (!section || !frame || !caption) return;

    const thumbnail = frame.querySelector('.video-thumbnail');
    const playButton = frame.querySelector('.play-button');
    const controls = frame.querySelector('.video-controls');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=130%',
          pin: true,
          scrub: 0.6,
          onLeaveBack: () => {
            gsap.set([frame, caption, thumbnail, playButton, controls], {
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
        thumbnail,
        { scale: 1.06, opacity: 0 },
        { scale: 1, opacity: 1, ease: 'power2.out' },
        0.08
      );

      tl.fromTo(
        playButton,
        { scale: 0.8, opacity: 0 },
        { scale: 1, opacity: 1, ease: 'back.out(1.6)' },
        0.12
      );

      tl.fromTo(
        controls,
        { y: '3vh', opacity: 0 },
        { y: 0, opacity: 1, ease: 'power2.out' },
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
        { y: 0, scale: 1, opacity: 1 },
        { y: '-10vh', scale: 0.96, opacity: 0.2, ease: 'power2.in' },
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
      className="relative w-full h-screen flex items-center justify-center overflow-hidden z-50"
    >
      <div className="w-full px-6 lg:px-12 flex flex-col items-center">
        {/* Output Frame */}
        <div
          ref={frameRef}
          className="output-frame border-rose-glow shadow-glow-rose w-full max-w-[1180px] h-[60vh] lg:h-[66vh] relative opacity-0 overflow-hidden"
        >
          {/* Video Thumbnail */}
          <div className="video-thumbnail absolute inset-0">
            <img
              src="/video-thumbnail.jpg"
              alt="Video lesson"
              className="w-full h-full object-cover"
            />
            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/20 to-transparent" />
          </div>

          {/* Header */}
          <div className="absolute top-4 lg:top-6 left-4 lg:left-6 flex items-center gap-3 z-10">
            <div className="w-10 h-10 rounded-xl bg-rose/10 flex items-center justify-center">
              <Video className="w-5 h-5 text-rose" />
            </div>
            <span className="font-heading text-lg text-foreground">
              Video Lesson
            </span>
          </div>

          {/* Play Button */}
          <div className="play-button absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
            <button className="w-16 h-16 lg:w-20 lg:h-20 rounded-full border-2 border-white/80 flex items-center justify-center hover:scale-110 transition-transform bg-black/20 backdrop-blur-sm">
              <Play className="w-7 h-7 lg:w-8 lg:h-8 text-white fill-white ml-1" />
            </button>
          </div>

          {/* Video Controls */}
          <div className="video-controls absolute bottom-4 lg:bottom-6 left-4 lg:left-6 right-4 lg:right-6 z-10">
            {/* Progress Bar */}
            <div className="w-full h-1 bg-white/20 rounded-full mb-3 overflow-hidden">
              <div className="w-1/3 h-full bg-rose rounded-full" />
            </div>

            {/* Time & Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-white/80">
                <Clock className="w-4 h-4" />
                <span>2:34 / 4:12</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs text-white/60 px-2 py-1 rounded bg-white/10">
                  720p
                </span>
                <span className="text-xs text-white/60">CC</span>
              </div>
            </div>
          </div>
        </div>

        {/* Caption */}
        <div
          ref={captionRef}
          className="mt-8 text-center opacity-0"
        >
          <p className="text-sm lg:text-base text-muted-foreground">
            <span className="text-rose font-medium">Video Lesson</span> —
            narrated walkthrough, like a tutor at your desk.
          </p>
          <p className="text-xs text-muted-foreground/60 mt-2 flex items-center justify-center gap-1">
            <Clock className="w-3 h-3" />
            2–6 minutes • auto-generated from your topic
          </p>
        </div>
      </div>

      {/* Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-rose/5 rounded-full blur-[100px] pointer-events-none" />
    </section>
  );
};

export default VideoSection;
