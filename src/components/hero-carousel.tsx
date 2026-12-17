"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const slides = [
  { title: "Build practical tech skills. Grow your future.", image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1400&q=85", alt: "Learner studying technology on a laptop" },
  { title: "Turn knowledge into practical skills.", image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=85", alt: "Students learning and collaborating together" },
  { title: "Prepare for opportunities in technology.", image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=85", alt: "Technology team collaborating around a laptop" },
];

export function HeroCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef<number | null>(null);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % slides.length), 6500);
    return () => window.clearInterval(timer);
  }, [paused]);
  const slide = slides[active];
  const move = (direction: number) => setActive((current) => (current + direction + slides.length) % slides.length);
  return (
    <section className="hero hero-refined" aria-roledescription="carousel" aria-label="SkillKonnect highlights">
      <div className="wrap hero-refined-inner">
        <div className="hero-refined-media"
          onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX ?? null; }}
          onTouchEnd={(event) => {
            if (touchStart.current === null) return;
            const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
            if (Math.abs(delta) > 45) move(delta < 0 ? 1 : -1);
            touchStart.current = null;
          }}>
          <img key={slide.image} src={slide.image} alt={slide.alt} className="hero-refined-image" />
          <button type="button" className="hero-side-arrow hero-side-arrow-left" onClick={() => move(-1)} aria-label="Previous slide">‹</button>
          <button type="button" className="hero-side-arrow hero-side-arrow-right" onClick={() => move(1)} aria-label="Next slide">›</button>
          <div className="hero-controls">
            <button type="button" className="hero-pause" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Play automatic slides" : "Pause automatic slides"}>{paused ? "Play" : "Pause"}</button>
            <div className="hero-dots" role="group" aria-label="Choose slide">
              {slides.map((item, index) => <button key={item.title} type="button" onClick={() => setActive(index)} aria-label={"Show slide " + (index + 1)} aria-current={active === index ? "true" : undefined} className={active === index ? "is-active" : ""} />)}
            </div>
          </div>
        </div>
        <div className="hero-refined-copy" aria-live="polite" aria-atomic="true">
          <h1>{slide.title}</h1>
          <div className="flex flex-wrap gap-3">
            <Link className="btn btn-on-dark" href="/catalogue">Explore courses</Link>
            <Link className="btn btn-on-dark-ghost" href="/signup">Get started</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
