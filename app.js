/**
 * WANDERLORE — Application Entry Point
 * Initializes Lenis smooth scrolling and GSAP ScrollTrigger.
 * Section interactions and animations will be registered here.
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';
  const hasLenis = typeof window.Lenis !== 'undefined';

  if (hasGSAP && hasScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  let lenis = null;

  if (hasLenis) {
    lenis = new window.Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    if (hasGSAP && hasScrollTrigger) {
      lenis.on('scroll', window.ScrollTrigger.update);

      window.gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });

      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  // --------------------------------------------------------------------------
  // Navbar Scroll State & Mobile Menu
  // --------------------------------------------------------------------------
  const navbar = document.getElementById('navbar');
  const navToggle = document.querySelector('.navbar-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  const updateNavbarState = () => {
    if (!navbar) return;
    navbar.classList.toggle('is-scrolled', window.scrollY > 40);
  };

  updateNavbarState();
  window.addEventListener('scroll', updateNavbarState, { passive: true });

  const setMobileMenuOpen = (isOpen) => {
    if (!navToggle || !mobileMenu) return;
    navToggle.classList.toggle('is-active', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
    mobileMenu.classList.toggle('is-open', isOpen);
    mobileMenu.setAttribute('aria-hidden', String(!isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';

    if (lenis) {
      if (isOpen) {
        lenis.stop();
      } else {
        lenis.start();
      }
    }
  };

  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      setMobileMenuOpen(!isOpen);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        setMobileMenuOpen(false);
      }
    });
  }

  // --------------------------------------------------------------------------
  // Smooth Anchor Navigation
  // --------------------------------------------------------------------------
  const scrollLinks = document.querySelectorAll('[data-scroll-to]');

  scrollLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetSelector = link.getAttribute('data-scroll-to');
      if (!targetSelector) return;

      const targetEl = document.querySelector(targetSelector);
      if (mobileMenu && mobileMenu.classList.contains('is-open')) {
        setMobileMenuOpen(false);
      }

      if (targetEl) {
        event.preventDefault();
        if (lenis) {
          lenis.scrollTo(targetEl, { offset: 0 });
        } else {
          targetEl.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });

  // --------------------------------------------------------------------------
  // Hero, Navbar & Scroll-Reveal GSAP Animations (with Safe Visibility Fallback)
  // --------------------------------------------------------------------------
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trackedRevealElements = [];

  const forceRevealElements = (elements) => {
    elements.forEach((el) => {
      if (!el) return;
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  };

  const revealOnScroll = (targets, triggerEl, { y = 26, duration = 0.8, stagger = 0.1, scaleFrom = null } = {}) => {
    const elements = Array.from(targets || []).filter(Boolean);
    if (!elements.length || !triggerEl) return;

    if (!hasGSAP || !hasScrollTrigger || prefersReducedMotion) {
      forceRevealElements(elements);
      return;
    }

    trackedRevealElements.push(...elements);

    const fromVars = { y, opacity: 0 };
    const toVars = {
      y: 0,
      opacity: 1,
      duration,
      stagger,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: triggerEl,
        start: 'top 88%',
        once: true,
      },
    };

    if (scaleFrom !== null) {
      fromVars.scale = scaleFrom;
      toVars.scale = 1;
    }

    window.gsap.fromTo(elements, fromVars, toVars);
  };

  if (hasGSAP && !prefersReducedMotion) {
    try {
      const { gsap } = window;

      // ── References ───────────────────────────────────────────────────────
      const navItems = document.querySelectorAll('.navbar-logo, .navbar-links li, .navbar-actions');
      const heroWords = document.querySelectorAll('.hero-word');
      const heroActions = document.querySelector('.hero-actions');
      const heroMetaItems = document.querySelectorAll('.hero-counter, .hero-scroll');
      const heroSection = document.getElementById('hero');
      const heroBgImg = document.querySelector('.hero-bg-img');
      const heroGlow = document.querySelector('.hero-glow');
      const heroFogLayers = document.querySelectorAll('.hero-fog-layer');
      const heroLightShimmer = document.querySelector('.hero-light-shimmer');
      const heroContent = document.querySelector('.hero-content');

      const isDesktopFinePointer = window.matchMedia(
        '(min-width: 901px) and (hover: hover) and (pointer: fine)'
      ).matches;
      const isMobileViewport = window.matchMedia('(max-width: 768px)').matches;

      // ── Set initial hidden states ─────────────────────────────────────────
      gsap.set(navItems, { y: -20, opacity: 0 });
      gsap.set(heroWords, { yPercent: 115, opacity: 0, rotateZ: 0.4 });
      if (heroActions) gsap.set(heroActions, { y: 28, opacity: 0 });
      gsap.set(heroMetaItems, { y: 18, opacity: 0 });
      if (heroLightShimmer) gsap.set(heroLightShimmer, { opacity: 0 });

      // ── Cinematic Navbar Entrance ─────────────────────────────────────────
      gsap.to(navItems, {
        y: 0,
        opacity: 1,
        duration: 1.0,
        stagger: 0.09,
        ease: 'expo.out',
        delay: 0.05,
        clearProps: 'transform,opacity',
      });

      // ── Hero Background: Cinematic Zoom + Slow Pan ────────────────────────
      // Initial zoom-in from 1.18 → 1.0 (cinematic camera pull-back feel)
      gsap.fromTo(
        heroBgImg,
        { scale: 1.18, x: 18, y: 0 },
        { scale: 1.0, x: 0, duration: 7.5, ease: 'power1.out' }
      );

      // After zoom settles: gentle continuous breathe (float + subtle pan)
      gsap.to(heroBgImg, {
        y: 12,
        x: 6,
        duration: 9,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: 7.5,
      });

      // ── Atmospheric Glow: slow organic pulse ──────────────────────────────
      gsap.fromTo(
        heroGlow,
        { opacity: 0.3, scale: 0.9, x: -20, y: 8 },
        {
          opacity: 0.9,
          scale: 1.12,
          x: 20,
          y: -20,
          duration: 7.5,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
        }
      );

      // ── Light Shimmer: soft environmental lighting movement ───────────────
      if (heroLightShimmer) {
        gsap.to(heroLightShimmer, {
          opacity: 1,
          duration: 3.5,
          ease: 'power1.in',
          delay: 1.2,
        });
        gsap.to(heroLightShimmer, {
          x: '14%',
          y: '-6%',
          duration: 11,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: 1.2,
        });
      }

      // ── Fog Layers: multi-speed depth parallax feel ───────────────────────
      // These augment the existing CSS keyframe drift with a GSAP depth layer
      if (heroFogLayers.length >= 4 && isDesktopFinePointer) {
        // Subtle vertical breathing at different speeds adds depth impression
        gsap.to(heroFogLayers[0], { y: -18, duration: 14, ease: 'sine.inOut', repeat: -1, yoyo: true });
        gsap.to(heroFogLayers[1], { y: 14, duration: 10, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 1.5 });
        gsap.to(heroFogLayers[2], { y: -10, duration: 12, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 3 });
        gsap.to(heroFogLayers[3], { y: 8, duration: 16, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 2 });
      }

      // ── Hero Typography: Cinematic Word Reveal ────────────────────────────
      const heroTl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.22 });

      heroTl
        .to(heroWords, {
          yPercent: 0,
          opacity: 1,
          rotateZ: 0,
          duration: 1.25,
          stagger: {
            each: 0.13,
            ease: 'power2.out',
          },
          clearProps: 'transform,opacity',
        })
        .to(
          heroActions,
          {
            y: 0,
            opacity: 1,
            duration: 1.0,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          '-=0.65'
        )
        .to(
          heroMetaItems,
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.14,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          '-=0.6'
        );

      // ── Scroll Indicator: continuous animated thumb ───────────────────────
      gsap.fromTo(
        '.hero-scroll-thumb',
        { yPercent: -100 },
        {
          yPercent: 240,
          duration: 1.7,
          ease: 'power2.inOut',
          repeat: -1,
        }
      );

      gsap.to('.hero-scroll', {
        y: 7,
        duration: 2.0,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      });

      // ── Desktop Mouse Parallax ────────────────────────────────────────────
      if (isDesktopFinePointer && heroSection && heroBgImg) {
        const moveX = gsap.quickTo(heroBgImg, 'x', { duration: 1.4, ease: 'power3.out' });
        const moveY = gsap.quickTo(heroBgImg, 'y', { duration: 1.4, ease: 'power3.out' });
        // Subtle counter-parallax on hero content (inverse, slower)
        const contentX = heroContent ? gsap.quickTo(heroContent, 'x', { duration: 1.8, ease: 'power3.out' }) : null;
        const contentY = heroContent ? gsap.quickTo(heroContent, 'y', { duration: 1.8, ease: 'power3.out' }) : null;
        // Glow follows mouse at slower rate
        const glowX = heroGlow ? gsap.quickTo(heroGlow, 'x', { duration: 2.2, ease: 'power3.out' }) : null;
        const glowY = heroGlow ? gsap.quickTo(heroGlow, 'y', { duration: 2.2, ease: 'power3.out' }) : null;

        heroSection.addEventListener('mousemove', (event) => {
          const rect = heroSection.getBoundingClientRect();
          const normX = (event.clientX - rect.left) / rect.width - 0.5;
          const normY = (event.clientY - rect.top) / rect.height - 0.5;

          moveX(normX * -26);
          moveY(normY * -16);

          if (contentX) contentX(normX * 5);
          if (contentY) contentY(normY * 3);

          if (glowX) glowX(normX * 44);
          if (glowY) glowY(normY * 28);
        });

        heroSection.addEventListener('mouseleave', () => {
          moveX(0);
          moveY(0);
          if (contentX) contentX(0);
          if (contentY) contentY(0);
          if (glowX) glowX(0);
          if (glowY) glowY(0);
        });
      }

      // ── ScrollTrigger Scroll-Out Transitions ──────────────────────────────
      if (hasScrollTrigger) {

        // Hero background parallax (all viewports — mobile reduced)
        gsap.to('.hero-bg', {
          yPercent: isMobileViewport ? 8 : 18,
          ease: 'none',
          scrollTrigger: {
            trigger: '#hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });

        if (!isMobileViewport) {
          // Hero content fades up and out as we scroll away
          gsap.to(heroContent, {
            yPercent: -8,
            opacity: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: '#hero',
              start: 'top top',
              end: '55% top',
              scrub: 1.2,
            },
          });

          // Vignette deepens on scroll-out for cinematic fade-to-dark
          const heroVignette = document.querySelector('.hero-vignette');
          if (heroVignette) {
            gsap.to(heroVignette, {
              opacity: 1.0,
              ease: 'none',
              scrollTrigger: {
                trigger: '#hero',
                start: 'top top',
                end: '70% top',
                scrub: true,
              },
            });
          }

          // Glow fades out as hero exits viewport
          if (heroGlow) {
            gsap.to(heroGlow, {
              opacity: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: '#hero',
                start: '20% top',
                end: '80% top',
                scrub: true,
              },
            });
          }

          // Philosophy image parallax
          const philosophyImgEl = document.querySelector('.philosophy-img');
          if (philosophyImgEl) {
            gsap.fromTo(
              philosophyImgEl,
              { yPercent: -5 },
              {
                yPercent: 5,
                ease: 'none',
                scrollTrigger: {
                  trigger: '.philosophy-media',
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              }
            );
          }

          // CTA background parallax
          const ctaBgImg = document.querySelector('.cta-bg-img');
          if (ctaBgImg) {
            gsap.fromTo(
              ctaBgImg,
              { scale: 1.08, yPercent: -6 },
              {
                scale: 1,
                yPercent: 6,
                ease: 'none',
                scrollTrigger: {
                  trigger: '#cta',
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              }
            );
          }
        }

        // Philosophy Section
        revealOnScroll(
          document.querySelectorAll(
            '.philosophy-num, .philosophy-eyebrow, .philosophy-title, .philosophy-copy'
          ),
          document.getElementById('philosophy'),
          { y: 30, duration: 0.9, stagger: 0.11 }
        );
        revealOnScroll(
          [document.querySelector('.philosophy-media')],
          document.querySelector('.philosophy-media'),
          { y: 26, duration: 1.0 }
        );
        revealOnScroll(
          [document.querySelector('.philosophy-img')],
          document.querySelector('.philosophy-media'),
          { y: 0, duration: 1.4, scaleFrom: 1.12 }
        );

        // Destinations Explorer Section
        revealOnScroll(
          [document.querySelector('.destinations-header')],
          document.getElementById('destinations'),
          { y: 24, duration: 0.8 }
        );
        revealOnScroll(
          [document.querySelector('.destinations-controls')],
          document.querySelector('.destinations-controls'),
          { y: 18, duration: 0.75 }
        );
        revealOnScroll(
          document.querySelectorAll('.destination-card'),
          document.querySelector('.destinations-grid'),
          { y: 28, duration: 0.8, stagger: 0.07 }
        );

        // Featured Adventure / Destination Detail Section
        revealOnScroll(
          document.querySelectorAll('.detail-hero-content > *'),
          document.getElementById('featured-adventure'),
          { y: 24, duration: 0.85, stagger: 0.08 }
        );
        revealOnScroll(
          [document.getElementById('detail-hero-img')],
          document.getElementById('featured-adventure'),
          { y: 0, duration: 1.8, scaleFrom: 1.08 }
        );
        revealOnScroll(
          document.querySelectorAll('.detail-overview-block, .detail-itinerary-block'),
          document.querySelector('.detail-body'),
          { y: 26, duration: 0.85, stagger: 0.12 }
        );
        revealOnScroll(
          document.querySelectorAll('.detail-spec-card'),
          document.querySelector('.detail-specs'),
          { y: 18, duration: 0.65, stagger: 0.08 }
        );
        revealOnScroll(
          document.querySelectorAll('.detail-gallery-block, .detail-cta-bar'),
          document.querySelector('.detail-gallery-block'),
          { y: 24, duration: 0.85, stagger: 0.12 }
        );

        // Trip Planner Section
        revealOnScroll(
          document.querySelectorAll('.planner-header, .planner-form-card, .planner-summary-card'),
          document.getElementById('trip-planner'),
          { y: 26, duration: 0.85, stagger: 0.12 }
        );

        // Adventure Categories Section
        revealOnScroll(
          [document.querySelector('.activities-header')],
          document.getElementById('activities'),
          { y: 22, duration: 0.8 }
        );
        revealOnScroll(
          document.querySelectorAll('.activity-card'),
          document.querySelector('.activities-grid'),
          { y: 30, duration: 0.85, stagger: 0.09 }
        );

        // Contact / Inquiry Section
        revealOnScroll(
          document.querySelectorAll('.inquiry-info, .inquiry-form-card'),
          document.getElementById('why-us'),
          { y: 26, duration: 0.85, stagger: 0.12 }
        );
        revealOnScroll(
          document.querySelectorAll('.inquiry-highlight-item'),
          document.querySelector('.inquiry-highlights'),
          { y: 16, duration: 0.65, stagger: 0.09 }
        );

        // Final CTA Section
        revealOnScroll(
          document.querySelectorAll('.cta-content > *'),
          document.getElementById('cta'),
          { y: 26, duration: 0.85, stagger: 0.1 }
        );

        // Footer Section
        revealOnScroll(
          document.querySelectorAll('.footer-brand, .footer-nav, .footer-social, .footer-bottom'),
          document.getElementById('footer'),
          { y: 22, duration: 0.75, stagger: 0.09 }
        );
      }
    } catch (error) {
      // Safe fallback: never leave sections invisible if GSAP fails
      forceRevealElements(trackedRevealElements);
      forceRevealElements(
        document.querySelectorAll('.navbar-logo, .navbar-links li, .navbar-actions, .hero-word, .hero-actions, .hero-counter, .hero-scroll')
      );
    }
  }

  // Safety net: ensure any element scrolled into or past the viewport never stays at opacity 0
  if (trackedRevealElements.length && 'IntersectionObserver' in window) {
    const visibilitySafetyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting && entry.boundingClientRect.top > window.innerHeight) return;
          const el = entry.target;
          window.setTimeout(() => {
            if (window.getComputedStyle(el).opacity === '0') {
              if (hasGSAP) {
                window.gsap.to(el, {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  duration: 0.6,
                  ease: 'power2.out',
                  clearProps: 'transform,opacity',
                });
              } else {
                forceRevealElements([el]);
              }
            }
          }, 250);
          visibilitySafetyObserver.unobserve(el);
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px -20px 0px' }
    );

    trackedRevealElements.forEach((el) => visibilitySafetyObserver.observe(el));
  }

  // Refresh ScrollTrigger positions once all images and fonts finish loading
  window.addEventListener('load', () => {
    if (hasScrollTrigger) {
      window.ScrollTrigger.refresh();
    }
  });

  // --------------------------------------------------------------------------
  // Category Selection & Destination Explorer Filtering (Phase 3 -> Phase 4)
  // --------------------------------------------------------------------------
  const destinationsSection = document.getElementById('destinations');
  const categoryCards = document.querySelectorAll('.activity-card[data-category]');
  const filterButtons = document.querySelectorAll('.filter-btn[data-filter]');
  const searchInput = document.getElementById('destination-search');
  const destinationCards = document.querySelectorAll('.destination-card');
  const emptyState = document.querySelector('.destinations-empty');
  const resetFiltersBtn = document.querySelector('.btn-reset-filters');
  const exploreButtons = document.querySelectorAll('[data-explore-destination]');
  const featuredSection = document.getElementById('featured-adventure');

  const state = {
    selectedCategory: destinationsSection?.dataset.selectedCategory || 'all',
    searchQuery: '',
    selectedDestination: null,
  };

  const applyDestinationFilters = (animate = true) => {
    const activeCategory = state.selectedCategory || 'all';
    const query = state.searchQuery.trim().toLowerCase();
    const visibleCards = [];

    filterButtons.forEach((btn) => {
      const isActive = btn.getAttribute('data-filter') === activeCategory;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    destinationCards.forEach((card) => {
      const name = (card.dataset.destination || '').toLowerCase();
      const country = (card.dataset.country || '').toLowerCase();
      const categories = (card.dataset.categories || '').split(',').map((c) => c.trim());

      const matchesCategory = activeCategory === 'all' || categories.includes(activeCategory);
      const matchesSearch = !query || name.includes(query) || country.includes(query);
      const isMatch = matchesCategory && matchesSearch;

      card.hidden = !isMatch;
      if (isMatch) {
        visibleCards.push(card);
      }
    });

    if (emptyState) {
      const wasHidden = emptyState.hidden;
      emptyState.hidden = visibleCards.length > 0;
      if (wasHidden && !emptyState.hidden && hasGSAP && !prefersReducedMotion) {
        window.gsap.fromTo(
          emptyState,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', clearProps: 'transform,opacity' }
        );
      }
    }

    if (animate && hasGSAP && !prefersReducedMotion && visibleCards.length) {
      window.gsap.fromTo(
        visibleCards,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.05,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    }

    if (hasScrollTrigger) {
      window.ScrollTrigger.refresh();
    }
  };

  const setActiveCategory = (category, animate = true) => {
    const nextCategory = category || 'all';
    state.selectedCategory = nextCategory;

    if (destinationsSection) {
      destinationsSection.dataset.selectedCategory = nextCategory;
    }
    if (window.WANDERLORE) {
      window.WANDERLORE.selectedCategory = nextCategory;
    }

    applyDestinationFilters(animate);
  };

  // Phase 3 category card clicks activate matching destination filter
  categoryCards.forEach((card) => {
    card.addEventListener('click', () => {
      const category = card.getAttribute('data-category');
      if (category) {
        setActiveCategory(category, true);
      }
    });
  });

  // Phase 4 filter button clicks
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const category = btn.getAttribute('data-filter');
      setActiveCategory(category, true);
    });
  });

  // Phase 4 search input
  if (searchInput) {
    searchInput.addEventListener('input', (event) => {
      state.searchQuery = event.target.value;
      applyDestinationFilters(true);
    });
  }

  // Empty state reset button
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      state.searchQuery = '';
      if (searchInput) {
        searchInput.value = '';
      }
      setActiveCategory('all', true);
    });
  }

  // --------------------------------------------------------------------------
  // Phase 5: Destination Detail Experience Data & Dynamic Renderer
  // --------------------------------------------------------------------------
  const destinationDetails = {
    iceland: {
      name: 'Iceland',
      country: 'Iceland',
      subtitle:
        'Volcanic black-sand coastlines, geothermal valleys, and glacier-fed waterfalls along the Ring Road.',
      heroImage:
        'https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=1600&q=80',
      overview:
        'Traverse the raw edge of the North Atlantic where basalt sea stacks meet glacial ice caps. From F-road river crossings in the Highlands to steaming lava fields at dawn, this route balances self-driven freedom with remote wilderness camps.',
      bestTime: 'June – September (Midnight Sun) or Feb – March (Aurora)',
      difficulty: 'Moderate',
      duration: '8 Days / 7 Nights',
      activities: 'Road Trips, Camping, Water Adventures',
      gallery: [
        {
          src: 'https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=900&q=80',
          alt: 'Cascading waterfall over dark basalt cliffs in Iceland',
        },
        {
          src: 'https://images.unsplash.com/photo-1476610182048-b716b8518aae?auto=format&fit=crop&w=900&q=80',
          alt: 'Moss-covered volcanic canyon and river in the Icelandic highlands',
        },
        {
          src: 'https://images.unsplash.com/photo-1520769669658-f07657f5a307?auto=format&fit=crop&w=900&q=80',
          alt: 'Glacial lagoon with drifting blue icebergs under twilight skies',
        },
      ],
      itinerary: [
        { day: 'Day 01', title: 'Reykjanes & South Coast', desc: 'Collect your 4x4 overland rig and follow coastal lava fields to black-sand sea cliffs.' },
        { day: 'Day 02', title: 'Landmannalaugar Highlands', desc: 'Cross braided glacial streams into rhyolite mountains and soak in natural hot springs.' },
        { day: 'Day 03', title: 'Vatnajokull Ice Lagoon', desc: 'Kayak among calving glacier icebergs and camp beneath Europe’s largest ice cap.' },
        { day: 'Day 04', title: 'Eastfjords & Highland Return', desc: 'Trace quiet coastal fjord passes before returning across volcanic plains.' },
      ],
    },
    patagonia: {
      name: 'Patagonia',
      country: 'Chile & Argentina',
      subtitle:
        'Granite spires, windswept steppe, and emerald glacial lakes at the edge of the southern Andes.',
      heroImage:
        'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1600&q=80',
      overview:
        'Built for endurance trekkers and alpine purists, this cross-border expedition links El Chalten’s jagged Fitz Roy massif with the turquoise valleys of Torres del Paine. Expect shifting weather, golden-hour granite walls, and silent backcountry camps.',
      bestTime: 'November – March',
      difficulty: 'Challenging',
      duration: '10 Days / 9 Nights',
      activities: 'Trekking, Climbing, Camping',
      gallery: [
        {
          src: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=80',
          alt: 'Night stars above snow-dusted Patagonian peaks',
        },
        {
          src: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=900&q=80',
          alt: 'Dramatic alpine ridge bathed in evening light',
        },
        {
          src: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80',
          alt: 'High jagged mountain spires rising above misty valleys',
        },
      ],
      itinerary: [
        { day: 'Day 01', title: 'Arrival in El Chalten', desc: 'Gear check and sunset warm-up hike overlooking the Rio de las Vueltas valley.' },
        { day: 'Day 02', title: 'Laguna de los Tres', desc: 'Pre-dawn ascent to the glacial amphitheater directly beneath Mount Fitz Roy.' },
        { day: 'Day 03', title: 'Southern Ice Field Rim', desc: 'Traverse moraine ridges with sweeping views of continental glaciers.' },
        { day: 'Day 04', title: 'Torres del Paine Granite Circuit', desc: 'Cross into Chile for an alpine camp beneath the iconic granite towers.' },
      ],
    },
    dolomites: {
      name: 'Dolomites',
      country: 'Italy',
      subtitle:
        'Jagged limestone towers, high alpine passes, and quiet mountain refuges glowing at dusk.',
      heroImage:
        'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=1600&q=80',
      overview:
        'Follow historic via ferrata routes and high-altitude Alta Via trails across northern Italy’s pale limestone cathedrals. Each evening ends in a stone-and-timber rifugio perched high above pine-filled valleys.',
      bestTime: 'June – October',
      difficulty: 'Moderate to Challenging',
      duration: '7 Days / 6 Nights',
      activities: 'Trekking, Climbing, Road Trips',
      gallery: [
        {
          src: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=900&q=80',
          alt: 'Limestone peaks of the Dolomites rising above green meadows',
        },
        {
          src: 'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=900&q=80',
          alt: 'Alpine ridge trail winding beneath dramatic peaks',
        },
        {
          src: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80',
          alt: 'Mirror-still mountain lake reflecting alpine forests',
        },
      ],
      itinerary: [
        { day: 'Day 01', title: 'Cortina & Passo Giau', desc: 'Drive high serpentine passes to reach your first alpine trailhead.' },
        { day: 'Day 02', title: 'Tre Cime di Lavaredo', desc: 'Circuit the iconic three limestone monoliths along exposed balcony paths.' },
        { day: 'Day 03', title: 'Via Ferrata Ridge Traverse', desc: 'Clip into steel cables for a guided ascent across vertical dolomite walls.' },
        { day: 'Day 04', title: 'Lago di Braies & Descent', desc: 'Dawn reflections on emerald alpine water before descending to the valley.' },
      ],
    },
    bali: {
      name: 'Bali',
      country: 'Indonesia',
      subtitle:
        'Volcanic crater ridges, emerald jungle gorges, and reef-lined coves built for dawn swells.',
      heroImage:
        'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=80',
      overview:
        'Step far beyond the resort strip into Bali’s rugged volcanic spine and wild outer reefs. Climb active calderas under starlight, canyoneer through hidden waterfalls, and paddle out to uncrowded Indian Ocean breaks.',
      bestTime: 'April – October',
      difficulty: 'Easy to Moderate',
      duration: '7 Days / 6 Nights',
      activities: 'Water Adventures, Trekking, Wildlife',
      gallery: [
        {
          src: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80',
          alt: 'Lush green highlands and mist in rural Bali',
        },
        {
          src: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=900&q=80',
          alt: 'Clear ocean waters and coastal paddling adventure',
        },
        {
          src: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=900&q=80',
          alt: 'Dramatic coastal cliffs meeting ocean surf in Indonesia',
        },
      ],
      itinerary: [
        { day: 'Day 01', title: 'Uluwatu Cliffside Swells', desc: 'Morning reef surf session followed by sunset along limestone sea cliffs.' },
        { day: 'Day 02', title: 'Mount Agung Ridge Ascent', desc: 'Guided pre-dawn volcanic trek above a sea of clouds.' },
        { day: 'Day 03', title: 'Northern Waterfall Canyons', desc: 'Rappel and swim through mossy basalt gorges in central Bali.' },
        { day: 'Day 04', title: 'West Bali Marine Sanctuary', desc: 'Drift-snorkel coral walls and spot native forest wildlife.' },
      ],
    },
    'swiss-alps': {
      name: 'Swiss Alps',
      country: 'Switzerland',
      subtitle:
        'Snow-carved ridgelines, high-altitude glaciers, and serene starlit alpine bivouacs.',
      heroImage:
        'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1600&q=80',
      overview:
        'Experience Switzerland’s highest corridors on foot—linking Bernese Oberland glaciers with Zermatt’s iconic Matterhorn skyline. Crisp mountain air, precision-led glacier crossings, and unforgettable bivouacs await.',
      bestTime: 'July – September',
      difficulty: 'Moderate to Challenging',
      duration: '8 Days / 7 Nights',
      activities: 'Trekking, Climbing, Camping',
      gallery: [
        {
          src: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=900&q=80',
          alt: 'Snow-covered Swiss Alpine peaks at dusk',
        },
        {
          src: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=80',
          alt: 'Alpine camp pitched below starlit mountain ridges',
        },
        {
          src: 'https://images.unsplash.com/photo-1522163182402-834f871fd851?auto=format&fit=crop&w=900&q=80',
          alt: 'Mountaineer climbing steep alpine rock',
        },
      ],
      itinerary: [
        { day: 'Day 01', title: 'Grindelwald & Eiger North Face', desc: 'Acclimatization hike beneath the towering limestone face of the Eiger.' },
        { day: 'Day 02', title: 'Aletsch Glacier Traverse', desc: 'Roped glacier walk with certified mountain guides across ancient ice.' },
        { day: 'Day 03', title: 'High Alpine Bivouac', desc: 'Set camp at 2,800m for unobstructed Milky Way views over the Valais.' },
        { day: 'Day 04', title: 'Zermatt Ridge Finale', desc: 'Descend past glacial tarns toward the Matterhorn valley.' },
      ],
    },
    'new-zealand': {
      name: 'New Zealand',
      country: 'New Zealand',
      subtitle:
        'Deep coastal fjords, braided glacial rivers, and solitary southern alpine highways.',
      heroImage:
        'https://images.unsplash.com/photo-1469521669194-babb45599def?auto=format&fit=crop&w=1600&q=80',
      overview:
        'Journey across the South Island’s untamed backbone from Fiordland’s misty granite walls to Aoraki / Mount Cook. Paddle glassy sounds at sunrise, drive empty mountain passes, and hike iconic Great Walk ridgelines.',
      bestTime: 'November – April',
      difficulty: 'Moderate',
      duration: '10 Days / 9 Nights',
      activities: 'Road Trips, Water Adventures, Trekking',
      gallery: [
        {
          src: 'https://images.unsplash.com/photo-1469521669194-babb45599def?auto=format&fit=crop&w=900&q=80',
          alt: 'Misty fjord waters and steep mountains in New Zealand',
        },
        {
          src: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80',
          alt: 'Open mountain highway winding through southern valleys',
        },
        {
          src: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=900&q=80',
          alt: 'Trekker crossing high alpine saddle',
        },
      ],
      itinerary: [
        { day: 'Day 01', title: 'Queenstown to Wanaka', desc: 'Drive the Crown Range into the Southern Alps and hike Isthmus Peak.' },
        { day: 'Day 02', title: 'Aoraki Glacial Valley', desc: 'Trek alongside icebergs floating in Tasman and Hooker glacial lakes.' },
        { day: 'Day 03', title: 'Milford Sound Sea Kayaking', desc: 'Paddle beneath 1,200-meter waterfall cliffs in early morning calm.' },
        { day: 'Day 04', title: 'Routeburn Alpine Crossing', desc: 'Cross beech forest and alpine tarns before returning to the coast.' },
      ],
    },
    morocco: {
      name: 'Morocco',
      country: 'Morocco',
      subtitle:
        'High Atlas passes, ochre canyons, and silent Sahara dune camps under endless starfields.',
      heroImage:
        'https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?auto=format&fit=crop&w=1600&q=80',
      overview:
        'A stark, cinematic overland route from snow-dusted High Atlas Berber villages down into the towering ergs of the Sahara. Expect dramatic canyon drives, desert wildlife sightings, and fireside nights under crystal-clear desert skies.',
      bestTime: 'March – May & September – November',
      difficulty: 'Easy to Moderate',
      duration: '8 Days / 7 Nights',
      activities: 'Road Trips, Camping, Wildlife',
      gallery: [
        {
          src: 'https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?auto=format&fit=crop&w=900&q=80',
          alt: 'Warm twilight over Sahara desert dunes in Morocco',
        },
        {
          src: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80',
          alt: 'Overland desert road stretching toward distant mountains',
        },
        {
          src: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=80',
          alt: 'Remote desert camp glowing beneath night stars',
        },
      ],
      itinerary: [
        { day: 'Day 01', title: 'High Atlas Tizi n’Tichka', desc: 'Ascend winding mountain switchbacks into remote Amazigh valleys.' },
        { day: 'Day 02', title: 'Todra & Dades Gorges', desc: 'Explore towering red-ochre canyon walls and ancient oasis trails.' },
        { day: 'Day 03', title: 'Erg Chegaga Deep Dunes', desc: 'Overland 4x4 crossing into roadless Sahara dunes for a luxury desert camp.' },
        { day: 'Day 04', title: 'Sunrise Ridge & Draa Valley', desc: 'Climb golden dunes at dawn before tracking desert wildlife along palm oases.' },
      ],
    },
    nepal: {
      name: 'Nepal',
      country: 'Nepal',
      subtitle:
        'Himalayan amphitheaters, ancient yak trails, and lowland jungle sanctuaries.',
      heroImage:
        'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1600&q=80',
      overview:
        'Walk timeless high-mountain trails flanked by 8,000-meter snow giants, suspension bridges, and stone monasteries. Pair high-altitude Himalayan trekking with dawn wildlife tracking in Chitwan’s riverine jungles.',
      bestTime: 'March – May & October – November',
      difficulty: 'Challenging',
      duration: '12 Days / 11 Nights',
      activities: 'Trekking, Climbing, Wildlife',
      gallery: [
        {
          src: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=900&q=80',
          alt: 'Himalayan peaks and prayer flags in Nepal',
        },
        {
          src: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=900&q=80',
          alt: 'High-altitude mountain trekking ridge',
        },
        {
          src: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80',
          alt: 'Morning mist over wild grasslands',
        },
      ],
      itinerary: [
        { day: 'Day 01', title: 'Kathmandu to Lukla', desc: 'Dramatic mountain flight into the Khumbu valley and riverside trek to Phakding.' },
        { day: 'Day 02', title: 'Namche Bazaar & Acclimatization', desc: 'Cross high suspension bridges into the Sherpa capital beneath Thamserku.' },
        { day: 'Day 03', title: 'Gokyo Lakes High Ridge', desc: 'Ascend turquoise glacial lakes with sweeping views of Everest and Cho Oyu.' },
        { day: 'Day 04', title: 'Chitwan Dawn Safari', desc: 'Fly south to track one-horned rhinos and gharials along misty riverbanks.' },
      ],
    },
  };

  const detailHeroImg = document.getElementById('detail-hero-img');
  const detailCountry = document.getElementById('detail-country');
  const detailTitle = document.getElementById('detail-title');
  const detailSubtitle = document.getElementById('detail-subtitle');
  const detailOverview = document.getElementById('detail-overview');
  const detailBestTime = document.getElementById('detail-best-time');
  const detailDifficulty = document.getElementById('detail-difficulty');
  const detailDuration = document.getElementById('detail-duration');
  const detailActivities = document.getElementById('detail-activities');
  const detailItinerary = document.getElementById('detail-itinerary');
  const detailGallery = document.getElementById('detail-gallery');
  const detailCtaTitle = document.getElementById('detail-cta-title');
  const detailPlanBtn = document.getElementById('detail-plan-btn');
  const tripPlannerSection = document.getElementById('trip-planner');

  const renderDestinationDetail = (slug, animateTransition = false) => {
    const data = destinationDetails[slug] || destinationDetails.patagonia;
    const activeSlug = destinationDetails[slug] ? slug : 'patagonia';

    state.selectedDestination = activeSlug;
    if (featuredSection) {
      featuredSection.dataset.selectedDestination = activeSlug;
    }
    if (window.WANDERLORE) {
      window.WANDERLORE.selectedDestination = activeSlug;
    }

    const updateDOM = () => {
      if (detailHeroImg) {
        detailHeroImg.src = data.heroImage;
        detailHeroImg.alt = `${data.name}, ${data.country}`;
      }
      if (detailCountry) detailCountry.textContent = data.country;
      if (detailTitle) detailTitle.textContent = data.name;
      if (detailSubtitle) detailSubtitle.textContent = data.subtitle;
      if (detailOverview) detailOverview.textContent = data.overview;
      if (detailBestTime) detailBestTime.textContent = data.bestTime;
      if (detailDifficulty) detailDifficulty.textContent = data.difficulty;
      if (detailDuration) detailDuration.textContent = data.duration;
      if (detailActivities) detailActivities.textContent = data.activities;
      if (detailCtaTitle) detailCtaTitle.textContent = `Craft your ${data.name} expedition.`;

      if (detailItinerary) {
        detailItinerary.innerHTML = data.itinerary
          .map(
            (item) => `
              <li class="detail-itinerary-item">
                <span class="detail-itinerary-day">${item.day}</span>
                <div>
                  <h4 class="detail-itinerary-title">${item.title}</h4>
                  <p class="detail-itinerary-desc">${item.desc}</p>
                </div>
              </li>
            `
          )
          .join('');
      }

      if (detailGallery) {
        detailGallery.innerHTML = data.gallery
          .map(
            (photo) => `
              <div class="detail-gallery-item">
                <img
                  src="${photo.src}"
                  alt="${photo.alt}"
                  class="detail-gallery-img"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            `
          )
          .join('');
      }
    };

    if (animateTransition && hasGSAP && !prefersReducedMotion && featuredSection) {
      const targets = featuredSection.querySelectorAll('.detail-hero-content, .detail-body');
      window.gsap.to(targets, {
        opacity: 0,
        y: 12,
        duration: 0.22,
        ease: 'power2.in',
        onComplete: () => {
          updateDOM();
          window.gsap.fromTo(
            targets,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
          if (hasScrollTrigger) {
            window.ScrollTrigger.refresh();
          }
        },
      });
    } else {
      updateDOM();
      if (hasScrollTrigger) {
        window.ScrollTrigger.refresh();
      }
    }
  };

  // --------------------------------------------------------------------------
  // Phase 6: Interactive Trip Planner
  // --------------------------------------------------------------------------
  const plannerForm = document.getElementById('trip-planner-form');
  const plannerDestName = document.getElementById('planner-destination-name');
  const plannerDestCountry = document.getElementById('planner-destination-country');
  const plannerDestSelect = document.getElementById('planner-destination-select');
  const plannerStartDate = document.getElementById('planner-start-date');
  const plannerEndDate = document.getElementById('planner-end-date');
  const plannerTravelers = document.getElementById('planner-travelers');
  const plannerRequests = document.getElementById('planner-requests');
  const plannerError = document.getElementById('planner-error');
  const plannerResetBtn = document.getElementById('planner-reset-btn');

  const plannerSummaryEmpty = document.getElementById('planner-summary-empty');
  const plannerSummaryContent = document.getElementById('planner-summary-content');
  const summaryDestination = document.getElementById('summary-destination');
  const summaryDurationBadge = document.getElementById('summary-duration-badge');
  const summaryDates = document.getElementById('summary-dates');
  const summaryTravelers = document.getElementById('summary-travelers');
  const summaryBudget = document.getElementById('summary-budget');
  const summaryAdventure = document.getElementById('summary-adventure');
  const summaryRequestsWrap = document.getElementById('summary-requests-wrap');
  const summaryRequests = document.getElementById('summary-requests');
  const summaryItinerary = document.getElementById('summary-itinerary');
  const summaryEditBtn = document.getElementById('summary-edit-btn');
  const summaryRegenerateBtn = document.getElementById('summary-regenerate-btn');
  const summaryPrintBtn = document.getElementById('summary-print-btn');

  let plannerVariantSeed = 0;

  const syncPlannerDestination = (slug) => {
    const activeSlug = destinationDetails[slug] ? slug : 'patagonia';
    const data = destinationDetails[activeSlug];

    state.selectedDestination = activeSlug;
    if (tripPlannerSection) {
      tripPlannerSection.dataset.plannedDestination = activeSlug;
    }
    if (plannerDestName) plannerDestName.textContent = data.name;
    if (plannerDestCountry) plannerDestCountry.textContent = data.country;
    if (plannerDestSelect) plannerDestSelect.value = activeSlug;
  };

  // Explore button selection state (Phase 4 -> Phase 5 & Phase 6)
  exploreButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.getAttribute('data-explore-destination');
      if (!slug) return;
      renderDestinationDetail(slug, true);
      syncPlannerDestination(slug);
    });
  });

  // Plan This Adventure CTA syncs selected destination for Phase 6 Trip Planner
  if (detailPlanBtn) {
    detailPlanBtn.addEventListener('click', () => {
      syncPlannerDestination(state.selectedDestination || 'patagonia');
    });
  }

  // Render initial destination detail experience on load
  renderDestinationDetail(featuredSection?.dataset.selectedDestination || 'patagonia', false);

  if (plannerDestSelect) {
    plannerDestSelect.addEventListener('change', (event) => {
      syncPlannerDestination(event.target.value);
    });
  }

  // Set minimum selectable date to today
  const todayISO = new Date().toISOString().split('T')[0];
  if (plannerStartDate) plannerStartDate.min = todayISO;
  if (plannerEndDate) plannerEndDate.min = todayISO;

  if (plannerStartDate && plannerEndDate) {
    plannerStartDate.addEventListener('change', () => {
      if (plannerStartDate.value) {
        plannerEndDate.min = plannerStartDate.value;
      }
    });
  }

  const formatDateDisplay = (isoDate) => {
    const date = new Date(`${isoDate}T00:00:00`);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const buildDynamicItinerary = (destData, days, adventureType, budget, seed) => {
    const stayByBudget = {
      Budget: 'backcountry bivouac & trailhead basecamp',
      'Mid-range': 'handpicked alpine lodge & mountain refuge',
      Luxury: 'private wilderness sanctuary with dedicated expedition chef',
    };

    const paceNotes = [
      'Dawn departure for crisp light and quiet trails.',
      'Unhurried midday ridge traverse with panoramic photo stops.',
      'Golden-hour exploration followed by fireside briefing.',
      'Guided backcountry route tailored to local weather windows.',
    ];

    const stayStyle = stayByBudget[budget] || stayByBudget['Mid-range'];
    const baseItinerary = destData.itinerary || [];
    const totalDays = Math.min(Math.max(days, 1), 14);
    const plan = [];

    for (let i = 0; i < totalDays; i += 1) {
      const dayLabel = `Day ${String(i + 1).padStart(2, '0')}`;

      if (i === 0) {
        plan.push({
          day: dayLabel,
          title: `Arrival & ${destData.name} Briefing`,
          desc: `Touch down in ${destData.country}, gear check for ${adventureType.toLowerCase()}, and settle into your ${stayStyle}.`,
        });
      } else if (i === totalDays - 1 && totalDays > 1) {
        plan.push({
          day: dayLabel,
          title: `Sunrise Finale & Departure`,
          desc: `Final morning ${adventureType.toLowerCase()} session across ${destData.name} before transferring out with expedition field notes.`,
        });
      } else {
        const template = baseItinerary[(i + seed) % baseItinerary.length];
        const note = paceNotes[(i + seed) % paceNotes.length];
        plan.push({
          day: dayLabel,
          title: template ? `${template.title} (${adventureType})` : `${destData.name} ${adventureType} Stage`,
          desc: template
            ? `${template.desc} ${note} Evening at your ${stayStyle}.`
            : `Full-day ${adventureType.toLowerCase()} expedition in ${destData.name}. ${note}`,
        });
      }
    }

    return plan;
  };

  const renderTripSummary = (animate = true) => {
    if (!plannerForm) return;

    const startVal = plannerStartDate?.value || '';
    const endVal = plannerEndDate?.value || '';
    const travelersVal = plannerTravelers?.value || '2';
    const budgetVal = plannerForm.querySelector('input[name="budget"]:checked')?.value || 'Mid-range';
    const adventureVal = plannerForm.querySelector('input[name="adventureType"]:checked')?.value || 'Trekking';
    const requestsVal = plannerRequests?.value.trim() || '';

    const showValidationError = (msg) => {
      if (!plannerError) return;
      plannerError.textContent = msg;
      plannerError.hidden = false;
    };

    if (!startVal || !endVal) {
      showValidationError('Please select both a start date and an end date for your expedition.');
      return;
    }

    const startMs = new Date(`${startVal}T00:00:00`).getTime();
    const endMs = new Date(`${endVal}T00:00:00`).getTime();

    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
      showValidationError('End date must be on or after your start date.');
      return;
    }

    if (plannerError) {
      plannerError.hidden = true;
      plannerError.textContent = '';
    }

    const diffDays = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
    const destSlug = state.selectedDestination || 'patagonia';
    const destData = destinationDetails[destSlug] || destinationDetails.patagonia;
    const itineraryDays = buildDynamicItinerary(destData, diffDays, adventureVal, budgetVal, plannerVariantSeed);

    if (summaryDestination) summaryDestination.textContent = `${destData.name} — ${destData.country}`;
    if (summaryDurationBadge) {
      summaryDurationBadge.textContent = `${diffDays} ${diffDays === 1 ? 'Day' : 'Days'}`;
    }
    if (summaryDates) {
      summaryDates.textContent = `${formatDateDisplay(startVal)} – ${formatDateDisplay(endVal)}`;
    }
    if (summaryTravelers) {
      summaryTravelers.textContent =
        travelersVal === '1' ? '1 Traveler (Solo)' : `${travelersVal} Travelers`;
    }
    if (summaryBudget) summaryBudget.textContent = budgetVal;
    if (summaryAdventure) summaryAdventure.textContent = adventureVal;

    if (summaryRequestsWrap && summaryRequests) {
      if (requestsVal) {
        summaryRequests.textContent = requestsVal;
        summaryRequestsWrap.hidden = false;
      } else {
        summaryRequestsWrap.hidden = true;
      }
    }

    if (summaryItinerary) {
      summaryItinerary.innerHTML = itineraryDays
        .map(
          (item) => `
            <li class="summary-itinerary-item">
              <span class="summary-itinerary-day">${item.day}</span>
              <div>
                <h5 class="summary-itinerary-title">${item.title}</h5>
                <p class="summary-itinerary-desc">${item.desc}</p>
              </div>
            </li>
          `
        )
        .join('');
    }

    if (plannerSummaryEmpty) plannerSummaryEmpty.hidden = true;
    if (plannerSummaryContent) plannerSummaryContent.hidden = false;

    if (animate && hasGSAP && !prefersReducedMotion && plannerSummaryContent) {
      window.gsap.fromTo(
        plannerSummaryContent,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
      window.gsap.fromTo(
        '#summary-itinerary .summary-itinerary-item',
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.06,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    }
  };

  if (plannerForm) {
    plannerForm.addEventListener('submit', (event) => {
      event.preventDefault();
      plannerVariantSeed = 0;
      renderTripSummary(true);
    });
  }

  if (summaryRegenerateBtn) {
    summaryRegenerateBtn.addEventListener('click', () => {
      plannerVariantSeed += 1;
      renderTripSummary(true);
    });
  }

  if (summaryEditBtn) {
    summaryEditBtn.addEventListener('click', () => {
      if (lenis && plannerForm) {
        lenis.scrollTo(plannerForm, { offset: -90 });
      }
      plannerStartDate?.focus();
    });
  }

  if (summaryPrintBtn) {
    summaryPrintBtn.addEventListener('click', () => {
      window.print();
    });
  }

  if (plannerResetBtn && plannerForm) {
    plannerResetBtn.addEventListener('click', () => {
      plannerForm.reset();
      plannerVariantSeed = 0;
      syncPlannerDestination(state.selectedDestination || 'patagonia');
      if (plannerEndDate) plannerEndDate.min = todayISO;
      if (plannerError) {
        plannerError.hidden = true;
        plannerError.textContent = '';
      }
      if (plannerSummaryEmpty) plannerSummaryEmpty.hidden = false;
      if (plannerSummaryContent) plannerSummaryContent.hidden = true;
    });
  }

  // Initialize planner destination display from Phase 5 state
  syncPlannerDestination(state.selectedDestination || 'patagonia');

  // --------------------------------------------------------------------------
  // Phase 7: Contact / Inquiry Form & Dynamic Footer Year
  // --------------------------------------------------------------------------
  const inquiryForm = document.getElementById('inquiry-form');
  const inquiryName = document.getElementById('inquiry-name');
  const inquiryEmail = document.getElementById('inquiry-email');
  const inquiryDestination = document.getElementById('inquiry-destination');
  const inquiryMessage = document.getElementById('inquiry-message');
  const inquiryError = document.getElementById('inquiry-error');
  const inquirySuccess = document.getElementById('inquiry-success');
  const inquirySuccessText = document.getElementById('inquiry-success-text');
  const inquiryResetBtn = document.getElementById('inquiry-reset-btn');
  const footerYear = document.getElementById('footer-year');

  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }

  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  if (inquiryForm) {
    inquiryForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const nameVal = inquiryName?.value.trim() || '';
      const emailVal = inquiryEmail?.value.trim() || '';
      const destVal = inquiryDestination?.value || 'Patagonia';
      const msgVal = inquiryMessage?.value.trim() || '';

      const showInquiryError = (msg) => {
        if (!inquiryError) return;
        inquiryError.textContent = msg;
        inquiryError.hidden = false;
      };

      if (!nameVal) {
        showInquiryError('Please enter your name.');
        inquiryName?.focus();
        return;
      }

      if (!emailVal || !isValidEmail(emailVal)) {
        showInquiryError('Please enter a valid email address.');
        inquiryEmail?.focus();
        return;
      }

      if (!msgVal) {
        showInquiryError('Please share a short message about your expedition.');
        inquiryMessage?.focus();
        return;
      }

      if (inquiryError) {
        inquiryError.hidden = true;
        inquiryError.textContent = '';
      }

      if (inquirySuccessText) {
        inquirySuccessText.textContent = `Thank you, ${nameVal}. Your ${destVal} inquiry has been captured in this preview (${emailVal})—no server dispatch is active in this frontend build.`;
      }

      inquiryForm.hidden = true;
      if (inquirySuccess) {
        inquirySuccess.hidden = false;
        if (hasGSAP && !prefersReducedMotion) {
          window.gsap.fromTo(
            inquirySuccess,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' }
          );
        }
      }
    });
  }

  if (inquiryResetBtn && inquiryForm) {
    inquiryResetBtn.addEventListener('click', () => {
      inquiryForm.reset();
      if (inquiryError) {
        inquiryError.hidden = true;
        inquiryError.textContent = '';
      }
      if (inquirySuccess) inquirySuccess.hidden = true;
      inquiryForm.hidden = false;
    });
  }

  // Apply initial state without re-animating before ScrollTrigger
  applyDestinationFilters(false);

  // Expose core instances & state for future section modules
  window.WANDERLORE = {
    lenis,
    state,
    selectedCategory: state.selectedCategory,
    selectedDestination: state.selectedDestination,
  };
});
