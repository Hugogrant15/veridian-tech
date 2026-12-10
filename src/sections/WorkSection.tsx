import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { CASE_STUDIES } from "../config/caseStudies";
import { CLIENT_PROJECTS, type ClientProject } from "../config/portfolio";
import { Accent, ArrowIcon, ArrowLink, BrowserFrame, SectionHeading, Shot } from "../components/ui";
import { useReducedMotion } from "../hooks/useReducedMotion";

const hostOf = (url: string) => new URL(url).host;

function ProjectCard({ project, index }: { project: ClientProject; index: number }) {
  const hasStudy = CASE_STUDIES.some((c) => c.id === project.id);
  const frameLabel = project.url ? hostOf(project.url) : (project.frameLabel ?? "Launching soon");
  const body = (
    <>
      <BrowserFrame label={frameLabel}>
        {project.image ? (
          <Shot
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 88vw"
            src={project.image}
            alt={`${project.name}: ${project.frameLabel ?? "website preview"}`}
            loading="lazy"
            className="shot absolute inset-0 size-full object-cover object-top"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-start justify-end gap-2 bg-night p-6">
            <div aria-hidden="true" className="absolute -top-20 -right-16 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(17_161_89/0.35),transparent)]" />
            <span className="relative font-serif text-3xl leading-tight text-pearl italic">{project.name}</span>
          </div>
        )}
      </BrowserFrame>
      <div className="flex flex-col gap-2 pt-5">
        <h3 className="text-xl font-medium tracking-[-0.01em] text-ink">{project.name}</h3>
        <p className="text-sm text-muted">
          {project.sector} · {project.location}
        </p>
        <p className="text-[15px] text-body">{project.built.join(" · ")}</p>
        {hasStudy ? (
          <span className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-semibold text-emerald-deep">
            Read the case study <ArrowIcon size={17} />
          </span>
        ) : (
          <span className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted">
            <Clock size={16} aria-hidden="true" /> Launching soon
          </span>
        )}
      </div>
    </>
  );

  return (
    <div
      className="reveal w-[86%] flex-shrink-0 snap-start md:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-4rem)/3)]"
      style={{ transitionDelay: `${index * 90}ms` }}
    >
      {hasStudy ? (
        <Link to={`/work/${project.id}`} aria-label={`${project.name}: read the case study`} className="work-card block rounded-xl">
          {body}
        </Link>
      ) : (
        <div className="work-card rounded-xl">{body}</div>
      )}
    </div>
  );
}

/** On the Work page the page header already says "Our work", so `heading={false}` skips the repeat. */
export function WorkSection({ showAllLink = true, heading = true }: { showAllLink?: boolean; heading?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const onScroll = () => {
      const firstCard = el.firstElementChild as HTMLElement | null;
      if (!firstCard) return;
      const step = firstCard.offsetWidth + 32;
      if (step <= 0) return;
      const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
      if (el.scrollLeft >= maxScroll - 8) {
        setActiveIndex(CLIENT_PROJECTS.length - 1);
        return;
      }
      const next = Math.min(
        CLIENT_PROJECTS.length - 1,
        Math.max(0, Math.round(el.scrollLeft / step)),
      );
      setActiveIndex(next);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToIndex = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(CLIENT_PROJECTS.length - 1, idx));
    const card = el.children.item(clamped) as HTMLElement | null;
    if (!card) return;
    el.scrollTo({
      left: card.offsetLeft,
      behavior: reducedMotion ? "auto" : "smooth",
    });
    setActiveIndex(clamped);
  };

  return (
    <section className="relative py-24 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {heading && (
          <div className="reveal mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="Our work"
              title={
                <>
                  Real businesses, <Accent>properly online.</Accent>
                </>
              }
              sub="Client websites and custom operational software we have designed and built."
            />
            {showAllLink && (
              <ArrowLink to="/work" className="flex-shrink-0 text-ink">
                See all our work
              </ArrowLink>
            )}
          </div>
        )}

        {/* Top-Right Carousel Controls & Dots */}
        <div className="mb-6 flex items-center justify-end gap-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Projects">
            {CLIENT_PROJECTS.map((project, i) => {
              const isActive = i === activeIndex;
              return (
                <button
                  key={project.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show ${project.name}`}
                  onClick={() => scrollToIndex(i)}
                  className={`h-2.5 rounded-full transition-all ${
                    isActive
                      ? "w-7 bg-emerald"
                      : "w-2.5 bg-line hover:bg-muted"
                  }`}
                />
              );
            })}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous project"
              disabled={activeIndex === 0}
              onClick={() => scrollToIndex(activeIndex - 1)}
              className="flex size-8 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-emerald hover:text-emerald-deep disabled:opacity-35"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next project"
              disabled={activeIndex === CLIENT_PROJECTS.length - 1}
              onClick={() => scrollToIndex(activeIndex + 1)}
              className="flex size-8 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-emerald hover:text-emerald-deep disabled:opacity-35"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Horizontal Scroll Track (3 cards visible on desktop, smooth snap scroll) */}
        <div
          ref={trackRef}
          className="flex gap-8 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {CLIENT_PROJECTS.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
