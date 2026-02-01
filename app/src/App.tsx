import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Navigation from './sections/Navigation';
import HeroSection from './sections/HeroSection';
import PipelineSection from './sections/PipelineSection';
import NotesSection from './sections/NotesSection';
import MindMapSection from './sections/MindMapSection';
import VisualsSection from './sections/VisualsSection';
import VideoSection from './sections/VideoSection';
import HowItWorksSection from './sections/HowItWorksSection';
import TestimonialsSection from './sections/TestimonialsSection';
import CTASection from './sections/CTASection';
import Footer from './sections/Footer';

gsap.registerPlugin(ScrollTrigger);

function App() {
  const mainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Global snap for pinned sections
    const setupGlobalSnap = () => {
      const pinned = ScrollTrigger.getAll()
        .filter(st => st.vars.pin)
        .sort((a, b) => a.start - b.start);
      
      const maxScroll = ScrollTrigger.maxScroll(window);
      if (!maxScroll || pinned.length === 0) return;

      const pinnedRanges = pinned.map(st => ({
        start: st.start / maxScroll,
        end: (st.end ?? st.start) / maxScroll,
        center: (st.start + ((st.end ?? st.start) - st.start) * 0.5) / maxScroll,
      }));

      ScrollTrigger.create({
        snap: {
          snapTo: (value: number) => {
            const inPinned = pinnedRanges.some(
              r => value >= r.start - 0.02 && value <= r.end + 0.02
            );
            if (!inPinned) return value;

            const target = pinnedRanges.reduce(
              (closest, r) =>
                Math.abs(r.center - value) < Math.abs(closest - value)
                  ? r.center
                  : closest,
              pinnedRanges[0]?.center ?? 0
            );
            return target;
          },
          duration: { min: 0.15, max: 0.35 },
          delay: 0,
          ease: 'power2.out',
        },
      });
    };

    // Delay to allow all section ScrollTriggers to initialize
    const timer = setTimeout(setupGlobalSnap, 500);

    return () => {
      clearTimeout(timer);
      ScrollTrigger.getAll().forEach(st => st.kill());
    };
  }, []);

  return (
    <div ref={mainRef} className="relative bg-navy min-h-screen dot-grid">
      {/* Persistent Navigation */}
      <Navigation />
      
      {/* Main Content */}
      <main className="relative">
        {/* Section 1: Hero - Not Pinned */}
        <HeroSection />
        
        {/* Section 2: Pipeline - Pinned */}
        <PipelineSection />
        
        {/* Section 3: Notes Output - Pinned */}
        <NotesSection />
        
        {/* Section 4: Mind Map Output - Pinned */}
        <MindMapSection />
        
        {/* Section 5: Visuals Output - Pinned */}
        <VisualsSection />
        
        {/* Section 6: Video Output - Pinned */}
        <VideoSection />
        
        {/* Section 7: How It Works - Not Pinned */}
        <HowItWorksSection />
        
        {/* Section 8: Testimonials - Not Pinned */}
        <TestimonialsSection />
        
        {/* Section 9: CTA + Footer - Not Pinned */}
        <CTASection />
        <Footer />
      </main>
    </div>
  );
}

export default App;
