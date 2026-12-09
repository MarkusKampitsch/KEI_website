(function () {
  'use strict';

  function initialiseTestimonials(carousel) {
    const track = carousel.querySelector('[data-testimonial-track]');
    const viewport = carousel.querySelector('[data-testimonial-viewport]');
    const originals = Array.from(carousel.querySelectorAll('[data-testimonial-slide]'));
    const dots = Array.from(carousel.querySelectorAll('[data-testimonial-dot]'));
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (!track || !viewport || originals.length < 2) return;

    const firstClone = originals[0].cloneNode(true);
    const lastClone = originals[originals.length - 1].cloneNode(true);
    firstClone.dataset.testimonialClone = 'true';
    lastClone.dataset.testimonialClone = 'true';
    firstClone.removeAttribute('data-testimonial-slide');
    lastClone.removeAttribute('data-testimonial-slide');
    firstClone.setAttribute('aria-hidden', 'true');
    lastClone.setAttribute('aria-hidden', 'true');
    track.appendChild(firstClone);
    track.insertBefore(lastClone, track.firstChild);

    let logicalIndex = 0;
    let trackIndex = 1;
    let timer = null;
    let isVisible = false;
    let pointerPaused = false;
    let focusPaused = false;
    let transitionRunning = false;
    let resizeTimer = null;

    function isReducedMotion() {
      return motionPreference.matches;
    }

    function setTrackPosition(animate) {
      track.style.transition = animate && !isReducedMotion()
        ? 'transform 450ms cubic-bezier(.4, 0, .2, 1)'
        : 'none';
      track.style.transform = 'translateX(-' + (trackIndex * 100) + '%)';
    }

    function updateInterface() {
      originals.forEach(function (slide, index) {
        slide.setAttribute('aria-hidden', index === logicalIndex ? 'false' : 'true');
      });

      dots.forEach(function (dot, index) {
        const active = index === logicalIndex;
        dot.classList.toggle('is-active', active);
        if (active) {
          dot.setAttribute('aria-current', 'true');
        } else {
          dot.removeAttribute('aria-current');
        }
      });
    }

    function updateMotionMode() {
      carousel.classList.toggle('reduced-motion', isReducedMotion());
    }

    function clearTimer() {
      if (timer) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    function canAdvance() {
      return isVisible && !pointerPaused && !focusPaused &&
        !isReducedMotion() && !document.hidden && !transitionRunning;
    }

    function scheduleNext() {
      clearTimer();
      if (!canAdvance()) return;

      const duration = Number(originals[logicalIndex].dataset.duration) || 24000;
      timer = window.setTimeout(function () {
        moveNext();
      }, duration);
    }

    function moveNext() {
      if (transitionRunning) return;
      clearTimer();
      logicalIndex = (logicalIndex + 1) % originals.length;
      trackIndex += 1;
      updateInterface();

      if (isReducedMotion()) {
        trackIndex = logicalIndex + 1;
        setTrackPosition(false);
        scheduleNext();
        return;
      }

      transitionRunning = true;
      setTrackPosition(true);
    }

    function measureViewport() {
      viewport.style.height = '';
      const maxHeight = Math.max.apply(null, Array.from(track.children).map(function (slide) {
        return Math.ceil(slide.getBoundingClientRect().height);
      }));
      if (maxHeight > 0) viewport.style.height = maxHeight + 'px';
    }

    track.addEventListener('transitionend', function (event) {
      if (event.propertyName !== 'transform') return;
      if (trackIndex === originals.length + 1) {
        trackIndex = 1;
        setTrackPosition(false);
      }
      transitionRunning = false;
      scheduleNext();
    });

    dots.forEach(function (dot, index) {
      dot.addEventListener('click', function () {
        if (index !== logicalIndex) moveNext();
      });
    });

    carousel.addEventListener('pointerenter', function () {
      pointerPaused = true;
      clearTimer();
    });

    carousel.addEventListener('pointerleave', function () {
      pointerPaused = false;
      scheduleNext();
    });

    carousel.addEventListener('focusin', function () {
      focusPaused = true;
      clearTimer();
    });

    carousel.addEventListener('focusout', function (event) {
      if (!carousel.contains(event.relatedTarget)) {
        focusPaused = false;
        scheduleNext();
      }
    });

    document.addEventListener('visibilitychange', scheduleNext);
    motionPreference.addEventListener('change', function () {
      clearTimer();
      transitionRunning = false;
      trackIndex = logicalIndex + 1;
      setTrackPosition(false);
      updateMotionMode();
      scheduleNext();
    });

    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(measureViewport, 120);
    });

    const observer = new IntersectionObserver(function (entries) {
      isVisible = entries[0].isIntersecting;
      scheduleNext();
    }, { threshold: 0.35 });
    observer.observe(carousel);

    setTrackPosition(false);
    updateInterface();
    updateMotionMode();
    measureViewport();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measureViewport);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-testimonial-carousel]').forEach(initialiseTestimonials);
  });
}());
