"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const slides = [
  {
    eyebrow: "A Leenkonnect company",
    title: "Build practical tech skills. Grow your future.",
    body: "Learn technology through practical, beginner-friendly courses designed to help you build real workplace skills.",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1400&q=85",
    alt: "Learner studying technology on a laptop",
  },
  {
    eyebrow: "Learn by doing",
    title: "Turn knowledge into practical skills.",
    body: "Follow guided lessons, practise with real-world tasks and build confidence one step at a time.",
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=85",
    alt: "Students learning and collaborating together",
  },
  {
    eyebrow: "Your next step starts here",
    title: "Prepare for opportunities in technology.",
    body: "Explore beginner-friendly courses and build a foundation for your technology career.",
    image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=85",
    alt: "Technology team collaborating around a laptop",
  },
];

export function HeroCarousel() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setActive((current) => (current + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, []);
  const slide = slides[active];
  const move = (direction: number) => setActive((current) => (current + direction + slides.length) % slides.length);

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="SkillKonnect highlights">
      <div className="wrap grid items-center gap-8 py-10 md:grid-cols-2 md:py-14">
        <div className="relative z-10" aria-live="polite" aria-atomic="true">
          <p className="text-sm font-semibold tracking-wide text-white">{slide.eyebrow}</p>
          <h1 className="mt-4 max-w-xl font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">{slide.title}</h1>
          <p className="mt-5 max-w-lg text-lg text-white">{slide.body}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="btn btn-on-dark" href="/catalogue">Explore courses</Link>
            <Link className="btn btn-on-dark-ghost" href="/signup">Get started</Link>
          </div>
          <div className="mt-7 flex items-center gap-3">
            <button type="button" className="btn btn-on-dark-ghost px-3" onClick={() => move(-1)} aria-label="Previous slide">‹</button>
            <div className="flex items-center gap-2" role="group" aria-label="Choose slide">
              {slides.map((item, index) => (
                <button key={item.title} type="button" onClick={() => setActive(index)} aria-label={`Show slide ${index + 1}`} aria-current={active === index ? "true" : undefined} className={active === index ? "h-2.5 w-7 rounded-full bg-white" : "h-2.5 w-2.5 rounded-full bg-white/50"} />
              ))}
            </div>
            <button type="button" className="btn btn-on-dark-ghost px-3" onClick={() => move(1)} aria-label="Next slide">›</button>
          </div>
        </div>
        <div className="relative">
          <img key={slide.image} src={slide.image} alt={slide.alt} className="h-64 w-full rounded-2xl object-cover shadow-2xl md:h-96" />
          <div className="absolute -bottom-4 -left-3 rounded-xl bg-white px-4 py-3 font-semibold text-navy shadow-lg sm:left-4">Learn. Build. Grow.</div>
        </div>
      </div>
    </section>
  );
}
