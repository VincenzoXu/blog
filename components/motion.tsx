"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";

const motionAllowed = "(prefers-reduced-motion: no-preference)";

export function canAnimate() {
  return window.matchMedia(motionAllowed).matches;
}

// React 19 calls the cleanup returned by a ref on replacement and unmount.
// All content is visible before hydration and when motion is disabled.
function entrance(animate: (node: HTMLElement) => void) {
  return (node: HTMLElement | null) => {
    if (!node || !canAnimate()) return;
    const media = gsap.matchMedia();
    media.add(motionAllowed, () => animate(node));
    return () => media.revert();
  };
}

export const enterIntro = entrance((node) => {
  const intro = gsap
    .timeline({ defaults: { ease: "expo.out", clearProps: "transform,opacity" } })
    .from(node.querySelectorAll(".intro > *"), { y: 14, duration: 0.65, stagger: 0.07 })
    .from(
      node.querySelector("h1 span"),
      { scale: 0, rotation: -35, duration: 0.35, ease: "back.out(2)" },
      0.2,
    );
  // The orbit and the stack move as a unit. Individual covers can turn immediately.
  const prints = node.querySelector(".prints");
  if (prints) intro.from(prints, { y: 12, rotation: 2, duration: 0.78 }, 0);
});

export const enterCaption = entrance((node) => {
  gsap.from(node, {
    y: 5,
    opacity: 0,
    duration: 0.24,
    ease: "power2.out",
    clearProps: "transform,opacity",
  });
});

export function moveMarker(previous: HTMLElement, next: HTMLElement) {
  if (!canAnimate() || previous === next) return;
  const offset = previous.getBoundingClientRect().left - next.getBoundingClientRect().left;
  const tween = gsap.fromTo(
    next,
    { "--marker-x": offset + "px" },
    { "--marker-x": "0px", duration: 0.38, ease: "power3.out", clearProps: "--marker-x" },
  );
  return () => {
    tween.revert();
  };
}

export function highlightSection(heading: HTMLElement) {
  if (!canAnimate()) return;
  const tween = gsap.from(heading, {
    color: getComputedStyle(heading).getPropertyValue("--accent").trim(),
    duration: 0.65,
    ease: "power2.out",
    clearProps: "color",
  });
  return () => tween.revert();
}

// Match the same cover across slots. Measure before writing transforms so a
// poster can move to the front without squeezing it into the album's shape.
export function turnPages(stage: HTMLElement, direction: number, finish: () => void) {
  const preference = window.matchMedia(motionAllowed);
  preference.addEventListener("change", finish);
  const context = gsap.context(() => {
    const previous = new Map(
      Array.from(
        stage.querySelectorAll<HTMLElement>(".outgoing > [data-cover]"),
        (node) => [node.dataset.cover, node] as const,
      ),
    );
    const timeline = gsap.timeline({ onComplete: finish });
    timeline.to(
      stage.querySelector(".orbit"),
      {
        rotation: -4 * direction,
        transformOrigin: "50% 50%",
        yoyo: true,
        repeat: 1,
        duration: 0.28,
        ease: "sine.inOut",
      },
      0,
    );
    for (const next of stage.querySelectorAll<HTMLElement>(":scope > [data-cover]")) {
      const old = previous.get(next.dataset.cover);
      const front = next.classList.contains("main-print");
      if (!old) {
        timeline.from(
          next,
          {
            xPercent: (front ? 28 : 8) * direction,
            y: 10,
            scale: 0.92,
            opacity: 0,
            duration: 0.41,
            ease: "power3.out",
          },
          0.09,
        );
        continue;
      }
      previous.delete(next.dataset.cover);
      if (old.className === next.className) continue;
      const x = old.offsetLeft - next.offsetLeft + (old.offsetWidth - next.offsetWidth) / 2;
      const y = old.offsetTop - next.offsetTop + (old.offsetHeight - next.offsetHeight) / 2;
      if (old.classList.contains("main-print")) timeline.set(next, { zIndex: 2 }, 0);
      timeline.from(
        next,
        {
          x,
          y,
          scale: old.offsetWidth / next.offsetWidth,
          rotation: gsap.getProperty(old, "rotation"),
          duration: 0.54,
          ease: "power3.inOut",
        },
        0,
      );
      // Lift the incoming cover above the stack once it starts moving.
      if (front) timeline.set(next, { zIndex: 4 }, 0.13);
    }
    for (const old of previous.values()) {
      timeline.set(old, { visibility: "visible" }, 0).to(
        old,
        {
          opacity: 0,
          xPercent: (old.classList.contains("main-print") ? -24 : -8) * direction,
          y: 8,
          scale: 0.94,
          duration: 0.22,
          ease: "power2.inOut",
        },
        0.12,
      );
    }
  });
  return () => {
    preference.removeEventListener("change", finish);
    context.revert();
  };
}

export const enterPanel = entrance((node) => {
  gsap.from(node, {
    y: "+=9",
    opacity: 0,
    duration: 0.26,
    ease: "power3.out",
    clearProps: "transform,opacity",
  });
});

// Delegate pointer feedback so the article list can stay a Server Component.
export function InteractionMotion() {
  const pathname = usePathname();
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add(motionAllowed + " and (hover: hover)", () => {
      const active = new Set<Element>();
      function move(target: Element | null, over: boolean, values: gsap.TweenVars) {
        if (!target) return;
        active.add(target);
        gsap.to(target, {
          ...values,
          overwrite: "auto",
          ease: "power2.out",
          duration: over ? 0.32 : 0.23,
          onComplete() {
            if (!over) {
              gsap.set(target, { clearProps: "transform" });
              active.delete(target);
            }
          },
        });
      }
      function hover(event: PointerEvent | FocusEvent) {
        if (
          !(event.target instanceof Element) ||
          ("pointerType" in event && event.pointerType === "touch")
        )
          return;
        const link = event.target.closest("a, button");
        if (!link || (event.relatedTarget instanceof Node && link.contains(event.relatedTarget)))
          return;
        const over = event.type === "pointerover" || event.type === "focusin";
        if (event.type === "focusin" && !link.matches(":focus-visible")) return;
        if (link.matches(".prints > [data-cover]")) {
          move(link.querySelector(".print"), over, { y: over ? -6 : 0 });
        }
        if (link.matches(".life-tile")) {
          move(link.querySelector(".life-art"), over, {
            y: over ? -4 : 0,
            scale: over ? 1.035 : 1,
          });
        }
        if (link.matches(".post-row")) {
          move(link.querySelector("img"), over, { scale: over ? 1.05 : 1 });
        }
        if (link.matches(".post-row, .section-title a, .shelf figcaption a")) {
          move(link.querySelector(":scope > svg"), over, {
            x: over ? 4 : 0,
            y: over && !link.matches(".section-title a") ? -3 : 0,
          });
        }
        if (link.matches(".project-link")) {
          const print = link.querySelector(".mini-postcard, .mini-palette, .mini-terminal");
          move(print, over, {
            rotation: over ? 0 : print?.matches(".mini-postcard") ? -7 : 5,
            scale: over ? 1.06 : 1,
          });
        }
        if (link.matches(".brand"))
          move(link.querySelector(".brand-icon"), over, { scale: over ? 1.05 : 1 });
        if (link.matches(".icon-button")) {
          for (const icon of link.querySelectorAll("svg")) {
            move(icon, over, { rotation: over ? 16 : 0 });
          }
        } else if (link.matches(".studio-picker button, .search-trigger, .to-top")) {
          move(link.querySelector("svg") ?? link, over, { y: over ? -2 : 0 });
        }
      }
      document.addEventListener("pointerover", hover);
      document.addEventListener("pointerout", hover);
      document.addEventListener("focusin", hover);
      document.addEventListener("focusout", hover);
      return () => {
        document.removeEventListener("pointerover", hover);
        document.removeEventListener("pointerout", hover);
        document.removeEventListener("focusin", hover);
        document.removeEventListener("focusout", hover);
        for (const target of active) {
          gsap.killTweensOf(target);
          gsap.set(target, { clearProps: "transform" });
        }
      };
    });
    return () => media.revert();
  }, [pathname]);
  return null;
}

export function ReadingProgress() {
  return <div aria-hidden className="reading-progress" ref={trackReading} />;
}

function trackReading(bar: HTMLDivElement | null) {
  const prose = bar?.closest("article")?.querySelector(".prose");
  if (!bar || !prose) return;
  const media = gsap.matchMedia();
  media.add(motionAllowed, () => {
    const scale = gsap.quickTo(bar, "scaleX", { duration: 0.2, ease: "power2.out" });
    const update = () => {
      const end = prose.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      scale(end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  });
  return () => media.revert();
}
