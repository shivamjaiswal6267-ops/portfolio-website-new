// Unified 3D Parallax & Portfolio Renderer Engine — Demo Portfolio Template
(function () {
  // DOM Elements
  const preloader = document.getElementById('preloader');
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');
  const progressDetail = document.getElementById('progress-detail');

  const heroStage = document.getElementById('hero-parallax-stage');
  const layerBg = document.getElementById('hero-layer-bg');
  const layerFace = document.getElementById('hero-layer-face');
  const faceImg = document.getElementById('hero-face-img');
  const particlesCanvas = document.getElementById('hero-particles-canvas');

  // Mobile & Low-RAM Device Detection (2GB RAM phones & weak laptops get zero-blur ultra-light mode)
  const isMobile = window.innerWidth < 768 || ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const lowMem = (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 3);
  const lowCpu = (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);
  const isLowEnd = isMobile || lowMem || lowCpu;
  if (isLowEnd) {
    document.documentElement.classList.add('is-low-end');
  }

  // State Variables
  let isLoaded = false;
  let mouseX = 0, mouseY = 0;
  let targetMouseX = 0, targetMouseY = 0;
  let scrollY = 0, targetScrollY = 0;
  let lenisInstance = null;

  // Scroll Lock Helpers for Modals (Blocks Background Leak WITHOUT breaking Mobile Modal/Chat Scroll!)
  function lockBodyScroll() {
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    document.documentElement.style.overscrollBehavior = 'none';
    if (lenisInstance) lenisInstance.stop();
  }

  function unlockBodyScroll() {
    const activeModals = document.querySelectorAll('.modal-overlay.active, .cinema-modal-overlay.active');
    if (activeModals.length === 0) {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      document.body.style.overscrollBehavior = '';
      document.documentElement.style.overscrollBehavior = '';
      if (lenisInstance) lenisInstance.start();
    }
  }

  // =========================================================================
  // PRELOADER & ASSET LOADER
  // =========================================================================
  function initPreloader() {
    let loadedAssets = 0;
    const criticalAssets = [
      'images/hero-bg.webp',
      'images/hero-face.webp',
      'images/gig-showreel.webp'
    ];
    const totalAssets = criticalAssets.length;

    function updateLoaderProgress(pct) {
      if (progressBar) progressBar.style.width = `${pct}%`;
      if (progressText) progressText.textContent = `${pct}%`;
    }

    function checkComplete() {
      loadedAssets++;
      const pct = Math.min(100, Math.floor((loadedAssets / totalAssets) * 100));
      updateLoaderProgress(pct);

      if (loadedAssets >= totalAssets && !isLoaded) {
        dismissPreloader();
      }
    }

    criticalAssets.forEach((src) => {
      const imgObj = new Image();
      imgObj.src = src;
      const done = () => checkComplete();
      if (typeof imgObj.decode === 'function') {
        imgObj.decode().then(done).catch(done);
      } else {
        imgObj.onload = done;
        imgObj.onerror = done;
      }
    });

    // Safety timeout to dismiss preloader (faster on mobile, 750ms max on desktop)
    setTimeout(() => {
      dismissPreloader();
    }, isMobile ? 350 : 750);
  }

  function dismissPreloader() {
    if (isLoaded) return;
    isLoaded = true;
    if (progressBar) progressBar.style.width = '100%';
    if (progressText) progressText.textContent = '100%';
    if (progressDetail) progressDetail.textContent = 'Ready!';

    setTimeout(() => {
      if (preloader) preloader.classList.add('loaded');
    }, isMobile ? 80 : 300);
  }

  // =========================================================================
  // 3D PARALLAX & FIXED CHARACTER ENGINE
  // Layer 1 (Bg): Slow background shift
  // Layer 2 (Face): Position FIXED in CENTER, zero X/Y translate, 3D scroll depth breathing effect
  // Layer 3 (Particles): Scroll-velocity reactive depth particles
  // =========================================================================
  function init3DParallax() {
    if (isLowEnd) return;

    // Mousemove listener (Desktop)
    window.addEventListener('mousemove', (e) => {
      targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    // Scroll listener
    window.addEventListener('scroll', () => {
      targetScrollY = window.scrollY || window.pageYOffset || 0;
    }, { passive: true });

    let parallaxActive = true;
    document.addEventListener('visibilitychange', () => {
      parallaxActive = !document.hidden;
      if (parallaxActive) requestAnimationFrame(renderParallax);
    });

    // Main 3D Parallax Animation Loop (transform-only — pauses while editing or hidden!)
    function renderParallax() {
      if (!parallaxActive) return;
      if (document.body.classList.contains('is-visual-edit-mode')) {
        setTimeout(() => requestAnimationFrame(renderParallax), 350);
        return;
      }
      const lerp = 0.08;
      mouseX += (targetMouseX - mouseX) * lerp;
      mouseY += (targetMouseY - mouseY) * lerp;
      scrollY += (targetScrollY - scrollY) * lerp;

      // 1. Background layer: Moves SLOWEST (Fixed full page)
      const bgX = mouseX * -10;
      const bgY = mouseY * -6;

      if (layerBg) {
        layerBg.style.transform = `translate3d(${bgX.toFixed(2)}px, ${bgY.toFixed(2)}px, 0)`;
      }

      // 2. Face layer: Pure GPU transform breathing scale (no per-frame drop-shadow repaint!)
      const scrollPhase = scrollY * 0.005;
      const breathScale = 1 + Math.sin(scrollPhase) * 0.015 + Math.abs(mouseX) * 0.006;

      if (faceImg) {
        faceImg.style.transform = `translate(-50%, -50%) scale(${breathScale.toFixed(4)}) translateZ(0)`;
      }

      // 3. Particles canvas subtle background shift
      const particleX = mouseX * 18;
      const particleY = mouseY * 12;

      if (particlesCanvas) {
        particlesCanvas.style.transform = `translate3d(${particleX.toFixed(2)}px, ${particleY.toFixed(2)}px, 0)`;
      }

      requestAnimationFrame(renderParallax);
    }

    requestAnimationFrame(renderParallax);
  }

  // =========================================================================
  // SCROLL-VELOCITY RESPONSIVE PARTICLES SYSTEM (Flying Through Space Effect)
  // Upward when scrolling DOWN, Downward when scrolling UP, speed matched to scroll
  // =========================================================================
  function initFloatingParticles() {
    if (!particlesCanvas) return;

    if (isLowEnd) {
      particlesCanvas.style.display = 'none';
      return;
    }

    const ctx = particlesCanvas.getContext('2d');
    let particles = [];
    const particleCount = 32;

    let prevScrollPos = window.scrollY || 0;
    let currentScrollVel = 0;

    let isMobileScrolling = false;
    let mobileScrollTimeout = null;

    window.addEventListener('scroll', () => {
      const curY = window.scrollY || window.pageYOffset || 0;
      const delta = curY - prevScrollPos;
      prevScrollPos = curY;
      // Accumulate velocity to make particles react dynamically to scroll speed
      currentScrollVel += delta * 0.45;

      if (isMobile) {
        isMobileScrolling = true;
        clearTimeout(mobileScrollTimeout);
        mobileScrollTimeout = setTimeout(() => {
          isMobileScrolling = false;
        }, 120);
      }
    }, { passive: true });

    function resizeParticlesCanvas() {
      const dpr = window.devicePixelRatio || 1;
      particlesCanvas.width = particlesCanvas.offsetWidth * dpr;
      particlesCanvas.height = particlesCanvas.offsetHeight * dpr;
      ctx.scale(dpr, dpr);
    }

    resizeParticlesCanvas();
    window.addEventListener('resize', resizeParticlesCanvas, { passive: true });

    class Particle {
      constructor() {
        this.reset(true);
      }

      reset(initial = false, direction = 'up') {
        const width = particlesCanvas.offsetWidth || window.innerWidth;
        const height = particlesCanvas.offsetHeight || window.innerHeight;

        this.x = Math.random() * width;
        if (initial) {
          this.y = Math.random() * height;
        } else if (direction === 'down') {
          // Reset at top if moving downward
          this.y = -15;
        } else {
          // Reset at bottom if moving upward
          this.y = height + 15;
        }

        this.radius = Math.random() * 2.8 + 1.0;
        this.baseSpeedY = Math.random() * 0.7 + 0.3;
        this.speedX = (Math.random() - 0.5) * 0.4;
        this.alpha = Math.random() * 0.65 + 0.25;
        this.alphaSpeed = Math.random() * 0.015 + 0.005;
        this.alphaDirection = Math.random() > 0.5 ? 1 : -1;

        // Keep ~25% crisp white sparkles; the rest dynamically follow the active theme color
        this.isWhiteParticle = Math.random() > 0.75;
      }

      update() {
        const height = particlesCanvas.offsetHeight || window.innerHeight;
        const width = particlesCanvas.offsetWidth || window.innerWidth;

        // Move upward when scrolling down (currentScrollVel > 0)
        // Move downward when scrolling up (currentScrollVel < 0)
        const moveDistY = this.baseSpeedY + currentScrollVel;
        this.y -= moveDistY;
        this.x += this.speedX;

        this.alpha += this.alphaSpeed * this.alphaDirection;
        if (this.alpha >= 0.85) this.alphaDirection = -1;
        if (this.alpha <= 0.15) this.alphaDirection = 1;

        // Reset boundaries
        if (this.y < -20) {
          this.reset(false, 'up');
        } else if (this.y > height + 20) {
          this.reset(false, 'down');
        }

        if (this.x < -20 || this.x > width + 20) {
          this.x = Math.random() * width;
        }
      }

      draw() {
        const rgb = window._activeThemeRgb || '255, 69, 0';
        // Lightweight soft halo (replaces expensive per-frame Canvas shadowBlur!)
        if (!this.isWhiteParticle) {
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.radius * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${(this.alpha * 0.22).toFixed(2)})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.isWhiteParticle
          ? `rgba(255, 255, 255, ${this.alpha.toFixed(2)})`
          : `rgba(${rgb}, ${this.alpha.toFixed(2)})`;
        ctx.fill();
      }
    }

    particles = Array.from({ length: particleCount }, () => new Particle());

    let particlesActive = true;
    document.addEventListener('visibilitychange', () => {
      particlesActive = !document.hidden;
      if (particlesActive) requestAnimationFrame(animateParticles);
    });

    function animateParticles() {
      if (!particlesActive) return;
      if (document.body.classList.contains('is-visual-edit-mode')) {
        setTimeout(() => requestAnimationFrame(animateParticles), 350);
        return;
      }

      const width = particlesCanvas.offsetWidth || window.innerWidth;
      const height = particlesCanvas.offsetHeight || window.innerHeight;

      ctx.clearRect(0, 0, width, height);

      // Smoothly decay scroll velocity back to zero when scrolling stops
      currentScrollVel *= 0.90;

      particles.forEach((p) => {
        p.update();
        p.draw();
      });

      requestAnimationFrame(animateParticles);
    }

    requestAnimationFrame(animateParticles);
  }

  // =========================================================================
  // CONTACT FORM WHATSAPP INTEGRATION
  // =========================================================================
  function initContactForm() {
    const contactForm = document.getElementById('contact-form');
    if (!contactForm) return;

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();

      const nameInput = document.getElementById('contact-name');
      const serviceSelect = document.getElementById('contact-service');
      const messageInput = document.getElementById('contact-message');

      const name = nameInput ? nameInput.value.trim() : '';
      const service = serviceSelect ? serviceSelect.value : '';
      const message = messageInput ? messageInput.value.trim() : '';

      if (!name || !service) {
        alert('Please enter your name and select a service.');
        return;
      }

      const waSocial = Array.isArray(window.portfolioSocialLinks)
        ? window.portfolioSocialLinks.find(s => s && (s.platform === 'whatsapp' || /wa\.me\//i.test(s.url || '')))
        : null;
      const rawWa = (waSocial && waSocial.url) || (window.portfolioSettings && window.portfolioSettings.link_whatsapp) || '';
      const rawPhone = (window.portfolioSettings && window.portfolioSettings.contact_phone_val) || '9876543210';
      const waMatch = rawWa.match(/wa\.me\/(\d+)/i);
      const phoneDigits = rawPhone.replace(/\D+/g, '');
      const targetWaNumber = waMatch
        ? waMatch[1]
        : (phoneDigits.length === 10 ? `91${phoneDigits}` : (phoneDigits || '919876543210'));

      const formattedText = message
        ? `Hi, my name is ${name}. I need help with: ${service}. Message: ${message}`
        : `Hi, my name is ${name}. I need help with: ${service}.`;
      const whatsappUrl = `https://wa.me/${targetWaNumber}?text=${encodeURIComponent(formattedText)}`;

      if (window.gtag) gtag('event', 'contact_click', { event_category: 'Conversion', method: 'WhatsApp' });

      window.open(whatsappUrl, '_blank');
    });
  }

  // =========================================================================
  // CENTRALIZED PROJECTS DATA (GOOGLE SHEET LIVE SYNC + JSON FALLBACK)
  // =========================================================================
  const PORTFOLIO_SHEET_CONFIG = {
    // Paste your new demo Google Sheet URL or Sheet ID below (Share Sheet as "Anyone with the link -> Viewer")
    sheetUrlOrId: '',
    // Tab 1 (Projects) — leave empty for the first sheet tab
    sheetName: '',
    // Tab 2 (Settings) — optional second tab for variable stats, bio & pricing
    settingsSheetName: 'Settings',
    // Google Apps Script Web App URL for live saving from Visual Live-Edit Mode (leave empty for Prototype Preview Mode)
    adminWebAppUrl: 'https://script.google.com/macros/s/AKfycbwlacelSdSrDYqWnE_8_aaCKa-LbwHL2bzy1mpUF1EjmdzOK4iw5hisenNmldCOJhMOkg/exec'
  };

  window.pricingLockRequired = true;
  window.portfolioSettings = {};

  const defaultProjectsData = [
    {
      "id": 1,
      "title": "AI Product Commercial Reel — Lifestyle Brand",
      "category": "AI COMMERCIAL",
      "categorySlug": "ai-video editing",
      "description": "High-converting vertical AI commercial reel featuring dynamic product pacing, custom sound design, and retention-focused storytelling.",
      "youtubeId": "H0g3pCASyz4",
      "thumbnail": "images/ai-commercial-1.webp",
      "showInCarousel": true,
      "tags": ["AI Commercial", "Premiere Pro", "Branding", "Reel"]
    },
    {
      "id": 2,
      "title": "Clean Talking-Head Social Media Reel",
      "category": "AI COMMERCIAL",
      "categorySlug": "ai-video editing",
      "description": "Polished talking-head reel edit with hook-driven pacing, synchronized kinetic captions, and crisp studio audio enhancement.",
      "youtubeId": "cIppQuO4TdE",
      "thumbnail": "images/ai-commercial-2.webp",
      "showInCarousel": true,
      "tags": ["Talking Head", "Reels", "Video Editing", "Captions"]
    },
    {
      "id": 3,
      "title": "Cinematic AI Brand Short Film",
      "category": "AI SHORT FILM",
      "categorySlug": "ai-video scripting editing",
      "description": "Story-driven short film built with AI visual generation, consistent character direction, atmospheric sound design, and Premiere Pro editing.",
      "youtubeId": "VJKznoS4TIo",
      "thumbnail": "https://img.youtube.com/vi/VJKznoS4TIo/maxresdefault.jpg",
      "showInCarousel": true,
      "tags": ["AI Film", "Storytelling", "Premiere Pro", "Cinematic"]
    },
    {
      "id": 4,
      "title": "SaaS & Mobile App Walkthrough Video",
      "category": "TUTORIAL & MOTION",
      "categorySlug": "motion editing",
      "description": "Clear, engaging product walkthrough featuring custom scriptwriting, natural AI voiceover, smooth UI callouts, and a strong call to action.",
      "youtubeId": "aNH3TN466LU",
      "thumbnail": "https://img.youtube.com/vi/aNH3TN466LU/maxresdefault.jpg",
      "showInCarousel": true,
      "tags": ["App Tutorial", "ElevenLabs", "Premiere Pro", "Scriptwriting"]
    },
    {
      "id": 5,
      "title": "Educational Campaign — Promotional Short Film",
      "category": "AI SHORT FILM",
      "categorySlug": "ai-video scripting editing",
      "description": "Narrative promotional campaign created for a fictional education institute using custom scripting, AI visuals, voiceover, and sound design.",
      "youtubeId": "ovGpENKV_Yc",
      "thumbnail": "images/scholarship-promotion-ai.webp",
      "showInCarousel": true,
      "tags": ["AI Short Film", "Promotion", "Scriptwriting", "Voiceover"]
    },
    {
      "id": 6,
      "title": "Your Featured Showreel — Introduce Your Best Work Here",
      "category": "SHOWREEL",
      "categorySlug": "ai-video editing",
      "description": "A showcase reel introducing your signature style, creative workflow, and the results you deliver for brands, creators, and agencies.",
      "youtubeId": "ZQwVLIkF0cQ",
      "thumbnail": "images/gig-showreel.webp",
      "showInCarousel": false,
      "tags": ["Showreel", "AI Commercial", "Client Service", "Portfolio"]
    },
    {
      "id": 7,
      "title": "Product Demo & Motion Graphics Guide",
      "category": "TUTORIAL & MOTION",
      "categorySlug": "motion editing ai-video",
      "description": "Detailed software tutorial combining crisp screen capture, custom After Effects motion graphics, voiceover narration, and conversion pacing.",
      "youtubeId": "HRAMQcXxt9I",
      "thumbnail": "https://img.youtube.com/vi/HRAMQcXxt9I/maxresdefault.jpg",
      "showInCarousel": false,
      "tags": ["After Effects", "Motion Graphics", "Voiceover", "Demo Video"]
    },
    {
      "id": 8,
      "title": "AI Commercial Highlights Reel",
      "category": "AI COMMERCIAL",
      "categorySlug": "ai-video editing",
      "description": "Demo montage of AI-generated commercial ads combining scriptwriting, ElevenLabs voiceover, prompt engineering, and Premiere Pro finishing.",
      "youtubeId": "ckwfOdij-uQ",
      "thumbnail": "https://img.youtube.com/vi/ckwfOdij-uQ/maxresdefault.jpg",
      "showInCarousel": false,
      "tags": ["AI Video", "Premiere Pro", "ElevenLabs", "Commercial"]
    },
    {
      "id": 9,
      "title": "Fintech Promo — Story-Driven AI Ad",
      "category": "AI SHORT FILM",
      "categorySlug": "ai-video scripting editing",
      "description": "Concept-to-delivery narrative ad showcasing fintech services through AI scene generation, tight editing, and After Effects sound design.",
      "youtubeId": "RmndE-qelJ8",
      "thumbnail": "images/kjsst-mobile-finance.webp",
      "showInCarousel": false,
      "tags": ["AI Short Film", "Premiere Pro", "After Effects", "Direction"]
    },
    {
      "id": 10,
      "title": "High-Energy Fashion Brand Montage",
      "category": "MOTION GRAPHICS",
      "categorySlug": "motion editing",
      "description": "Fast-paced kinetic intro and fashion brand teaser featuring custom typography, 3D motion graphics, and stylized VFX crafted in After Effects.",
      "youtubeId": "XOiF_tvb0xo",
      "thumbnail": "images/breaking-bad-montage.webp",
      "showInCarousel": false,
      "tags": ["After Effects", "Motion Graphics", "Typography", "VFX"]
    },
    {
      "id": 11,
      "title": "E-Commerce Comparison Ad — Demo Spot",
      "category": "AI COMMERCIAL",
      "categorySlug": "ai-video editing",
      "description": "Punchy online-vs-retail commercial spot built with AI product visuals, clean compositing, kinetic typography, and social-ready pacing.",
      "youtubeId": "bACz4j1bdJg",
      "thumbnail": "images/kmr-wholesale.webp",
      "showInCarousel": false,
      "tags": ["AI Commercial", "Premiere Pro", "Compositing", "E-commerce"]
    }
  ];

  window.projectsData = defaultProjectsData;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function extractGoogleSheetId(input) {
    const raw = String(input || '').trim();
    if (!raw) return '';
    const urlMatch = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    if (urlMatch) return urlMatch[1];
    return /^[a-zA-Z0-9_-]{20,}$/.test(raw) ? raw : '';
  }

  function extractYouTubeInfo(urlOrId) {
    const raw = String(urlOrId || '').trim();
    if (!raw) return { youtubeId: '', isShortsUrl: false };

    const isShortsUrl = /\/shorts\//i.test(raw);
    const patterns = [
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/i,
      /[?&]v=([a-zA-Z0-9_-]{11})/i,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/i,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/i,
      /^([a-zA-Z0-9_-]{11})$/
    ];

    for (const pattern of patterns) {
      const match = raw.match(pattern);
      if (match && match[1]) {
        return { youtubeId: match[1], isShortsUrl };
      }
    }
    return { youtubeId: raw, isShortsUrl };
  }

  function slugifyCategoryLabel(label) {
    return String(label || '')
      .toLowerCase()
      .trim()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function normalizeCategorySlugs(rawCategories, rawTags, rawBadge) {
    const combined = [rawCategories, rawTags, rawBadge]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (/\b(all|all work|sab|sab kuch|everything)\b/.test(combined)) {
      const allKnown = (window.portfolioCategories || [])
        .map(c => c.slug)
        .filter(s => s && s !== 'all');
      return allKnown.length > 0 ? allKnown.join(' ') : 'ai-video editing motion scripting';
    }

    const slugs = new Set();
    if (/(ai[\s\-_]*video|ai[\s\-_]*(commercial|short|film|reel|ad)|veo|elevenlabs|\bai\b)/.test(combined)) {
      slugs.add('ai-video');
    }
    if (/(video[\s\-_]*edit|editing|edit|reel|cut|footage|premiere|tutorial)/.test(combined)) {
      slugs.add('editing');
    }
    if (/(motion[\s\-_]*graphic|motion|vfx|3d|kinetic|after[\s\-_]*effects|animation)/.test(combined)) {
      slugs.add('motion');
    }
    if (/(script[\s\-_]*writ|scripting|script|story|narrative|copy)/.test(combined)) {
      slugs.add('scripting');
    }

    // Match any dynamic custom category labels/slugs user created in View All Work
    if (Array.isArray(window.portfolioCategories)) {
      window.portfolioCategories.forEach(cat => {
        if (!cat || cat.slug === 'all') return;
        const lbl = String(cat.label || '').toLowerCase();
        if ((cat.slug && combined.includes(cat.slug)) || (lbl && combined.includes(lbl))) {
          slugs.add(cat.slug);
        }
      });
    }

    // Also turn explicitly comma-separated rawCategories tokens into slugs if needed
    String(rawCategories || '')
      .split(',')
      .map(s => slugifyCategoryLabel(s))
      .filter(Boolean)
      .forEach(s => {
        if (s !== 'all' && s !== 'all-work') slugs.add(s);
      });

    if (slugs.size === 0) {
      return 'ai-video editing';
    }
    return Array.from(slugs).join(' ');
  }

  function inferBadgeLabel(rawBadge, categorySlug) {
    const cleaned = String(rawBadge || '').trim();
    if (cleaned) return cleaned.toUpperCase();
    if (categorySlug.includes('motion') && !categorySlug.includes('ai-video')) return 'MOTION GRAPHICS';
    if (categorySlug.includes('scripting') && categorySlug.includes('ai-video')) return 'AI SHORT FILM';
    if (categorySlug.includes('ai-video')) return 'AI COMMERCIAL';
    if (categorySlug.includes('scripting')) return 'SCRIPT & STORY';
    return 'VIDEO EDITING';
  }

  function parseIsShowreel(rawPlacement) {
    return /showreel/i.test(String(rawPlacement || ''));
  }

  function parseShowInCarousel(rawPlacement) {
    const val = String(rawPlacement || '').trim().toLowerCase();
    if (!val) return false;
    if (/showreel/.test(val) && !/(carousel|loop)/.test(val)) return false;
    return /(yes|true|1|carousel|loop|both|featured|home)/.test(val) && !/^(no|false|0|all only|modal only)$/.test(val);
  }

  function parseIsVertical(rawFormat, isShortsUrl, customThumb) {
    const fmt = String(rawFormat || '').trim().toLowerCase();
    if (/^(long|16:9|16:09|landscape|wide|horizontal)$/.test(fmt)) return false;
    if (/(shorts|short|reel|vertical|portrait|0?9:16)/.test(fmt)) return true;
    return Boolean(isShortsUrl && !customThumb);
  }

  function resolveThumbnailSrc(rawThumb, youtubeId) {
    const cleaned = String(rawThumb || '').trim();
    if (cleaned) {
      if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) return cleaned;
      return 'images/' + cleaned.replace(/^(\/?public\/?|\/?images\/)+/, '');
    }
    if (!youtubeId) return '';
    // Always try maxresdefault first so custom-uploaded YouTube & Shorts thumbnails display properly
    return `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`;
  }

  function fetchYouTubeOEmbed(youtubeId) {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + youtubeId)}&format=json`;
    return fetch(oembedUrl)
      .then(res => (res.ok ? res.json() : null))
      .catch(() => null);
  }

  function enrichMissingYouTubeMetadata(items) {
    const needsLookup = items.filter(item => item.needsTitleLookup || item.needsDescLookup);
    if (needsLookup.length === 0) return Promise.resolve(items);

    return Promise.all(
      items.map(item => {
        if (!item.needsTitleLookup && !item.needsDescLookup) return Promise.resolve(item);
        return fetchYouTubeOEmbed(item.youtubeId).then(meta => {
          const ytTitle = meta && meta.title ? String(meta.title).trim() : '';
          if (item.needsTitleLookup && ytTitle) {
            item.title = ytTitle;
          }
          if (item.needsDescLookup) {
            const label = ytTitle || item.title;
            const author = meta && meta.author_name ? ` by ${String(meta.author_name).trim()}` : '';
            item.description = (label && label !== 'Featured Video Project')
              ? `${label}${author} — crafted for high audience retention, crisp pacing, and visual impact.`
              : 'High-impact video production tailored for audience retention and brand conversion.';
          }
          delete item.needsTitleLookup;
          delete item.needsDescLookup;
          return item;
        });
      })
    );
  }

  function parseGoogleSheetGviz(responseText) {
    const jsonStart = responseText.indexOf('{');
    const jsonEnd = responseText.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) throw new Error('Invalid Google Sheet response');

    const payload = JSON.parse(responseText.slice(jsonStart, jsonEnd + 1));
    const table = payload && payload.table;
    if (!table || !Array.isArray(table.cols) || !Array.isArray(table.rows)) return [];

    const getCell = (row, idx) => {
      if (idx < 0 || !row || !row.c || !row.c[idx]) return '';
      const cell = row.c[idx];
      return String(cell.v !== null && cell.v !== undefined ? cell.v : (cell.f || '')).trim();
    };

    let dataRows = table.rows;
    let headers = table.cols.map(c => String((c && c.label) || '').trim().toLowerCase());

    // Fallback: if Google gviz didn't extract labels into cols, treat row 0 as headers
    if (headers.every(h => !h) && dataRows.length > 0) {
      headers = table.cols.map((_, idx) => getCell(dataRows[0], idx).toLowerCase());
      dataRows = dataRows.slice(1);
    }

    const findColIndex = (candidates) => {
      const exactIdx = headers.findIndex(h => candidates.some(c => h === c));
      if (exactIdx !== -1) return exactIdx;
      return headers.findIndex(h => candidates.some(c => h.includes(c)));
    };

    const idxTitle = findColIndex(['title', 'project title', 'video title', 'name']);
    const idxBadge = findColIndex(['badge', 'category label', 'label']);
    const idxCategories = findColIndex(['categories', 'filter categories', 'category', 'filter', 'type']);
    const idxYouTube = findColIndex(['youtubelink', 'youtube link', 'youtube id', 'youtubeid', 'video link', 'youtube', 'link', 'url']);
    const idxFormat = findColIndex(['format', 'aspect', 'ratio', 'orientation']);
    const idxPlacement = findColIndex(['placement', 'showincarousel', 'show in carousel', 'carousel', 'loop']);
    const idxThumb = findColIndex(['thumbnail', 'custom thumbnail', 'thumb', 'image']);
    const idxDesc = findColIndex(['description', 'desc', 'details']);
    const idxTags = findColIndex(['tags', 'tech tags', 'skills']);

    const items = [];
    dataRows.forEach((row, i) => {
      const rawTitle = getCell(row, idxTitle);
      const rawYouTube = getCell(row, idxYouTube);
      if (!rawTitle && !rawYouTube) return;

      const { youtubeId, isShortsUrl } = extractYouTubeInfo(rawYouTube);
      if (!youtubeId) return;

      const rawCategories = getCell(row, idxCategories);
      const rawBadge = getCell(row, idxBadge);
      const rawTags = getCell(row, idxTags);
      const rawFormat = getCell(row, idxFormat);
      const rawPlacement = getCell(row, idxPlacement);
      const rawThumb = getCell(row, idxThumb);
      const rawDesc = getCell(row, idxDesc);

      const categorySlug = normalizeCategorySlugs(rawCategories, rawTags, rawBadge);
      const category = inferBadgeLabel(rawBadge, categorySlug);
      const isVertical = parseIsVertical(rawFormat, isShortsUrl, rawThumb);
      const tags = rawTags
        ? rawTags.split(',').map(t => t.trim()).filter(Boolean)
        : categorySlug.split(' ').map(s => s.toUpperCase());

      items.push({
        id: i + 1,
        title: rawTitle || 'Featured Video Project',
        category,
        categorySlug,
        description: rawDesc || 'High-impact video production tailored for audience retention and brand conversion.',
        youtubeId,
        thumbnail: rawThumb,
        isVertical,
        isShowreel: parseIsShowreel(rawPlacement),
        showInCarousel: parseShowInCarousel(rawPlacement),
        tags,
        needsTitleLookup: !rawTitle,
        needsDescLookup: !rawDesc
      });
    });

    return items;
  }

  // Auto-remove double-blur layer when a "Shorts"-tagged image is actually 16:9 landscape
  window.syncThumbOrientation = function (imgEl) {
    if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return;
    if (imgEl.naturalWidth >= imgEl.naturalHeight) {
      const thumbBox = imgEl.closest('.project-thumb');
      if (thumbBox && thumbBox.classList.contains('is-vertical-thumb')) {
        thumbBox.classList.remove('is-vertical-thumb');
        const blurBg = thumbBox.querySelector('.project-thumb-blur-bg');
        if (blurBg) blurBg.remove();
        imgEl.classList.remove('project-thumb-main');
      }
    }
  };

  function isLoadedLandscapeInDom(src) {
    if (!src) return false;
    const imgs = document.querySelectorAll('.project-thumb img');
    for (let i = 0; i < imgs.length; i++) {
      const im = imgs[i];
      if ((im.getAttribute('src') || '') === src && im.complete && im.naturalWidth > 0 && im.naturalWidth >= im.naturalHeight) {
        return true;
      }
    }
    return false;
  }

  function createProjectCardHTML(item, isCarousel = false) {
    const thumbSrc = resolveThumbnailSrc(item.thumbnail, item.youtubeId);
    // Keep Shorts blur for real vertical videos, but skip blur if image is already known landscape
    const isVertical = Boolean(item.isVertical) && !isLoadedLandscapeInDom(thumbSrc);
    const fallbackSrc = `https://img.youtube.com/vi/${escapeHtml(item.youtubeId)}/hqdefault.jpg`;
    const catSlug = escapeHtml(item.categorySlug || 'ai-video editing');
    const titleSafe = escapeHtml(item.title);
    const categorySafe = escapeHtml(item.category);
    const descSafe = escapeHtml(item.description);
    const ytIdSafe = escapeHtml(item.youtubeId);
    const tagSpans = (item.tags || []).map(t => `<span>${escapeHtml(t)}</span>`).join('');
    const loadAttrs = isCarousel ? 'loading="eager" decoding="sync"' : 'loading="lazy" decoding="async"';

    const thumbInnerHTML = isVertical
      ? `<img class="project-thumb-blur-bg" src="${escapeHtml(thumbSrc)}" ${loadAttrs} aria-hidden="true" alt="" onerror="this.src='${fallbackSrc}'">
         <img class="project-thumb-main" src="${escapeHtml(thumbSrc)}" ${loadAttrs} onload="window.syncThumbOrientation&&window.syncThumbOrientation(this)" onerror="this.src='${fallbackSrc}'" alt="${titleSafe}">`
      : `<img src="${escapeHtml(thumbSrc)}" ${loadAttrs} onerror="this.src='${fallbackSrc}'" alt="${titleSafe}">`;

    return `
      <div class="project-card ${isCarousel ? 'carousel-card' : 'modal-project-card'}" data-id="${escapeHtml(item.id)}" data-category="${catSlug}" data-youtube-id="${ytIdSafe}">
        <div class="project-thumb${isVertical ? ' is-vertical-thumb' : ''}">
          ${thumbInnerHTML}
          <div class="play-overlay">
            <span class="play-btn">▶</span>
          </div>
        </div>
        <div class="project-body">
          <span class="project-tag">${categorySafe}</span>
          <h3 class="project-title">${titleSafe}</h3>
          <p class="project-desc">${descSafe}</p>
          <div class="project-tech-tags">
            ${tagSpans}
          </div>
        </div>
      </div>
    `;
  }

  function loadProjectsFromJsonFallback() {
    fetch('data/projects.json')
      .then(res => {
        if (!res.ok) throw new Error('Fetch failed');
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          window.projectsData = data;
          renderAllProjects(data);
        } else {
          renderAllProjects(defaultProjectsData);
        }
      })
      .catch(() => {
        fetch('projects.json')
          .then(res => res.json())
          .then(data => {
            if (Array.isArray(data) && data.length > 0) {
              window.projectsData = data;
              renderAllProjects(data);
            } else {
              renderAllProjects(defaultProjectsData);
            }
          })
          .catch(() => renderAllProjects(defaultProjectsData));
      });
  }

  function parseGoogleSheetSettingsGviz(responseText) {
    const jsonStart = responseText.indexOf('{');
    const jsonEnd = responseText.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) return null;

    const payload = JSON.parse(responseText.slice(jsonStart, jsonEnd + 1));
    const table = payload && payload.table;
    if (!table || !Array.isArray(table.cols) || !Array.isArray(table.rows)) return null;

    const getCell = (row, idx) => {
      if (idx < 0 || !row || !row.c || !row.c[idx]) return '';
      const cell = row.c[idx];
      return String(cell.v !== null && cell.v !== undefined ? cell.v : (cell.f || '')).trim();
    };

    let dataRows = table.rows;
    let headers = table.cols.map(c => String((c && c.label) || '').trim().toLowerCase());
    if (headers.every(h => !h) && dataRows.length > 0) {
      headers = table.cols.map((_, idx) => getCell(dataRows[0], idx).toLowerCase());
      dataRows = dataRows.slice(1);
    }

    // Guard: if Google returned the Projects tab because Settings tab doesn't exist yet, bail safely
    if (headers.some(h => h.includes('youtubelink') || h.includes('youtube'))) {
      return null;
    }

    const idxKey = headers.findIndex(h => h === 'key' || h.includes('key') || h.includes('setting'));
    const idxValue = headers.findIndex(h => h === 'value' || h.includes('value'));
    if (idxKey === -1 || idxValue === -1) return null;

    // Only creator credit stays locked (not bound to data-setting); Name, Brand & Copyright are editable!
    const lockedKeys = new Set(['creator_credit']);

    const settings = {};
    dataRows.forEach(row => {
      const k = getCell(row, idxKey).toLowerCase().replace(/[\s-]+/g, '_');
      const v = getCell(row, idxValue);
      if (k && !lockedKeys.has(k)) {
        if (v !== '' || k.startsWith('link_')) {
          settings[k] = v;
        }
      }
    });

    return settings;
  }

  function applyPortfolioSettings(settings) {
    if (!settings || typeof settings !== 'object') return;
    window.portfolioSettings = Object.assign({}, window.portfolioSettings || {}, settings);

    const lockedKeys = new Set(['creator_credit']);
    const setElementsText = (key, text) => {
      if (text === undefined || text === null || text === '' || lockedKeys.has(key)) return;
      document.querySelectorAll(`[data-setting="${key}"]`).forEach(el => {
        el.textContent = text;
      });
    };

    if (settings.site_theme && typeof window.applySiteTheme === 'function') {
      window.applySiteTheme(settings.site_theme);
    }
    if (settings.ai_ui_json && typeof window.applyAiUiMap === 'function') {
      try { window.applyAiUiMap(JSON.parse(settings.ai_ui_json)); } catch (e) {}
    }
    if (settings.site_ui_json && typeof window.applySiteUiMap === 'function') {
      try { window.applySiteUiMap(JSON.parse(settings.site_ui_json)); } catch (e) {}
    }
    if (settings.editor_ui_json && typeof window.applyEditorUiMap === 'function') {
      try { window.applyEditorUiMap(JSON.parse(settings.editor_ui_json)); } catch (e) {}
    }

    if (typeof window.hydrateDynamicSectionsFromSettings === 'function') {
      window.hydrateDynamicSectionsFromSettings(window.portfolioSettings);
      if (typeof window.refreshRevealTargets === 'function') {
        window.refreshRevealTargets(true);
      }
    }

    Object.keys(settings).forEach(k => {
      if (lockedKeys.has(k) || k.endsWith('_json')) return;
      const val = settings[k];

      if (k.startsWith('img_')) {
        if (val) {
          document.querySelectorAll(`[data-edit-img="${k}"]`).forEach(img => {
            img.src = val;
          });
        }
        return;
      }

      if (k.startsWith('link_')) {
        const cleanUrl = (val || '').trim();
        const isHidden = !cleanUrl || /^(none|hide|off)$/i.test(cleanUrl);
        document.querySelectorAll(`[data-edit-link="${k}"]`).forEach(a => {
          if (isHidden) {
            a.style.display = 'none';
          } else {
            a.style.display = '';
            a.href = cleanUrl;
          }
        });
        return;
      }

      if (val && document.querySelector(`[data-edit-icon="${k}"]`)) {
        document.querySelectorAll(`[data-edit-icon="${k}"]`).forEach(el => {
          el.textContent = val;
        });
      }

      if (val) {
        setElementsText(k, val);
      }
    });

    if (settings.contact_email_val) {
      document.querySelectorAll('a.contact-link[data-setting="contact_email_val"]').forEach(a => {
        a.href = `mailto:${settings.contact_email_val.trim()}`;
      });
    }

    if (settings.contact_phone_val) {
      document.querySelectorAll('a.contact-link[data-setting="contact_phone_val"]').forEach(a => {
        a.href = `tel:${settings.contact_phone_val.trim()}`;
      });
    }

    if (settings.experience_years && !settings.experience_years_label) {
      setElementsText('experience_years_label', `${settings.experience_years} Years`);
    }
    if (settings.experience_years && !settings.experience_modal_title) {
      setElementsText('experience_modal_title', `${settings.experience_years} Years Career Timeline`);
    }
    if (settings.subscribers && !settings.subscribers_label) {
      setElementsText('subscribers_label', `${settings.subscribers} Subscribers`);
    }
    if (settings.location && !settings.location_worldwide) {
      setElementsText('location_worldwide', `${settings.location} (Available Worldwide)`);
    }

    if (settings.pricing_locked !== undefined) {
      const lockVal = String(settings.pricing_locked).trim().toLowerCase();
      window.pricingLockRequired = !(/^(no|false|0|unlocked|open|off)$/.test(lockVal));
      if (typeof window.updatePricingWidgetUI === 'function') {
        window.updatePricingWidgetUI();
      }
      const veLockEl = document.getElementById('ve-lock-state');
      const veLockBtn = document.getElementById('ve-toggle-lock-btn');
      const isOff = window.pricingLockRequired === false;
      if (veLockEl) veLockEl.textContent = isOff ? 'OFF' : 'ON';
      if (veLockBtn) {
        const firstNode = veLockBtn.firstChild;
        if (firstNode && firstNode.nodeType === 3) {
          firstNode.textContent = `${isOff ? '🔓' : '🔒'} Pricing Lock: `;
        }
        veLockBtn.title = isOff
          ? 'OFF: Visitors open Pricing directly (click to turn ON)'
          : 'ON: Visitors watch 1 video to unlock Pricing (click to turn OFF)';
      }
    }
  }

  function loadSettingsFromSheet(sheetId) {
    if (!sheetId) return;
    const candidateTabs = [PORTFOLIO_SHEET_CONFIG.settingsSheetName || 'Settings', 'Sheet2']
      .filter((name, idx, arr) => name && arr.indexOf(name) === idx);

    function tryNextTab(index) {
      if (index >= candidateTabs.length) return;
      const tabName = candidateTabs[index];
      const settingsUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&headers=1&sheet=${encodeURIComponent(tabName)}`;
      fetch(settingsUrl)
        .then(res => (res.ok ? res.text() : null))
        .then(text => {
          const parsed = text ? parseGoogleSheetSettingsGviz(text) : null;
          if (parsed && Object.keys(parsed).length > 0) {
            applyPortfolioSettings(parsed);
          } else {
            tryNextTab(index + 1);
          }
        })
        .catch(() => tryNextTab(index + 1));
    }

    tryNextTab(0);
  }

  function loadAndRenderProjectsData() {
    const urlParams = new URLSearchParams(window.location.search);
    const querySheetId = extractGoogleSheetId(urlParams.get('sheet'));
    const configSheetId = extractGoogleSheetId(PORTFOLIO_SHEET_CONFIG.sheetUrlOrId);
    const sheetId = querySheetId || configSheetId;

    if (!sheetId) {
      loadProjectsFromJsonFallback();
      return;
    }

    loadSettingsFromSheet(sheetId);

    const sheetParam = PORTFOLIO_SHEET_CONFIG.sheetName
      ? `&sheet=${encodeURIComponent(PORTFOLIO_SHEET_CONFIG.sheetName)}`
      : '';
    const gvizUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&headers=1${sheetParam}`;

    fetch(gvizUrl)
      .then(res => {
        if (!res.ok) throw new Error('Google Sheet fetch failed');
        return res.text();
      })
      .then(text => {
        const sheetItems = parseGoogleSheetGviz(text);
        if (Array.isArray(sheetItems) && sheetItems.length > 0) {
          return enrichMissingYouTubeMetadata(sheetItems).then(enrichedItems => {
            window.projectsData = enrichedItems;
            renderAllProjects(enrichedItems);
          });
        } else {
          loadProjectsFromJsonFallback();
        }
      })
      .catch(() => {
        loadProjectsFromJsonFallback();
      });
  }

  function updateHeroShowreelCard(dataList) {
    const showreelCandidates = dataList.filter(p => p.isShowreel === true);
    if (showreelCandidates.length === 0) return;

    // Pick the newest/last row marked as Hero Showreel so choosing a new one overrides older ones
    const activeShowreel = showreelCandidates[showreelCandidates.length - 1];
    const showcaseCard = document.getElementById('hero-gig-showcase');
    const thumbImg = document.getElementById('hero-gig-thumb');
    const titleEl = document.getElementById('hero-gig-title');

    const prevYtId = showcaseCard ? showcaseCard.getAttribute('data-youtube-id') : '';
    if (showcaseCard && activeShowreel.youtubeId) {
      showcaseCard.setAttribute('data-youtube-id', activeShowreel.youtubeId);
    }
    if (thumbImg && activeShowreel.youtubeId) {
      const currentSrc = thumbImg.getAttribute('src') || '';
      const hasCustomThumb = Boolean(activeShowreel.thumbnail && activeShowreel.thumbnail.trim());
      // Preserve crisp fast local webp if same default showreel & no custom thumbnail was specified
      if (!hasCustomThumb && activeShowreel.youtubeId === prevYtId && currentSrc.startsWith('images/')) {
        thumbImg.alt = activeShowreel.title || 'Featured Showreel';
      } else {
        const nextSrc = resolveThumbnailSrc(activeShowreel.thumbnail, activeShowreel.youtubeId);
        if (nextSrc && nextSrc !== currentSrc) {
          const pre = new Image();
          pre.onload = () => {
            thumbImg.src = nextSrc;
            thumbImg.alt = activeShowreel.title || 'Featured Showreel';
          };
          pre.src = nextSrc;
        }
      }
    }
    if (titleEl && activeShowreel.title) {
      titleEl.textContent = activeShowreel.title;
    }
  }

  function getContainerCardsSignature(containerEl) {
    if (!containerEl) return '';
    return Array.from(containerEl.children)
      .filter(el => el.classList && el.classList.contains('project-card') && !el.classList.contains('is-clone'))
      .map(el => {
        const yt = el.getAttribute('data-youtube-id') || '';
        const img = el.querySelector('.project-thumb img:not(.project-thumb-blur-bg)');
        const src = img ? (img.getAttribute('src') || '') : '';
        const title = (el.querySelector('.project-title')?.textContent || '').trim();
        const cat = (el.querySelector('.project-tag')?.textContent || '').trim();
        const desc = (el.querySelector('.project-desc')?.textContent || '').trim();
        return `${yt}|${src}|${title}|${cat}|${desc}`;
      })
      .join(';;');
  }

  function getItemsSignature(items) {
    return (items || [])
      .map(item => {
        const yt = item.youtubeId || '';
        const src = resolveThumbnailSrc(item.thumbnail, item.youtubeId);
        const title = String(item.title || '').trim();
        const cat = String(item.category || '').trim();
        const desc = String(item.description || '').trim();
        return `${yt}|${src}|${title}|${cat}|${desc}`;
      })
      .join(';;');
  }

  function renderAllProjects(dataList) {
    updateHeroShowreelCard(dataList);

    const carouselEl = document.getElementById('projects-carousel');
    const modalGridEl = document.getElementById('modal-projects-grid');

    if (carouselEl) {
      const explicitCarouselItems = dataList.filter(p => p.showInCarousel === true);
      let carouselItems = explicitCarouselItems;

      if (carouselItems.length === 0) {
        const carouselVideoIds = [
          'H0g3pCASyz4',
          'cIppQuO4TdE',
          'VJKznoS4TIo',
          'aNH3TN466LU',
          'ovGpENKV_Yc'
        ];
        carouselItems = carouselVideoIds
          .map(id => dataList.find(p => p.youtubeId === id))
          .filter(Boolean);
        if (carouselItems.length === 0) {
          carouselItems = dataList.slice(0, 5);
        }
      }

      // Skip tearing down & rebuilding DOM when Google Sheet matches already-rendered cards
      if (getContainerCardsSignature(carouselEl) !== getItemsSignature(carouselItems)) {
        carouselEl.removeAttribute('data-cloned');
        carouselEl.innerHTML = carouselItems.map(item => createProjectCardHTML(item, true)).join('');
        initProjectsCarousel();
      }
    }

    if (modalGridEl) {
      if (getContainerCardsSignature(modalGridEl) !== getItemsSignature(dataList)) {
        modalGridEl.innerHTML = dataList.map(item => createProjectCardHTML(item, false)).join('');
        initProjectsModal();
      }
    }
  }

  // =========================================================================
  // IN-WEBSITE CINEMA VIDEO PLAYER LIGHTBOX ENGINE (NO REDIRECTS)
  // ====================================================================  // =========================================================================
  // IN-WEBSITE CINEMA VIDEO PLAYER LIGHTBOX ENGINE (NO REDIRECTS)
  // =========================================================================
  function initCinemaModal() {
    const cinemaModal = document.getElementById('cinema-video-modal');
    const cinemaIframe = document.getElementById('cinema-iframe');
    const closeBtn = document.getElementById('close-cinema-modal-btn');

    if (!cinemaModal || !cinemaIframe) return;

    // Bulletproof runtime check: move cinemaModal to body root to avoid parent overflow/transform clipping
    if (cinemaModal.parentElement !== document.body) {
      document.body.appendChild(cinemaModal);
    }

    window.openCinemaPlayer = function (youtubeId) {
      if (!youtubeId) return;
      if (cinemaModal.parentElement !== document.body) {
        document.body.appendChild(cinemaModal);
      }
      cinemaIframe.src = 'https://www.youtube.com/embed/' + youtubeId + '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
      cinemaModal.classList.add('active');
      lockBodyScroll();

      if (window.gtag) gtag('event', 'video_play', { event_category: 'Portfolio', video_id: youtubeId });

      // Unlock pricing upon watching video
      localStorage.setItem('hasWatchedVideo', 'true');
      if (typeof window.markVideoAsWatched === 'function') {
        window.markVideoAsWatched();
      }
    };

    window.closeCinemaPlayer = function () {
      cinemaModal.classList.remove('active');
      cinemaIframe.src = '';
      unlockBodyScroll();
    };

    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.closeCinemaPlayer();
      });
    }

    cinemaModal.addEventListener('click', (e) => {
      if (e.target === cinemaModal) {
        window.closeCinemaPlayer();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && cinemaModal.classList.contains('active')) {
        window.closeCinemaPlayer();
      }
    });

    // Global Event Delegation: Clicking any project card or play overlay opens Cinema Player
    document.addEventListener('click', (e) => {
      const card = e.target.closest('[data-youtube-id]');
      if (card && !e.target.closest('.carousel-arrow')) {
        const youtubeId = card.getAttribute('data-youtube-id');
        if (youtubeId && window.openCinemaPlayer) {
          window.openCinemaPlayer(youtubeId);
        }
      }
    });
  }

  // =========================================================================
  // HORIZONTAL SLIDER PROJECTS CAROUSEL (SEAMLESS INFINITE LOOP)
  // =========================================================================
  function initProjectsCarousel() {
    const carousel = document.getElementById('projects-carousel');
    if (!carousel) return;

    // Clean up any previously running carousel instance
    if (window._carouselController && typeof window._carouselController.destroy === 'function') {
      window._carouselController.destroy();
      window._carouselController = null;
    }

    // Remove only stale clones; preserve original card DOM nodes so images never flash/reload
    Array.from(carousel.querySelectorAll('.is-clone')).forEach(el => el.remove());

    let originalCards = Array.from(carousel.children).filter(card => !card.classList.contains('is-clone'));
    if (originalCards.length === 0) return;

    const N = originalCards.length;

    originalCards.forEach(card => {
      card.classList.remove('is-clone', 'pos-active', 'pos-inactive');
    });

    // Create cloned sets before and after original cards for seamless infinite loop
    const firstOriginal = originalCards[0];
    originalCards.forEach(card => {
      const cloneBefore = card.cloneNode(true);
      cloneBefore.classList.add('is-clone');
      carousel.insertBefore(cloneBefore, firstOriginal);
    });

    originalCards.forEach(card => {
      const cloneAfter = card.cloneNode(true);
      cloneAfter.classList.add('is-clone');
      carousel.appendChild(cloneAfter);
    });

    const allCards = Array.from(carousel.getElementsByClassName('carousel-card'));
    let virtualIndex = 0; // 0 to N-1 maps to the middle set (N to 2N-1)
    let isTransitioning = false;
    let autoSlideTimer = null;
    let transitionTimeout = null;

    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');
    const dotsContainer = document.getElementById('carousel-dots');

    let cachedCardWidth = 0;
    let cachedContainerWidth = 0;
    let cachedGap = 0;

    function measureCarousel() {
      const firstCard = allCards[0];
      const trackContainer = carousel.parentElement;
      const defaultWidth = isMobile ? Math.floor(window.innerWidth * 0.82) : 340;
      cachedContainerWidth = (trackContainer && trackContainer.offsetWidth > 0) ? trackContainer.offsetWidth : window.innerWidth;
      cachedCardWidth = (firstCard && firstCard.offsetWidth > 0) ? firstCard.offsetWidth : defaultWidth;
      const computedGap = parseFloat(window.getComputedStyle(carousel).columnGap || window.getComputedStyle(carousel).gap);
      cachedGap = Number.isFinite(computedGap) ? computedGap : (isMobile ? 16 : 24);
    }

    function updateCarousel(withTransition = true) {
      if (!cachedCardWidth || !cachedContainerWidth) {
        measureCarousel();
      }
      const cardWidth = cachedCardWidth;
      const containerWidth = cachedContainerWidth;
      const step = cardWidth + cachedGap;

      const trackIndex = N + virtualIndex;
      // Exact integer pixel offset stops subpixel shimmer/flicker while sliding on mobile GPUs
      const offsetX = Math.round(containerWidth / 2 - cardWidth / 2 - trackIndex * step);

      if (withTransition) {
        carousel.classList.remove('is-snapping');
        carousel.style.transition = 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)';
        isTransitioning = true;

        clearTimeout(transitionTimeout);
        // Safety timeout slightly longer than 500ms slide so it never cuts motion short
        transitionTimeout = setTimeout(() => {
          finishCarouselTransition();
        }, 600);
      } else {
        // Freeze BOTH track and card transitions during invisible clone -> real card wrap (zero pop-up!)
        carousel.classList.add('is-snapping');
        carousel.style.transition = 'none';
        isTransitioning = false;
        clearTimeout(transitionTimeout);
      }

      // Center active card horizontally (exact integer translate3d for clean single-layer GPU slide)
      carousel.style.transform = `translate3d(${offsetX}px, 0, 0)`;

      const realIndex = ((virtualIndex % N) + N) % N;

      // Toggle classes only when changed so cards aren't needlessly re-styled every slide
      allCards.forEach((card, idx) => {
        const isActive = idx === trackIndex;
        card.classList.toggle('pos-active', isActive);
        card.classList.toggle('pos-inactive', !isActive);
      });

      if (!withTransition) {
        // Commit the snapped frame immediately before re-enabling transitions on next frame
        void carousel.offsetWidth;
        requestAnimationFrame(() => {
          carousel.classList.remove('is-snapping');
        });
      }

      // Update dots
      if (dotsContainer) {
        const dots = dotsContainer.getElementsByClassName('dot');
        Array.from(dots).forEach((dot, idx) => {
          dot.classList.toggle('active', idx === realIndex);
        });
      }
    }

    function finishCarouselTransition() {
      if (!isTransitioning) return;
      isTransitioning = false;
      clearTimeout(transitionTimeout);

      if (virtualIndex >= N) {
        virtualIndex = virtualIndex % N;
        updateCarousel(false);
      } else if (virtualIndex < 0) {
        virtualIndex = ((virtualIndex % N) + N) % N;
        updateCarousel(false);
      }
    }

    function handleTransitionEnd(e) {
      // Ignore bubbled transitionend events from child cards (prevents early cut-off & loop pop-up!)
      if (e && (e.target !== carousel || e.propertyName !== 'transform')) return;
      finishCarouselTransition();
    }

    // Direct assignment prevents multiple or stale closures on transitionend
    carousel.ontransitionend = handleTransitionEnd;

    function nextSlide() {
      if (isTransitioning) return;
      virtualIndex++;
      updateCarousel(true);
    }

    function prevSlide() {
      if (isTransitioning) return;
      virtualIndex--;
      updateCarousel(true);
    }

    // Pause auto-slide when off-screen so it never steals GPU frames while scrolling Hero/Showreel/Pricing
    let isCarouselInView = true;
    let carouselObserver = null;

    function startAutoSlide() {
      stopAutoSlide();
      if (!isCarouselInView || document.hidden) return;
      autoSlideTimer = setInterval(nextSlide, 3500);
      window._carouselAutoSlideTimer = autoSlideTimer;
    }

    function stopAutoSlide() {
      if (autoSlideTimer) {
        clearInterval(autoSlideTimer);
        autoSlideTimer = null;
      }
      if (window._carouselAutoSlideTimer) {
        clearInterval(window._carouselAutoSlideTimer);
        window._carouselAutoSlideTimer = null;
      }
    }

    function resetAutoSlide() {
      stopAutoSlide();
      startAutoSlide();
    }

    // Create pagination dots for original N items
    if (dotsContainer) {
      dotsContainer.innerHTML = '';
      originalCards.forEach((_, idx) => {
        const dot = document.createElement('div');
        dot.className = `dot ${idx === 0 ? 'active' : ''}`;
        dot.addEventListener('click', () => {
          if (isTransitioning) return;
          virtualIndex = idx;
          updateCarousel(true);
          resetAutoSlide();
        });
        dotsContainer.appendChild(dot);
      });
    }

    if (nextBtn) {
      nextBtn.onclick = () => {
        nextSlide();
        resetAutoSlide();
      };
    }

    if (prevBtn) {
      prevBtn.onclick = () => {
        prevSlide();
        resetAutoSlide();
      };
    }

    // Card click listener
    allCards.forEach((card, idx) => {
      card.onclick = (e) => {
        const targetVirt = idx - N;
        if (targetVirt !== virtualIndex && !isTransitioning) {
          virtualIndex = targetVirt;
          updateCarousel(true);
          resetAutoSlide();
        }
      };
    });

    // Hover pause & resume
    const parentContainer = carousel.closest('.carousel-wrapper') || carousel.parentElement;
    const onMouseEnter = () => stopAutoSlide();
    const onMouseLeave = () => startAutoSlide();
    if (parentContainer) {
      parentContainer.addEventListener('mouseenter', onMouseEnter);
      parentContainer.addEventListener('mouseleave', onMouseLeave);
    }

    // Ignore vertical-only resize events (Android Chrome address bar hide/show during scroll!)
    let lastViewportWidth = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === lastViewportWidth) return;
      lastViewportWidth = window.innerWidth;
      measureCarousel();
      updateCarousel(false);
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Touch Swipe Gesture Engine (Smooth Mobile Touch Carousel)
    let touchStartX = 0;
    let touchStartY = 0;
    const onTouchStart = (e) => {
      stopAutoSlide();
      if (e.touches && e.touches.length > 0) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    };

    const onTouchEnd = (e) => {
      if (e.changedTouches && e.changedTouches.length > 0) {
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        const deltaY = e.changedTouches[0].clientY - touchStartY;

        // Trigger swipe if horizontal movement > vertical movement and threshold > 35px
        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 35) {
          if (deltaX < 0) {
            nextSlide();
          } else {
            prevSlide();
          }
        }
      }
      resetAutoSlide();
    };

    carousel.addEventListener('touchstart', onTouchStart, { passive: true });
    carousel.addEventListener('touchend', onTouchEnd, { passive: true });

    // Pause auto-slide when app/tab goes to background & snap cleanly on return (prevents mid-slide wakeup glitch)
    const onVisibilityChange = () => {
      if (document.hidden) {
        stopAutoSlide();
        if (isTransitioning) {
          finishCarouselTransition();
        }
      } else {
        updateCarousel(false);
        startAutoSlide();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    updateCarousel(false);
    if ('IntersectionObserver' in window) {
      const targetSection = carousel.closest('.projects-section') || carousel;
      carouselObserver = new IntersectionObserver((entries) => {
        const visible = entries.some(entry => entry.isIntersecting);
        isCarouselInView = visible;
        if (visible) startAutoSlide();
        else stopAutoSlide();
      }, { threshold: 0.05 });
      carouselObserver.observe(targetSection);
    } else {
      startAutoSlide();
    }

    // Store cleanup controller for future re-render calls
    window._carouselController = {
      destroy: () => {
        stopAutoSlide();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (carouselObserver) {
          carouselObserver.disconnect();
          carouselObserver = null;
        }
        clearTimeout(transitionTimeout);
        carousel.ontransitionend = null;
        if (parentContainer) {
          parentContainer.removeEventListener('mouseenter', onMouseEnter);
          parentContainer.removeEventListener('mouseleave', onMouseLeave);
        }
        window.removeEventListener('resize', onResize);
        carousel.removeEventListener('touchstart', onTouchStart);
        carousel.removeEventListener('touchend', onTouchEnd);
      }
    };
  }

  // =========================================================================
  // VIEW ALL PROJECTS MODAL GALLERY ENGINE
  // =========================================================================
  function initProjectsModal() {
    const modal = document.getElementById('all-projects-modal');
    const openBtn = document.getElementById('open-projects-modal-btn');
    const closeBtn = document.getElementById('close-projects-modal-btn');
    if (!modal) return;

    function openModal() {
      modal.classList.add('active');
      lockBodyScroll();
      if (lenisInstance) lenisInstance.stop();
      if (window.gtag) gtag('event', 'view_all_projects', { event_category: 'Portfolio' });
    }

    function closeModal() {
      modal.classList.remove('active');
      unlockBodyScroll();
      if (lenisInstance) lenisInstance.start();
    }

    window.openProjectsModal = openModal;
    window.closeModal = closeModal;

    if (!modal._modalEventsBound) {
      if (openBtn) {
        openBtn.addEventListener('click', (e) => {
          if (document.body.classList.contains('is-visual-edit-mode') && e.target.closest('[data-setting], [data-edit-icon]')) {
            return;
          }
          openModal();
        });
      }
      if (closeBtn) closeBtn.addEventListener('click', closeModal);

      // Close when clicking outside container
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });

      // ESC key close
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
          closeModal();
        }
      });

      modal._modalEventsBound = true;
    }

    // Category Filters (Delegated so dynamic add/remove tabs work seamlessly)
    const filtersBar = modal.querySelector('.modal-filters');
    if (filtersBar && !filtersBar._filtersBound) {
      filtersBar.addEventListener('click', (e) => {
        if (e.target.closest('.ve-chip-del-btn, .ve-add-item-btn')) return;
        const tab = e.target.closest('.filter-tab');
        if (!tab) return;

        modal.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const filter = tab.getAttribute('data-filter') || '';
        modal.querySelectorAll('.modal-project-card').forEach(card => {
          const category = (card.getAttribute('data-category') || '').toLowerCase();
          if (filter === 'all' || category.split(/\s+/).includes(filter.toLowerCase()) || category.includes(filter.toLowerCase())) {
            card.classList.remove('hide');
          } else {
            card.classList.add('hide');
          }
        });
      });
      filtersBar._filtersBound = true;
    }

    const modalCards = modal.querySelectorAll('.modal-project-card');
    // Open Cinema Video Player on Modal Card click
    modalCards.forEach(card => {
      card.addEventListener('click', (e) => {
        if (document.body.classList.contains('is-visual-edit-mode') && e.target.closest('[data-setting], [data-edit-icon], [data-edit-img]')) {
          return;
        }
        const targetCard = e.target.closest('[data-youtube-id]');
        const youtubeId = targetCard ? targetCard.getAttribute('data-youtube-id') : card.getAttribute('data-youtube-id');
        if (youtubeId && window.openCinemaPlayer) {
          window.openCinemaPlayer(youtubeId);
        }
      });
    });
  }

  // =========================================================================
  // FAQ ACCORDION MODAL ENGINE
  // =========================================================================
  function initFaqModal() {
    const modal = document.getElementById('faq-modal');
    const openBtn = document.getElementById('open-faq-btn');
    const closeBtn = document.getElementById('close-faq-btn');
    if (!modal) return;

    function openModal() {
      modal.classList.add('active');
      lockBodyScroll();
    }

    function closeModal() {
      modal.classList.remove('active');
      unlockBodyScroll();
    }

    if (openBtn) {
      openBtn.addEventListener('click', (e) => {
        if (document.body.classList.contains('is-visual-edit-mode') && e.target.closest('[data-setting], [data-edit-icon]')) {
          return;
        }
        openModal();
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeModal();
      }
    });

    // Accordion expand/collapse (delegated so dynamically added FAQs work seamlessly)
    const accordion = modal.querySelector('.faq-accordion');
    if (accordion && !accordion._faqDelegated) {
      accordion.addEventListener('click', (e) => {
        if (e.target.closest('.ve-item-del-btn, .ve-add-item-btn')) return;
        const questionBtn = e.target.closest('.faq-question');
        if (!questionBtn) return;
        const item = questionBtn.closest('.faq-item');
        if (!item) return;

        if (document.body.classList.contains('is-visual-edit-mode') && e.target.closest('[data-setting]')) {
          if (!item.classList.contains('open')) item.classList.add('open');
          return;
        }

        const isOpen = item.classList.contains('open');
        accordion.querySelectorAll('.faq-item').forEach(other => other.classList.remove('open'));
        if (!isOpen) {
          item.classList.add('open');
        }
      });
      accordion._faqDelegated = true;
    }
  }

  // =========================================================================
  // HERO VIEW MY WORK BUTTON REDIRECT
  // =========================================================================
  function initHeroViewWorkBtn() {
    const viewWorkBtn = document.getElementById('hero-view-work-btn');
    const projectsModal = document.getElementById('all-projects-modal');
    if (viewWorkBtn && projectsModal) {
      viewWorkBtn.addEventListener('click', (e) => {
        e.preventDefault();
        projectsModal.classList.add('active');
        lockBodyScroll();
        if (window.gtag) gtag('event', 'view_all_projects', { event_category: 'Portfolio' });
      });
    }
  }

  // =========================================================================
  // EXPERIENCE TIMELINE POPUP ENGINE
  // =========================================================================
  function initExperienceModal() {
    const modal = document.getElementById('experience-modal');
    const openBtn = document.getElementById('open-experience-modal-btn');
    const closeBtn = document.getElementById('close-experience-modal-btn');
    const scrollArea = document.getElementById('timeline-scroll-area');
    const trackFill = document.getElementById('timeline-track-fill');
    const items = modal ? modal.querySelectorAll('.timeline-item') : [];

    if (!modal) return;

    function openModal() {
      modal.classList.add('active');
      lockBodyScroll();
      setTimeout(updateTimelineProgress, 200);
    }

    function closeModal() {
      modal.classList.remove('active');
      unlockBodyScroll();
    }

    if (openBtn) {
      openBtn.addEventListener('click', (e) => {
        if (document.body.classList.contains('is-visual-edit-mode') && e.target.closest('[data-setting], [data-edit-icon]')) {
          return;
        }
        openModal();
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeModal();
      }
    });

    function updateTimelineProgress() {
      if (!scrollArea || !trackFill) return;
      const scrollTop = scrollArea.scrollTop;
      const maxScroll = Math.max(1, scrollArea.scrollHeight - scrollArea.clientHeight);
      let progress = Math.min(100, Math.max(15, (scrollTop / maxScroll) * 100));

      trackFill.style.height = `${progress}%`;

      const currentItems = modal.querySelectorAll('.timeline-item');
      currentItems.forEach((item, idx) => {
        const itemTop = item.offsetTop - scrollArea.offsetTop;
        if (scrollTop + scrollArea.clientHeight * 0.75 >= itemTop || idx === 0) {
          item.classList.add('active');
        } else {
          item.classList.remove('active');
        }
      });
    }

    window.updateTimelineProgress = updateTimelineProgress;

    if (scrollArea) {
      scrollArea.addEventListener('scroll', updateTimelineProgress, { passive: true });
    }
  }

  // =========================================================================
  // GAMIFIED WATCH-TO-UNLOCK PRICING SYSTEM & MODAL ENGINE
  // =========================================================================
  function initPricingSystem() {
    const pricingWidget = document.getElementById('hero-pricing-widget');
    const pricingModal = document.getElementById('pricing-modal');
    const closePricingModalBtn = document.getElementById('close-pricing-modal-btn');
    const lockedToast = document.getElementById('pricing-locked-toast');
    const closeToastBtn = document.getElementById('close-pricing-toast-btn');

    const widgetIcon = document.getElementById('pricing-widget-icon');
    const widgetBadge = document.getElementById('pricing-widget-status-badge');
    const widgetTitle = document.getElementById('pricing-widget-title');
    const widgetSubtext = document.getElementById('pricing-widget-subtext');
    const widgetCounter = document.getElementById('pricing-widget-counter');

    function isUnlocked() {
      return window.pricingLockRequired === false || localStorage.getItem('hasWatchedVideo') === 'true';
    }

    function updatePricingWidgetUI() {
      const unlocked = isUnlocked();
      if (!pricingWidget) return;
      const su = window.portfolioSiteUi || {};

      if (unlocked) {
        pricingWidget.classList.remove('locked');
        pricingWidget.classList.add('unlocked');
        if (widgetIcon) widgetIcon.textContent = '🔓';
        if (widgetBadge) {
          widgetBadge.textContent = su.badgeUnlocked || 'Unlocked';
          widgetBadge.className = 'pricing-widget-status-badge unlocked';
        }
        if (widgetTitle) widgetTitle.textContent = `🔓 ${su.pricingTitle || 'PRICING'}`;
        if (widgetSubtext) widgetSubtext.textContent = su.subUnlocked || 'Instant Access';
        if (widgetCounter) widgetCounter.textContent = `1/1 ${su.counterUnlocked || 'Unlocked'}`;
      } else {
        pricingWidget.classList.remove('unlocked');
        pricingWidget.classList.add('locked');
        if (widgetIcon) widgetIcon.textContent = '🔒';
        if (widgetBadge) {
          widgetBadge.textContent = su.badgeLocked || 'Locked';
          widgetBadge.className = 'pricing-widget-status-badge locked';
        }
        if (widgetTitle) widgetTitle.textContent = `🔒 ${su.pricingTitle || 'PRICING'}`;
        if (widgetSubtext) widgetSubtext.textContent = su.subLocked || 'Watch 1 sample video to unlock';
        if (widgetCounter) widgetCounter.textContent = `0/1 ${su.counterLocked || 'Videos Watched'}`;
      }
    }

    window.updatePricingWidgetUI = updatePricingWidgetUI;
    window.markVideoAsWatched = function () {
      localStorage.setItem('hasWatchedVideo', 'true');
      updatePricingWidgetUI();
    };

    function showLockedToast() {
      if (!lockedToast) return;
      lockedToast.classList.add('active');

      // Auto-scroll smoothly down to #projects (Selected Work section)
      const projectsSection = document.getElementById('projects');
      if (projectsSection) {
        projectsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      // Auto-hide toast after 4.5 seconds
      setTimeout(() => {
        lockedToast.classList.remove('active');
      }, 4500);
    }

    function openPricingModal() {
      if (!pricingModal) return;
      pricingModal.classList.add('active');
      pricingModal.style.display = 'flex';
      pricingModal.style.opacity = '1';
      pricingModal.style.visibility = 'visible';
      pricingModal.style.pointerEvents = 'auto';
      lockBodyScroll();
      if (lenisInstance) lenisInstance.stop();
      if (window.gtag) gtag('event', 'pricing_view', { event_category: 'Engagement' });
    }

    function closePricingModal() {
      if (!pricingModal) return;
      pricingModal.classList.remove('active');
      pricingModal.style.display = '';
      pricingModal.style.opacity = '';
      pricingModal.style.visibility = '';
      pricingModal.style.pointerEvents = '';
      unlockBodyScroll();
      if (lenisInstance) lenisInstance.start();
    }

    // Expose openPricingModal globally
    window.openPricingModal = openPricingModal;

    // Hero Pricing widget click handler
    if (pricingWidget) {
      pricingWidget.onclick = function (e) {
        if (document.body.classList.contains('is-visual-edit-mode')) {
          if (e.target.closest('[data-setting], [data-edit-icon]')) return;
          e.preventDefault();
          e.stopPropagation();
          openPricingModal();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (isUnlocked()) {
          openPricingModal();
        } else {
          showLockedToast();
        }
      };

      pricingWidget.onkeydown = function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (isUnlocked()) {
            openPricingModal();
          } else {
            showLockedToast();
          }
        }
      };
    }

    if (closePricingModalBtn) {
      closePricingModalBtn.addEventListener('click', closePricingModal);
    }

    if (pricingModal) {
      pricingModal.addEventListener('click', (e) => {
        if (e.target === pricingModal) closePricingModal();
      });
    }

    if (closeToastBtn && lockedToast) {
      closeToastBtn.addEventListener('click', () => {
        lockedToast.classList.remove('active');
      });
    }

    // ESC Key listener
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (pricingModal && pricingModal.classList.contains('active')) {
          closePricingModal();
        }
        if (lockedToast && lockedToast.classList.contains('active')) {
          lockedToast.classList.remove('active');
        }
      }
    });

    // Handle CTA buttons inside Pricing Modal (Delegated for dynamically added packages)
    if (pricingModal && !pricingModal._ctaDelegated) {
      pricingModal.addEventListener('click', (e) => {
        const btn = e.target.closest('.pricing-cta-btn');
        if (!btn) return;
        e.preventDefault();
        const requestedService = btn.getAttribute('data-service');
        closePricingModal();

        const contactSection = document.getElementById('contact');
        if (contactSection) {
          contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        if (requestedService) {
          const serviceSelect = document.getElementById('contact-service');
          if (serviceSelect) {
            serviceSelect.value = requestedService;
          }
        }
      });
      pricingModal._ctaDelegated = true;
    }

    // Initial state check
    updatePricingWidgetUI();
  }

  // =========================================================================
  // LENIS SMOOTH SCROLL ENGINE (DESKTOP ONLY — DISABLED ON MOBILE TOUCH)
  // =========================================================================
  function initLenisScroll() {
    if (!isLowEnd && typeof Lenis !== 'undefined') {
      if (!lenisInstance) {
        lenisInstance = new Lenis({
          duration: 0.8,
          wheelMultiplier: 0.9,
          smoothWheel: true,
          smoothTouch: false
        });

        function raf(time) {
          if (lenisInstance) {
            lenisInstance.raf(time);
            requestAnimationFrame(raf);
          }
        }
        requestAnimationFrame(raf);
      }
    } else {
      if (lenisInstance) {
        lenisInstance.destroy();
        lenisInstance = null;
      }
    }
  }

  let lenisResizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(lenisResizeTimer);
    lenisResizeTimer = setTimeout(initLenisScroll, 180);
  }, { passive: true });
  window.addEventListener('DOMContentLoaded', initLenisScroll, { once: true });
  window.addEventListener('load', initLenisScroll, { once: true });

  // Start initialization
  initPreloader();
  initLenisScroll();
  init3DParallax();
  initFloatingParticles();

  // =========================================================================
  // UNIFIED GLOBAL EVENT DELEGATION ENGINE FOR ALL MODALS & CINEMA LIGHTBOX
  // Survives all dynamic DOM re-renders and innerHTML overwrites seamlessly
  // =========================================================================
  function initGlobalModalDelegation() {
    document.addEventListener('click', (e) => {
      const inVisualEdit = document.body.classList.contains('is-visual-edit-mode');
      const clickedEditable = Boolean(e.target.closest('[data-setting], [data-edit-icon], #visual-edit-toolbar, #visual-icon-picker'));

      // 1. Video Project Card Click (Opens Lightbox Video Player)
      const card = e.target.closest('[data-youtube-id]');
      if (card && !e.target.closest('.carousel-arrow') && !e.target.closest('.pricing-cta-btn')) {
        if (inVisualEdit && clickedEditable) return;
        e.preventDefault();
        const youtubeId = card.getAttribute('data-youtube-id');
        if (youtubeId && window.openCinemaPlayer) {
          window.openCinemaPlayer(youtubeId);
        }
        return;
      }

      // 2. View My Work / All Projects Modal
      if (e.target.closest('#hero-view-work-btn') || e.target.closest('#open-projects-modal-btn') || e.target.closest('.open-projects-modal-btn')) {
        if (inVisualEdit && e.target.closest('[data-setting]')) return;
        e.preventDefault();
        const modal = document.getElementById('all-projects-modal');
        if (modal) {
          modal.classList.add('active');
          lockBodyScroll();
          if (window.gtag) gtag('event', 'view_all_projects', { event_category: 'Portfolio' });
        }
        return;
      }

      // 3. FAQ Modal
      if (e.target.closest('#open-faq-btn')) {
        e.preventDefault();
        const modal = document.getElementById('faq-modal');
        if (modal) {
          modal.classList.add('active');
          lockBodyScroll();
        }
        return;
      }

      // 4. Experience Timeline Modal
      if (e.target.closest('#open-experience-modal-btn')) {
        if (inVisualEdit && clickedEditable) return;
        e.preventDefault();
        const modal = document.getElementById('experience-modal');
        if (modal) {
          modal.classList.add('active');
          lockBodyScroll();
        }
        return;
      }

      // 5. Pricing Widget Card
      if (e.target.closest('#hero-pricing-widget')) {
        if (inVisualEdit && clickedEditable) return;
        e.preventDefault();
        if (inVisualEdit || window.pricingLockRequired === false || localStorage.getItem('hasWatchedVideo') === 'true') {
          const modal = document.getElementById('pricing-modal');
          if (modal) {
            modal.classList.add('active');
            lockBodyScroll();
          }
        } else {
          const toast = document.getElementById('pricing-locked-toast');
          if (toast) {
            toast.classList.add('active');
            document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
            setTimeout(() => toast.classList.remove('active'), 4500);
          }
        }
        return;
      }

      // 6. Close Any Modal or Notification Toast
      if (e.target.closest('.modal-close-btn') || e.target.closest('#close-cinema-modal-btn') || e.target.closest('#close-pricing-toast-btn')) {
        e.preventDefault();
        e.stopPropagation();
        closeAllModals();
        return;
      }

      // 7. Click Outside Container (Modal Overlay Backdrop Click)
      if (e.target.classList.contains('modal-overlay') || e.target.classList.contains('cinema-modal-overlay')) {
        closeAllModals();
        return;
      }
    });

    // 8. Global ESC Key Listener
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllModals();
      }
    });
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay.active, .cinema-modal-overlay.active, .pricing-toast-overlay.active').forEach(m => m.classList.remove('active'));
    const iframe = document.getElementById('cinema-iframe');
    if (iframe) iframe.src = '';
    unlockBodyScroll();
    if (lenisInstance) lenisInstance.start();
  }
  window.closeAllModals = closeAllModals;

  // =========================================================================
  // HIDDEN VISUAL LIVE-EDIT MODE, DYNAMIC SECTION LISTS & VIDEOS EDITOR
  // Trigger: Tap copyright 5x or press Ctrl+Shift+D
  // =========================================================================
  function initAdminDevMode() {
    const modal = document.getElementById('admin-dev-modal');
    const copyrightTrigger = document.getElementById('footer-copyright-trigger');
    const loginView = document.getElementById('admin-login-view');
    const dashboardView = document.getElementById('admin-dashboard-view');
    const loginForm = document.getElementById('admin-login-form');
    const passInput = document.getElementById('admin-password-input');
    const loginError = document.getElementById('admin-login-error');
    const loginHint = document.getElementById('admin-login-hint');
    const modeBadge = document.getElementById('admin-mode-badge');
    const saveAllBtn = document.getElementById('admin-save-all-btn');
    const saveStatus = document.getElementById('admin-save-status');
    const addVideoBtn = document.getElementById('admin-add-video-btn');
    const cancelEditBtn = document.getElementById('admin-cancel-edit-btn');
    const videoFormTitle = document.getElementById('admin-video-form-title');
    const videosListEl = document.getElementById('admin-videos-list');
    const videoCountEl = document.getElementById('admin-video-count');

    const visualToolbar = document.getElementById('visual-edit-toolbar');
    const visualStatusPill = document.getElementById('visual-edit-status-pill');
    const veVideosBtn = document.getElementById('ve-open-videos-btn');
    const veMediaBtn = document.getElementById('ve-open-media-btn');
    const veToggleLockBtn = document.getElementById('ve-toggle-lock-btn');
    const veLockStateEl = document.getElementById('ve-lock-state');
    const veResetBtn = document.getElementById('ve-reset-saved-btn');
    const veSaveBtn = document.getElementById('ve-save-publish-btn');
    const veExitBtn = document.getElementById('ve-exit-btn');
    const limitToastEl = document.getElementById('visual-limit-toast');

    const iconPicker = document.getElementById('visual-icon-picker');
    const vipGrid = document.getElementById('vip-grid');
    const vipCloseBtn = document.getElementById('vip-close-btn');
    const vipCustomInput = document.getElementById('vip-custom-input');
    const vipApplyCustomBtn = document.getElementById('vip-apply-custom-btn');

    const mediaModal = document.getElementById('visual-media-modal');
    const closeMediaBtn = document.getElementById('close-visual-media-btn');
    const vmApplyBtn = document.getElementById('vm-apply-btn');

    if (!modal || !loginForm) return;
    [modal, visualToolbar, iconPicker, mediaModal, limitToastEl].forEach(el => {
      if (el && el.parentElement !== document.body) {
        document.body.appendChild(el);
      }
    });

    // Isolate mouse-wheel scroll inside Icon Picker, Logos & Links Modal, and Videos Manager so background page never scrolls
    [iconPicker, mediaModal, modal].forEach(el => {
      if (!el) return;
      el.addEventListener('wheel', (e) => {
        e.stopPropagation();
      }, { passive: true });
    });

    // Only creator credit stays locked; Name, Brand, Copyright & Theme Photos are editable
    const LOCKED_KEYS = new Set(['creator_credit']);

    const SITE_THEME_PRESETS = [
      { id: 'orange', name: 'Ember Orange', color: '#ff4500', rgb: '255, 69, 0' },
      { id: 'blue', name: 'Electric Blue', color: '#3b82f6', rgb: '59, 130, 246' },
      { id: 'purple', name: 'Cyber Purple', color: '#a855f7', rgb: '168, 85, 247' },
      { id: 'emerald', name: 'Emerald Green', color: '#10b981', rgb: '16, 185, 129' },
      { id: 'crimson', name: 'Crimson Red', color: '#ef4444', rgb: '239, 68, 68' },
      { id: 'cyan', name: 'Neon Cyan', color: '#06b6d4', rgb: '6, 182, 212' },
      { id: 'gold', name: 'Royal Gold', color: '#f59e0b', rgb: '245, 158, 11' },
      { id: 'rose', name: 'Sunset Rose', color: '#f43f5e', rgb: '244, 63, 94' },
      { id: 'amber', name: 'Solar Amber', color: '#fb923c', rgb: '251, 146, 60' },
      { id: 'tangerine', name: 'Coral Fire', color: '#ff6b4a', rgb: '255, 107, 74' },
      { id: 'scarlet', name: 'Ruby Scarlet', color: '#dc2626', rgb: '220, 38, 38' },
      { id: 'maroon', name: 'Wine Burgundy', color: '#be123c', rgb: '190, 18, 60' },
      { id: 'magenta', name: 'Hot Magenta', color: '#ec4899', rgb: '236, 72, 153' },
      { id: 'fuchsia', name: 'Electric Fuchsia', color: '#d946ef', rgb: '217, 70, 239' },
      { id: 'violet', name: 'Ultra Violet', color: '#8b5cf6', rgb: '139, 92, 246' },
      { id: 'indigo', name: 'Deep Indigo', color: '#6366f1', rgb: '99, 102, 241' },
      { id: 'cobalt', name: 'Cobalt Sapphire', color: '#2563eb', rgb: '37, 99, 235' },
      { id: 'sky', name: 'Sky Pulse', color: '#0ea5e9', rgb: '14, 165, 233' },
      { id: 'aqua', name: 'Arctic Aqua', color: '#2dd4bf', rgb: '45, 212, 191' },
      { id: 'teal', name: 'Ocean Teal', color: '#14b8a6', rgb: '20, 184, 166' },
      { id: 'mint', name: 'Fresh Mint', color: '#34d399', rgb: '52, 211, 153' },
      { id: 'jade', name: 'Jade Forest', color: '#22c55e', rgb: '34, 197, 94' },
      { id: 'lime', name: 'Acid Lime', color: '#84cc16', rgb: '132, 204, 22' },
      { id: 'chartreuse', name: 'Neon Chartreuse', color: '#a3e635', rgb: '163, 230, 53' },
      { id: 'yellow', name: 'Cyber Yellow', color: '#eab308', rgb: '234, 179, 8' },
      { id: 'bronze', name: 'Warm Bronze', color: '#d97706', rgb: '217, 119, 6' },
      { id: 'copper', name: 'Molten Copper', color: '#ea580c', rgb: '234, 88, 12' },
      { id: 'peach', name: 'Soft Peach', color: '#f97316', rgb: '249, 115, 22' },
      { id: 'blush', name: 'Neon Pink', color: '#fb7185', rgb: '251, 113, 133' },
      { id: 'lavender', name: 'Soft Lavender', color: '#c084fc', rgb: '192, 132, 252' },
      { id: 'silver', name: 'Frost Silver', color: '#cbd5e1', rgb: '203, 213, 225' },
      { id: 'slate', name: 'Graphite Ice', color: '#94a3b8', rgb: '148, 163, 184' }
    ];

    window.applySiteTheme = function(themeId) {
      const valid = SITE_THEME_PRESETS.find(t => t.id === String(themeId || '').trim().toLowerCase()) || SITE_THEME_PRESETS[0];
      document.documentElement.setAttribute('data-theme', valid.id);
      window._activeThemeRgb = valid.rgb;
      window.portfolioSettings.site_theme = valid.id;
      document.querySelectorAll('#vtp-grid .vtp-swatch-btn').forEach(btn => {
        btn.classList.toggle('is-active', btn.getAttribute('data-theme-pick') === valid.id);
      });
    };
    const LIMITS = {
      categories: { min: 2, max: 8 }, // includes 'All Work'
      services: { min: 2, max: 8 },
      tools: { min: 2, max: 12 },
      stats: { min: 2, max: 6 },
      socials: { min: 1, max: 6 },
      faqs: { min: 2, max: 12 },
      timeline: { min: 2, max: 12 },
      pricingPackages: { min: 1, max: 6 },
      pricingRows: { min: 1, max: 6 },
      contactServices: { min: 1, max: 10 }
    };

    const SOCIAL_PLATFORM_PRESETS = {
      youtube: { label: 'YouTube', short: 'YT', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>' },
      instagram: { label: 'Instagram', short: 'IG', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>' },
      facebook: { label: 'Facebook', short: 'FB', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>' },
      fiverr: { label: 'Fiverr', short: 'FI', defaultImg: 'images/fiverr-logo.png', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#1dbf73"/><text x="12" y="16" text-anchor="middle" fill="#fff" font-size="11" font-weight="900" font-family="sans-serif">fi</text></svg>' },
      whatsapp: { label: 'WhatsApp', short: 'WA', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.461C6.302 21.843 1.843 17.384 1.843 11.63 1.843 6.883 5.419 2.973 10.12 2.058c.632-.123 1.282-.187 1.933-.187 5.753 0 10.212 4.459 10.212 10.213 0 2.274-.727 4.488-2.096 6.304l1.378 5.034-5.132-1.348c-1.748 1.159-3.805 1.771-5.91 1.771M12.053 0C5.397 0 0 5.397 0 12.053c0 2.126.556 4.197 1.61 6.024L0 24l6.107-1.603c1.767.963 3.766 1.47 5.946 1.47 6.656 0 12.053-5.397 12.053-12.053C24.106 5.397 18.709 0 12.053 0z"/></svg>' },
      linkedin: { label: 'LinkedIn', short: 'IN', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>' },
      twitter: { label: 'X / Twitter', short: 'X', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>' },
      threads: { label: 'Threads', short: '@', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M16.5 11.5c0 3-1.8 4.8-4.5 4.8-2 0-3.3-1-3.3-2.5 0-1.6 1.4-2.5 3.6-2.5 2.4 0 4.6 1 5.6 2.8.8 1.5.7 3.7-.9 5.3-1.3 1.3-3.2 2-5.4 2C6.8 21.4 3.5 18 3.5 12S6.8 2.6 11.6 2.6c4.2 0 7.4 2.5 8.1 6.4"/><path d="M9.6 8.7c.8-.9 2-1.3 3.3-1.2 2.2.2 3.6 1.7 3.6 4"/></svg>' },
      pinterest: { label: 'Pinterest', short: 'PIN', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z"/></svg>' },
      tiktok: { label: 'TikTok', short: 'TT', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>' },
      behance: { label: 'Behance', short: 'Bē', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.228 15.01h-2.228v-2.01h2.261c1.878 0 2.003 2.01-.033 2.01zm6.758-2.677h3.018c-.117-1.715-2.73-1.977-3.018 0zm-6.804-3.333h-2.182v2h2.389c1.673 0 1.937-2-.207-2zm15.818-4v14c0 2.761-2.238 5-5 5h-14c-2.762 0-5-2.239-5-5v-14c0-2.761 2.238-5 5-5h14c2.762 0 5 2.239 5 5zm-12.14 6.698c1.196-.59 1.564-1.855 1.384-2.838-.366-1.999-2.248-2.36-4.017-2.36h-4.727v11h4.828c3.64 0 5.019-2.164 4.498-4.518-.232-1.053-1.04-1.691-1.966-1.284zm2.14 1.302h5.984c.134-3.194-1.77-5.134-4.294-5.134-2.46 0-4.432 1.883-4.432 4.651 0 2.78 1.918 4.483 4.477 4.483 2.018 0 3.443-.921 4.027-2.502h-2.192c-.257.649-.899.946-1.635.946-1.158 0-1.908-.776-1.935-2.444zm.514-5h4.5v1.3h-4.5v-1.3z"/></svg>' },
      dribbble: { label: 'Dribbble', short: 'Dr', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.375 0 0 5.375 0 12s5.375 12 12 12 12-5.375 12-12S18.625 0 12 0zm7.934 5.535a10.228 10.228 0 0 1 2.288 6.322c-.34-.07-3.743-.762-7.172-.329-.073-.17-.145-.343-.22-.515-.214-.493-.446-.979-.69-1.456 3.746-1.529 5.45-3.727 5.794-4.022zM12 1.787c2.591 0 4.959.97 6.762 2.567-.28.395-1.812 2.4-5.415 3.757-1.676-3.068-3.53-5.586-3.835-5.993A10.285 10.285 0 0 1 12 1.787zm-4.464 1.07c.294.39 2.11 2.912 3.803 5.932-4.788 1.275-9.01 1.253-9.475 1.244a10.24 10.24 0 0 1 5.672-7.176zm-5.749 9.16v-.313c.455.01 5.414.075 10.517-1.448.215.42.42.845.613 1.274-.098.027-.197.056-.294.086-5.265 1.7-8.067 6.34-8.334 6.803A10.175 10.175 0 0 1 1.787 12.017zM12 22.213a10.17 10.17 0 0 1-6.517-2.345c.213-.436 2.382-4.639 8.216-6.544.032-.01.062-.02.092-.029a33.24 33.24 0 0 1 2.42 7.826A10.16 10.16 0 0 1 12 22.213zm5.92-1.883a34.89 34.89 0 0 0-2.244-7.456c3.19-.506 5.975.324 6.322.435a10.24 10.24 0 0 1-4.078 7.021z"/></svg>' },
      vimeo: { label: 'Vimeo', short: 'VM', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.977 6.416c-.105 2.338-1.739 5.543-4.894 9.609-3.268 4.247-6.026 6.37-8.29 6.37-1.409 0-2.578-1.294-3.553-3.881L5.322 11.4C4.603 8.816 3.834 7.522 3.01 7.522c-.179 0-.806.378-1.881 1.132L0 7.197a315.065 315.065 0 0 0 3.501-3.128C5.08 2.701 6.266 1.984 7.055 1.91c1.867-.18 3.016 1.1 3.447 3.838.465 2.953.789 4.789.971 5.507.539 2.45 1.131 3.674 1.776 3.674.502 0 1.256-.796 2.265-2.385 1.004-1.589 1.54-2.797 1.612-3.628.144-1.371-.395-2.061-1.614-2.061-.574 0-1.167.121-1.777.391 1.186-3.868 3.434-5.757 6.762-5.637 2.473.06 3.628 1.664 3.493 4.797l-.013.01z"/></svg>' },
      github: { label: 'GitHub', short: 'GH', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>' },
      telegram: { label: 'Telegram', short: 'TG', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>' },
      discord: { label: 'Discord', short: 'DC', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028z"/></svg>' },
      upwork: { label: 'Upwork', short: 'UP', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.561 13.158c-1.102 0-2.135-.467-3.074-1.227l.228-1.076.008-.042c.207-1.143.849-3.06 2.839-3.06 1.492 0 2.703 1.212 2.703 2.703-.001 1.489-1.212 2.702-2.704 2.702zm0-8.14c-2.539 0-4.51 1.649-5.31 4.366-1.22-1.834-2.148-4.036-2.687-5.892H7.828v7.112a2.551 2.551 0 0 1-2.547 2.548 2.55 2.55 0 0 1-2.545-2.548V3.492H0v7.112c0 2.914 2.37 5.303 5.281 5.303 2.913 0 5.283-2.389 5.283-5.303v-1.19c.529 1.107 1.182 2.229 1.974 3.221l-1.673 7.873h2.797l1.213-5.71c1.063.679 2.285 1.109 3.686 1.109 3 0 5.439-2.452 5.439-5.45 0-3-2.439-5.439-5.439-5.439z"/></svg>' },
      freelancer: { label: 'Freelancer', short: 'FL', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.096 3.076l1.634 2.292L24 3.076M5.503 20.924l4.474-4.374-2.692-2.89m6.133-10.584L11.027 5.23l4.022.15M4.124 3.077l.857 1.76 4.734.294m-3.058 7.072l3.497-6.522L0 5.13m7.064 7.485l3.303 3.548 3.643-3.57 1.13-6.652-4.439-.228Z"/></svg>' },
      reddit: { label: 'Reddit', short: 'RD', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/></svg>' },
      spotify: { label: 'Spotify', short: 'SP', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>' },
      email: { label: 'Email', short: 'EM', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg>' },
      custom: { label: 'Website / Custom', short: 'WEB', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>' }
    };

    const SOFTWARE_LOGO_PRESETS = {
      none: { label: 'Text Badge Only', group: '', svg: '' },

      // --- PC Video Editing & Motion Graphics (11) ---
      premiere: { label: 'Adobe Premiere Pro (Pr)', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#00005b" stroke="#9999ff" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" fill="#9999ff" font-size="10.5" font-weight="800" font-family="sans-serif">Pr</text></svg>' },
      aftereffects: { label: 'Adobe After Effects (Ae)', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#00005b" stroke="#d699ff" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" fill="#d699ff" font-size="10.5" font-weight="800" font-family="sans-serif">Ae</text></svg>' },
      davinci: { label: 'DaVinci Resolve', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#18181b"/><circle cx="12" cy="8" r="3.2" fill="#ef4444"/><circle cx="8.5" cy="14.2" r="3.2" fill="#22c55e"/><circle cx="15.5" cy="14.2" r="3.2" fill="#3b82f6"/></svg>' },
      finalcut: { label: 'Final Cut Pro', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="4" fill="#18181b" stroke="#a855f7" stroke-width="1.4"/><path d="M4 9h16" stroke="#ec4899" stroke-width="2"/><path d="M7 4l2.5 5M12 4l2.5 5M17 4l2 5" stroke="#38bdf8" stroke-width="1.6"/><polygon points="10,12 10,17 15,14.5" fill="#fff"/></svg>' },
      vegas: { label: 'VEGAS Pro', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0055a5"/><path d="M6.5 7l5.5 10.5L17.5 7" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      filmora: { label: 'Wondershare Filmora', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0e1f26"/><path d="M8 6l6 6-6 6" stroke="#22d3ee" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.5 10.5l4.5 4.5-4.5 3" stroke="#10b981" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      capcutpc: { label: 'CapCut Desktop', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0f0f12" stroke="#fff" stroke-width="1.4"/><path d="M5.5 8l13 8M18.5 8l-13 8" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/><path d="M5.5 8h4M5.5 16h4M14.5 8h4M14.5 16h4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>' },
      avid: { label: 'Avid Media Composer', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#2e1065" stroke="#a78bfa" stroke-width="1.4"/><path d="M6 17l6-10 6 10M8.5 13.5h7" stroke="#c4b5fd" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      camtasia: { label: 'Camtasia', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#15803d"/><polygon points="9.5,7.5 17,12 9.5,16.5" fill="#bbf7d0"/></svg>' },
      nuke: { label: 'Foundry Nuke', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#18181b" stroke="#facc15" stroke-width="1.5"/><circle cx="12" cy="12" r="2.2" fill="#facc15"/><path d="M12 5v4M6 15.5l3.5-2M18 15.5l-3.5-2" stroke="#facc15" stroke-width="2.4" stroke-linecap="round"/></svg>' },
      fusion: { label: 'Blackmagic Fusion', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#1e1b4b"/><circle cx="9.5" cy="12" r="4" fill="#f97316" fill-opacity="0.9"/><circle cx="14.5" cy="12" r="4" fill="#38bdf8" fill-opacity="0.85"/></svg>' },

      // --- 3D & VFX (5) ---
      blender: { label: 'Blender 3D', group: '3D & VFX', svg: '<svg viewBox="0 0 24 24" fill="none"><circle cx="13" cy="14" r="5.5" stroke="#ea7600" stroke-width="2.5"/><circle cx="13" cy="14" r="2.2" fill="#265787"/><path d="M7 10.5l6-4m-8 8l6-1" stroke="#ea7600" stroke-width="2.2" stroke-linecap="round"/></svg>' },
      cinema4d: { label: 'Cinema 4D', group: '3D & VFX', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#2563eb"/><path d="M15.8 9.2a4.6 4.6 0 1 0 0 5.6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>' },
      unreal: { label: 'Unreal Engine', group: '3D & VFX', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#18181b" stroke="#fff" stroke-width="1.5"/><path d="M8.5 7.5v6.2a3.5 3.5 0 0 0 7 0V7.5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>' },
      maya: { label: 'Autodesk Maya', group: '3D & VFX', svg: '<svg viewBox="0 0 24 24"><path d="M4 18V6l8 6 8-6v12h-3.2V11.2L12 15l-4.8-3.8V18H4z" fill="#0696d7"/></svg>' },
      houdini: { label: 'Houdini 3D', group: '3D & VFX', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#ff4713"/><path d="M7.5 14c2-4.2 7-4.2 9 0" stroke="#fff" stroke-width="2.3" fill="none" stroke-linecap="round"/></svg>' },

      // --- Design & Thumbnails (5) ---
      photoshop: { label: 'Adobe Photoshop (Ps)', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#001e36" stroke="#31a8ff" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" fill="#31a8ff" font-size="10.5" font-weight="800" font-family="sans-serif">Ps</text></svg>' },
      illustrator: { label: 'Adobe Illustrator (Ai)', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#330000" stroke="#ff9a00" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" fill="#ff9a00" font-size="10.5" font-weight="800" font-family="sans-serif">Ai</text></svg>' },
      lightroom: { label: 'Adobe Lightroom (Lr)', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#001e36" stroke="#31a8ff" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" fill="#67e8f9" font-size="10.5" font-weight="800" font-family="sans-serif">Lr</text></svg>' },
      figma: { label: 'Figma', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><circle cx="14.5" cy="12" r="2.5" fill="#1abcfe"/><path d="M9.5 4.5h5v5h-5a2.5 2.5 0 0 1 0-5z" fill="#f24e1e"/><path d="M14.5 4.5h2.5a2.5 2.5 0 0 1 0 5h-2.5v-5z" fill="#ff7262"/><path d="M9.5 9.5h5v5h-5a2.5 2.5 0 0 1 0-5z" fill="#a259ff"/><path d="M9.5 14.5h2.5v2.5a2.5 2.5 0 1 1-2.5-2.5z" fill="#0acf83"/></svg>' },
      canva: { label: 'Canva', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#00c4cc"/><path d="M15.6 9.1a4.5 4.5 0 1 0 0 5.8" stroke="#fff" stroke-width="2.3" fill="none" stroke-linecap="round"/></svg>' },

      // --- Audio & Music Production (6) ---
      audition: { label: 'Adobe Audition (Au)', group: 'Audio & Music', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#00005b" stroke="#00e5bf" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" fill="#00e5bf" font-size="10.2" font-weight="800" font-family="sans-serif">Au</text></svg>' },
      flstudio: { label: 'FL Studio', group: 'Audio & Music', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#18181b"/><path d="M12 5c2.2 1.2 4 3.6 4 7.5 0 3.3-1.8 6.5-4 6.5s-4-3.2-4-6.5C8 8.6 9.8 6.2 12 5z" fill="#f97316"/><path d="M12 5c1-1.5 2.8-1.8 3.6-1" stroke="#22c55e" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>' },
      audacity: { label: 'Audacity', group: 'Audio & Music', svg: '<svg viewBox="0 0 24 24"><path d="M4.5 14a7.5 7.5 0 0 1 15 0" stroke="#3b82f6" stroke-width="2.2" fill="none"/><rect x="3.5" y="13" width="3" height="6" rx="1.5" fill="#2563eb"/><rect x="17.5" y="13" width="3" height="6" rx="1.5" fill="#2563eb"/><path d="M8 15l1.5-3 1.8 5 1.7-6 1.5 4.5 1.5-2" stroke="#f59e0b" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      ableton: { label: 'Ableton Live', group: 'Audio & Music', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#18181b"/><path d="M5.5 7v10M8.5 7v10M11.5 7v10M14 8.5h4.5M14 12h4.5M14 15.5h4.5" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></svg>' },
      logicpro: { label: 'Logic Pro', group: 'Audio & Music', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#27272a" stroke="#d4d4d8" stroke-width="1.4"/><circle cx="12" cy="12" r="5" fill="none" stroke="#a1a1aa" stroke-width="1.2"/><circle cx="12" cy="12" r="2.2" fill="#f97316"/></svg>' },
      reaper: { label: 'REAPER DAW', group: 'Audio & Music', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#14532d"/><path d="M5 13c2-6 4 6 6-4s4 8 6-2l2 4" stroke="#86efac" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },

      // --- AI Video, Voice & Image (9) ---
      elevenlabs: { label: 'ElevenLabs AI Voice', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#09090b" stroke="#fff" stroke-width="1.4"/><rect x="8" y="6.5" width="3" height="11" rx="0.8" fill="#fff"/><rect x="13" y="6.5" width="3" height="11" rx="0.8" fill="#fff"/></svg>' },
      veo: { label: 'Google Flow / Veo 3', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0f172a"/><path d="M12 4.5l1.9 5.6L19.5 12l-5.6 1.9L12 19.5l-1.9-5.6L4.5 12l5.6-1.9z" fill="#60a5fa"/></svg>' },
      midjourney: { label: 'Midjourney', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#111827" stroke="#c084fc" stroke-width="1.3"/><path d="M6 15.5c3-5 4-8 4.5-9.5 2.5 2.8 4.2 6.2 4.5 9.5M10.5 8.5c3 1.4 5.5 4.2 6.8 7M5 17.5h14" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>' },
      runway: { label: 'Runway AI', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#18181b" stroke="#22c55e" stroke-width="1.4"/><path d="M7.5 16.5l4.5-9 4.5 9" stroke="#22c55e" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      kling: { label: 'Kling AI', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#052e16" stroke="#4ade80" stroke-width="1.4"/><path d="M8.5 7v10M16 7l-6.5 5L16 17" stroke="#4ade80" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      sora: { label: 'OpenAI Sora', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#18181b" stroke="#38bdf8" stroke-width="1.3"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-dasharray="6 3"/><circle cx="12" cy="12" r="2.2" fill="#38bdf8"/></svg>' },
      heygen: { label: 'HeyGen AI', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#4c1d95"/><path d="M7.5 7v10M16.5 7v10M7.5 12h9" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/></svg>' },
      pika: { label: 'Pika Labs', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#18181b" stroke="#f472b6" stroke-width="1.4"/><path d="M8.5 17V7h4.2a3 3 0 0 1 0 6H8.5" stroke="#f9a8d4" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      suno: { label: 'Suno AI Music', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0f0f14" stroke="#f97316" stroke-width="1.4"/><path d="M10 15.5V8l6.5-1.5v7.5" stroke="#fb923c" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.3" cy="15.8" r="2" fill="#fff"/><circle cx="14.8" cy="14.3" r="2" fill="#fff"/></svg>' },

      // --- Mobile Editing Apps (10) ---
      capcut: { label: 'CapCut Mobile', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0f0f12" stroke="#fff" stroke-width="1.4"/><path d="M6 8.2l12 7.6M18 8.2l-12 7.6" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/><path d="M6 8.2h3.5M6 15.8h3.5M14.5 8.2H18M14.5 15.8H18" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>' },
      alightmotion: { label: 'Alight Motion', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#052e16"/><polygon points="12,5 18.5,16.5 5.5,16.5" fill="none" stroke="#10b981" stroke-width="2.1" stroke-linejoin="round"/><circle cx="12" cy="13" r="2.2" fill="#34d399"/></svg>' },
      vn: { label: 'VN Video Editor', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#111827" stroke="#f59e0b" stroke-width="1.4"/><text x="12" y="15.6" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="900" font-family="sans-serif">VN</text></svg>' },
      inshot: { label: 'InShot', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="#e11d48"/><rect x="6" y="6" width="12" height="12" rx="3" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.7" fill="none" stroke="#fff" stroke-width="1.8"/></svg>' },
      kinemaster: { label: 'KineMaster', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#dc2626"/><text x="12" y="16" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="900" font-family="sans-serif">K</text><circle cx="12" cy="5.2" r="1.1" fill="#fff"/></svg>' },
      nodevideo: { label: 'Node Video', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0c1222" stroke="#38bdf8" stroke-width="1.3"/><circle cx="7.5" cy="12" r="2" fill="#38bdf8"/><circle cx="16.5" cy="7.5" r="2" fill="#a855f7"/><circle cx="16.5" cy="16.5" r="2" fill="#22c55e"/><path d="M9.5 11.2l5-2.8M9.5 12.8l5 2.8" stroke="#94a3b8" stroke-width="1.6"/></svg>' },
      powerdirector: { label: 'CyberLink PowerDirector', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#1d4ed8"/><polygon points="9,7 17.5,12 9,17" fill="#fff"/><polygon points="9,7 13,9.4 9,12" fill="#93c5fd"/></svg>' },
      filmoramobile: { label: 'Filmora Mobile', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#083344"/><path d="M7.5 6.5l5.5 5.5-5.5 5.5" stroke="#22d3ee" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.5 11l4 4-4 2.5" stroke="#34d399" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      premiererush: { label: 'Premiere Rush (Ru)', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#00005b" stroke="#60a5fa" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" fill="#60a5fa" font-size="10.2" font-weight="800" font-family="sans-serif">Ru</text></svg>' },
      lumafusion: { label: 'LumaFusion', group: 'Mobile Editing Apps', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.3"/><rect x="5.5" y="7" width="8" height="3.2" rx="1.6" fill="#f97316"/><rect x="8.5" y="11" width="10" height="3.2" rx="1.6" fill="#38bdf8"/><rect x="5.5" y="15" width="7" height="2.6" rx="1.3" fill="#a855f7"/></svg>' },

      // --- Added Pro Video & VFX Software (5) ---
      flame: { label: 'Autodesk Flame', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#1c120e" stroke="#f97316" stroke-width="1.3"/><path d="M12.2 4.8c2.6 3 4.8 5.2 4.8 8.6a5 5 0 0 1-10 0c0-2.1 1.2-3.9 2.4-5.2.1 1.4.8 2.2 1.6 2.5-.2-2 .3-4.1 1.2-5.9z" fill="#f97316"/><path d="M12 11.4c1.3 1.4 2.2 2.4 2.2 4a2.2 2.2 0 0 1-4.4 0c0-1.1.9-2.5 2.2-4z" fill="#fde047"/></svg>' },
      mochapro: { label: 'Boris FX Mocha Pro', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.3"/><polygon points="12,5.5 18.5,12 12,18.5 5.5,12" fill="none" stroke="#38bdf8" stroke-width="1.8"/><circle cx="12" cy="5.5" r="1.4" fill="#f97316"/><circle cx="18.5" cy="12" r="1.4" fill="#f97316"/><circle cx="12" cy="18.5" r="1.4" fill="#f97316"/><circle cx="5.5" cy="12" r="1.4" fill="#f97316"/><circle cx="12" cy="12" r="1.8" fill="#fff"/></svg>' },
      kdenlive: { label: 'Kdenlive', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#18222f"/><path d="M4.5 9h5.5M3.5 12h6.5M5.5 15h4.5" stroke="#83b9f5" stroke-width="2" stroke-linecap="round"/><path d="M12.5 5.5v13" stroke="#f38577" stroke-width="1.8"/><polygon points="10.8,5.5 14.2,5.5 12.5,8" fill="#f38577"/><polygon points="14.5,8.5 20,12 14.5,15.5" fill="#527eb2"/></svg>' },
      shotcut: { label: 'Shotcut', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#115c77"/><rect x="5" y="5.5" width="4.5" height="13" rx="1.5" fill="#0d3f52" stroke="#e24a51" stroke-width="1.2"/><rect x="11.5" y="5.5" width="7.5" height="13" rx="1.5" fill="#17789a" stroke="#fff" stroke-width="1.2"/></svg>' },
      clipchamp: { label: 'Microsoft Clipchamp', group: 'PC Video & Motion', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="#665dc3"/><path d="M6.5 9.2l11-2.5v10.6l-11-2.5z" fill="#cf8bf8" fill-opacity="0.9"/><polygon points="10.2,9.2 15.2,12 10.2,14.8" fill="#fff"/></svg>' },

      // --- Added Pro 3D & Sculpting Software (4) ---
      max3ds: { label: 'Autodesk 3ds Max', group: '3D & VFX', svg: '<svg viewBox="0 0 24 24"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="#0d9488"/><polygon points="12,3 20,7.5 12,12 4,7.5" fill="#2dd4bf"/><polygon points="12,12 20,7.5 20,16.5 12,21" fill="#115e59"/><text x="12" y="15.2" text-anchor="middle" fill="#fff" font-size="8.2" font-weight="900" font-family="sans-serif">3D</text></svg>' },
      zbrush: { label: 'Maxon ZBrush', group: '3D & VFX', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#f8fafc"/><circle cx="12" cy="6.2" r="1.8" fill="#0f172a"/><path d="M6.5 9.5h11c-2.5 3.6-6.2 6.2-10.2 8.2h10.7" stroke="#0f172a" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      substance3d: { label: 'Adobe Substance 3D Painter', group: '3D & VFX', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#1c1917" stroke="#f97316" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" fill="#fb923c" font-size="10.2" font-weight="800" font-family="sans-serif">SP</text></svg>' },
      marvelous: { label: 'Marvelous Designer', group: '3D & VFX', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#121214" stroke="#94a3b8" stroke-width="1.2"/><path d="M5.5 15c2-6 5-6 6.5 0s4.5 6 6.5 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M5.5 9c2 6 5 6 6.5 0s4.5-6 6.5 0" stroke="#64748b" stroke-width="2.1" fill="none" stroke-linecap="round"/></svg>' },

      // --- Added Pro Photo Editing Software (5) ---
      captureone: { label: 'Capture One', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#111111" stroke="#86341b" stroke-width="1.5"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff" stroke-width="2"/><text x="12" y="14.7" text-anchor="middle" fill="#fff" font-size="7.2" font-weight="800" font-family="sans-serif">C1</text></svg>' },
      affinityphoto: { label: 'Affinity Photo', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#6d28d9"/><polygon points="12,5 18.5,17 5.5,17" fill="#d946ef" fill-opacity="0.88"/><polygon points="12,9.5 16,17 8,17" fill="#2e1065"/></svg>' },
      dxophotolab: { label: 'DxO PhotoLab', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0f172a" stroke="#fff" stroke-width="1.3"/><text x="12" y="15.3" text-anchor="middle" fill="#fff" font-size="8.4" font-weight="900" font-family="sans-serif">DxO</text></svg>' },
      topazphotoai: { label: 'Topaz Photo AI', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#082f49" stroke="#38bdf8" stroke-width="1.4"/><polygon points="12,5 18.5,12 12,19 5.5,12" fill="#38bdf8" fill-opacity="0.25" stroke="#38bdf8" stroke-width="1.7"/><circle cx="12" cy="12" r="2.2" fill="#fff"/></svg>' },
      gimp: { label: 'GIMP', group: 'Design & Thumbnails', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#3b3228" stroke="#f9cd9d" stroke-width="1.3"/><ellipse cx="11.5" cy="13" rx="6.5" ry="4.5" fill="#9a8b78"/><circle cx="9.2" cy="12" r="1.4" fill="#fff"/><circle cx="12.6" cy="11.8" r="1.6" fill="#fff"/><circle cx="9.5" cy="12" r="0.7" fill="#0e2426"/><circle cx="12.9" cy="11.8" r="0.8" fill="#0e2426"/><path d="M15 15l4 3" stroke="#f9cd9d" stroke-width="2" stroke-linecap="round"/></svg>' },

      // --- Added Pro Audio Software (2) ---
      protools: { label: 'Avid Pro Tools', group: 'Audio & Music', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#18181b" stroke="#a78bfa" stroke-width="1.4"/><path d="M6.5 14v-4M9.5 16.5v-9M12.5 15v-6M15.5 17v-10M18 13.5v-3" stroke="#c4b5fd" stroke-width="1.9" stroke-linecap="round"/></svg>' },
      izotoperx: { label: 'iZotope RX', group: 'Audio & Music', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0c1524" stroke="#38bdf8" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" fill="#38bdf8" font-size="10.2" font-weight="900" font-family="sans-serif">RX</text></svg>' },

      // --- Added Top AI Platforms (6) ---
      chatgpt: { label: 'ChatGPT', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#10a37f"/><circle cx="12" cy="12" r="5.2" fill="none" stroke="#fff" stroke-width="1.8" stroke-dasharray="5 3"/><path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg>' },
      gemini: { label: 'Google Gemini', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0f172a"/><path d="M12 4c0 5.2 2.8 8 8 8-5.2 0-8 2.8-8 8 0-5.2-2.8-8-8-8 5.2 0 8-2.8 8-8z" fill="#60a5fa"/></svg>' },
      claude: { label: 'Claude', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#faf9f5"/><g stroke="#d97757" stroke-width="2.1" stroke-linecap="round"><path d="M12 5v14M5.8 8.5l12.4 7M18.2 8.5l-12.4 7"/></g><circle cx="12" cy="12" r="2" fill="#d97757"/></svg>' },
      perplexity: { label: 'Perplexity AI', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#0f1b1d"/><g fill="none" stroke="#21808d" stroke-width="1.7" stroke-linejoin="round"><path d="M12 4.8v14.4"/><rect x="7.2" y="7.5" width="9.6" height="9"/><path d="M7.2 4.8L12 9.2l4.8-4.4M7.2 19.2L12 14.8l4.8 4.4"/></g></svg>' },
      topazvideoai: { label: 'Topaz Video AI', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#052e16" stroke="#22d3ee" stroke-width="1.4"/><polygon points="9.5,7.2 17,12 9.5,16.8" fill="#22d3ee"/><circle cx="16.5" cy="7.5" r="1.8" fill="#fde047"/></svg>' },
      magnific: { label: 'Magnific AI', group: 'AI Video, Voice & Image', svg: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#1e1b4b" stroke="#f472b6" stroke-width="1.4"/><circle cx="10.8" cy="10.8" r="4.4" fill="none" stroke="#fbbf24" stroke-width="2"/><path d="M14.2 14.2L18 18" stroke="#f472b6" stroke-width="2.3" stroke-linecap="round"/><path d="M10.8 8.2v5.2M8.2 10.8h5.2" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg>' }
    };

    const CHAR_LIMITS = {
      brand_first: 16,
      brand_last: 16,
      hero_first_name: 20,
      hero_last_name: 20,
      about_name_val: 40,
      copyright_text: 80,
      tool_badge: 6,
      experience_years: 10,
      time_year: 14,
      stat_val: 14,
      exp_badge_line1: 18,
      exp_badge_line2: 18,
      experience_years_label: 20,
      hero_watch_btn: 24,
      social_bar_label: 24,
      footer_follow_heading: 24,
      contact_email_lbl: 24,
      contact_phone_lbl: 24,
      contact_loc_lbl: 24,
      contact_name_lbl: 30,
      contact_service_lbl: 36,
      contact_msg_lbl: 36,
      contact_send_btn: 30,
      contact_svc: 45,
      contact_phone_val: 24,
      pkg_row_price: 22,
      category: 26,
      tool_name: 28,
      stat_lbl: 28,
      availability: 28,
      subscribers_label: 30,
      hero_gig_tag: 30,
      location: 35,
      pkg_title: 36,
      pkg_row_lbl: 36,
      svc_title: 40,
      time_title: 50,
      experience_modal_title: 55,
      location_worldwide: 55,
      contact_email_val: 60,
      hero_badge: 70,
      pkg_row_sub: 70,
      hero_role: 75,
      hero_agency_line: 100,
      hero_gig_title: 100,
      about_heading: 100,
      faq_q: 100,
      pricing_subtitle: 110,
      hero_tagline: 140,
      footer_tagline: 140,
      svc_desc: 180,
      pkg_desc: 180,
      contact_lead: 200,
      hero_subtext: 220,
      time_desc: 220,
      faq_a: 320,
      about_bio: 420
    };

    function getMaxCharsForElement(el) {
      if (!el) return 120;
      const dyn = el.getAttribute('data-dyn-type');
      if (dyn && CHAR_LIMITS[dyn]) return CHAR_LIMITS[dyn];
      const key = el.getAttribute('data-setting') || '';
      if (CHAR_LIMITS[key]) return CHAR_LIMITS[key];
      if (/_tag$/.test(key) || el.classList.contains('section-tag')) return 36;
      if (/_(heading|title|btn)$/.test(key)) return 65;
      if (/_lbl$/.test(key)) return 26;
      return 120;
    }

    function placeCaretAtEnd(el) {
      try {
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (_) { }
    }

    const CURATED_ICONS = [
      '🎬', '🎥', '🎞️', '📽️', '✂️', '🎨',
      '✨', '🤖', '⚡', '🔥', '🚀', '💎',
      '💡', '🎯', '✍️', '📝', '🖥️', '💻',
      '📱', '⚙️', '🧠', '🛠️', '📦', '🎭',
      '📐', '📊', '🔴', '👁️', '⭐', '🏆',
      '👤', '⏳', '⌛', '📍', '✉️', '📞',
      '💬', '🌐', '🔗', '✅', '💼', '💰'
    ];

    let sessionPassword = '';
    let draftProjects = [];
    let editingVideoIdx = null;
    let activeIconKey = null;
    let toastTimer = null;
    let lastSavedSnapshot = null;

    function deepClone(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    function showVisualToast(msg, isWarning) {
      if (!limitToastEl) return;
      limitToastEl.textContent = msg;
      limitToastEl.classList.toggle('is-warning', Boolean(isWarning));
      limitToastEl.classList.add('active');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        limitToastEl.classList.remove('active');
      }, 3200);
    }

    function setVisualStatus(msg, isError) {
      if (!visualStatusPill) return;
      visualStatusPill.textContent = msg;
      visualStatusPill.style.color = isError ? '#fecaca' : '#fed7aa';
      visualStatusPill.style.borderColor = isError ? 'rgba(239, 68, 68, 0.5)' : 'rgba(255, 69, 0, 0.35)';
    }

    // ---------------------------------------------------------------------
    // DYNAMIC DATA MODELS SEEDED FROM DOM (Categories, Tools, FAQs, Timeline, Pricing)
    // ---------------------------------------------------------------------
    function seedDefaultsFromDom() {
      if (!window.portfolioCategories) {
        const filterEls = document.querySelectorAll('#all-projects-modal .filter-tab');
        window.portfolioCategories = Array.from(filterEls).map((btn, i) => ({
          slug: btn.getAttribute('data-filter') || `cat-${i}`,
          label: btn.textContent.trim(),
          key: btn.getAttribute('data-setting') || `filter_cat_${i}`
        }));
      }

      if (!window.portfolioServices) {
        const svcEls = document.querySelectorAll('#services .service-card');
        window.portfolioServices = Array.from(svcEls).map((card, i) => {
          const ic = card.querySelector('.service-icon-box');
          const imgEl = ic ? ic.querySelector('img') : null;
          const nm = card.querySelector('.service-name');
          const ds = card.querySelector('.service-desc');
          return {
            icon: imgEl ? '✨' : (ic ? ic.textContent.trim() : '🎬'),
            logoUrl: imgEl ? imgEl.getAttribute('src') : '',
            title: nm ? nm.textContent.trim() : `Service ${i + 1}`,
            desc: ds ? ds.textContent.trim() : 'Service description...'
          };
        });
      }

      if (!window.portfolioStats) {
        const statEls = document.querySelectorAll('#stats .stat-item');
        window.portfolioStats = Array.from(statEls).map((card, i) => {
          const ic = card.querySelector('.stat-icon');
          const imgEl = ic ? ic.querySelector('img') : null;
          const val = card.querySelector('.stat-val');
          const lbl = card.querySelector('.stat-lbl');
          return {
            icon: imgEl ? '⭐' : (ic ? ic.textContent.trim() : '🏆'),
            logoUrl: imgEl ? imgEl.getAttribute('src') : '',
            value: val ? val.textContent.trim() : '100+',
            label: lbl ? lbl.textContent.trim() : `Milestone ${i + 1}`
          };
        });
      }

      if (!window.portfolioSocialLinks) {
        const heroAnchors = document.querySelectorAll('.social-bar .social-icons a.social-link');
        window.portfolioSocialLinks = Array.from(heroAnchors).map(a => {
          const linkKey = (a.getAttribute('data-edit-link') || '').replace(/^link_/, '');
          const platform = SOCIAL_PLATFORM_PRESETS[linkKey] ? linkKey : 'custom';
          const imgEl = a.querySelector('img');
          const srcAttr = imgEl ? (imgEl.getAttribute('src') || '') : '';
          const isDefaultFiverr = platform === 'fiverr' && srcAttr === 'images/fiverr-logo.png';
          return {
            platform,
            url: a.getAttribute('href') || '',
            customLogoUrl: isDefaultFiverr ? '' : srcAttr
          };
        });
      }

      if (!window.portfolioContactServices) {
        const opts = document.querySelectorAll('#contact-service option:not([disabled])');
        window.portfolioContactServices = Array.from(opts)
          .map(o => o.textContent.trim())
          .filter(Boolean);
        if (window.portfolioContactServices.length === 0) {
          window.portfolioContactServices = ['AI Video Production', 'Video Editing', 'Script Writing', 'Others'];
        }
      }

      if (!window.portfolioTools) {
        const toolEls = document.querySelectorAll('#skills .tech-card');
        window.portfolioTools = Array.from(toolEls).map((card, i) => {
          const badgeEl = card.querySelector('.tech-badge');
          const titleEl = card.querySelector('.tech-title');
          const imgEl = badgeEl ? badgeEl.querySelector('img') : null;
          const cls = badgeEl ? badgeEl.className.replace('has-logo', '').trim() : 'tech-badge badge-custom';
          return {
            badge: imgEl ? '' : (badgeEl ? badgeEl.textContent.trim() : 'Tool'),
            name: titleEl ? titleEl.textContent.trim() : `Software ${i + 1}`,
            badgeClass: cls,
            presetLogo: 'none',
            logoUrl: imgEl ? imgEl.getAttribute('src') : ''
          };
        });
      }

      if (!window.portfolioFaqs) {
        const faqEls = document.querySelectorAll('#faq-modal .faq-item');
        window.portfolioFaqs = Array.from(faqEls).map(item => {
          const q = item.querySelector('.faq-question span[data-setting]') || item.querySelector('.faq-question span');
          const a = item.querySelector('.faq-answer p');
          return {
            q: q ? q.textContent.trim() : 'Question?',
            a: a ? a.textContent.trim() : 'Answer details...'
          };
        });
      }

      if (!window.portfolioTimeline) {
        const timeEls = document.querySelectorAll('#experience-modal .timeline-item');
        window.portfolioTimeline = Array.from(timeEls).map(item => {
          const y = item.querySelector('.timeline-year-tag');
          const t = item.querySelector('.timeline-title');
          const d = item.querySelector('p');
          return {
            year: y ? y.textContent.trim() : '2026',
            title: t ? t.textContent.trim() : 'Milestone',
            desc: d ? d.textContent.trim() : 'Milestone description...'
          };
        });
      }

      if (!window.portfolioPricingPackages) {
        window.portfolioPricingPackages = [
          {
            icon: '🤖',
            title: 'AI Video Ads',
            desc: 'Sample starter package — replace with your script, AI visuals & voiceover workflow',
            service: 'AI Video Production',
            rows: [
              { label: 'Standard (With End Tag)', price: '₹999', sub: 'Up to 30s • 2 revisions • 3-day delivery' },
              { label: 'Commercial (Clean Export)', price: '₹1,999', sub: 'Up to 60s • Full rights • 5-day delivery' }
            ]
          },
          {
            icon: '🎨',
            title: 'Motion Graphics',
            desc: 'Custom titles, kinetic typography, VFX & sound design for brands',
            service: 'Video Editing',
            rows: [
              { label: 'Up to 30s:', price: '₹1,499', sub: '' },
              { label: 'Up to 60s:', price: '₹2,999', sub: '' },
              { label: 'Up to 90s:', price: '₹4,499', sub: '' }
            ]
          },
          {
            icon: '✂️',
            title: 'Footage Editing',
            desc: 'YouTube videos, podcasts & short-form reels from your raw clips',
            service: 'Video Editing',
            rows: [
              { label: 'Standard Rate', price: '₹999 / video', sub: 'Sample rate • Update currency & terms anytime' }
            ]
          }
        ];
      }
    }

    function syncEditableDomFlags() {
      const active = document.body.classList.contains('is-visual-edit-mode');
      document.querySelectorAll('[data-setting]').forEach(el => {
        if (el.closest('#admin-dev-modal') || el.closest('#visual-media-modal')) return;
        const k = el.getAttribute('data-setting');
        if (!k || LOCKED_KEYS.has(k)) return;
        if (active) {
          el.setAttribute('contenteditable', 'true');
          el.setAttribute('spellcheck', 'false');
        } else {
          el.removeAttribute('contenteditable');
          el.removeAttribute('spellcheck');
        }
      });
    }

    function syncDynamicJsonIntoSettings() {
      window.portfolioSettings.custom_categories_json = JSON.stringify(window.portfolioCategories || []);
      window.portfolioSettings.custom_services_json = JSON.stringify(window.portfolioServices || []);
      window.portfolioSettings.custom_tools_json = JSON.stringify(window.portfolioTools || []);
      window.portfolioSettings.custom_stats_json = JSON.stringify(window.portfolioStats || []);
      window.portfolioSettings.custom_socials_json = JSON.stringify(window.portfolioSocialLinks || []);
      window.portfolioSettings.custom_contact_services_json = JSON.stringify(window.portfolioContactServices || []);
      window.portfolioSettings.custom_faq_json = JSON.stringify(window.portfolioFaqs || []);
      window.portfolioSettings.custom_timeline_json = JSON.stringify(window.portfolioTimeline || []);
      window.portfolioSettings.custom_pricing_json = JSON.stringify(window.portfolioPricingPackages || []);
    }

    function renderContactServicesSelectAndEditor() {
      const sel = document.getElementById('contact-service');
      const listEl = document.getElementById('ve-cs-list');
      const items = window.portfolioContactServices || [];

      if (sel) {
        const prevVal = sel.value;
        sel.innerHTML = `<option value="" disabled ${prevVal ? '' : 'selected'}>Select a service</option>` +
          items.map(lbl => `<option value="${escapeHtml(lbl)}">${escapeHtml(lbl)}</option>`).join('');
        if (prevVal && items.includes(prevVal)) sel.value = prevVal;
      }

      if (listEl) {
        listEl.innerHTML = items.map((lbl, idx) => `
          <div class="ve-cs-row">
            <span data-setting="dyn_cs_${idx}" data-dyn-type="contact_svc" data-dyn-idx="${idx}">${escapeHtml(lbl)}</span>
            <button type="button" class="ve-row-del-btn ve-edit-only" data-del-cs-idx="${idx}" title="Remove option">×</button>
          </div>
        `).join('');
      }

      syncEditableDomFlags();
      syncDynamicJsonIntoSettings();
    }

    function renderServicesGrid() {
      const grid = document.querySelector('#services .services-grid-4');
      if (!grid || !Array.isArray(window.portfolioServices)) return;

      const sig = JSON.stringify(window.portfolioServices);
      if (grid.dataset.renderSig === sig && grid.children.length > 0) return;
      grid.dataset.renderSig = sig;

      grid.innerHTML = window.portfolioServices.map((svc, idx) => {
        const hasLogo = Boolean(svc.logoUrl && svc.logoUrl.trim());
        const iconEl = hasLogo
          ? `<div class="service-icon-box"><img src="${escapeHtml(svc.logoUrl)}" alt="${escapeHtml(svc.title)}" class="service-icon-img"></div>`
          : `<div class="service-icon-box" data-edit-icon="dyn_svc_icon_${idx}" data-svc-icon-idx="${idx}">${escapeHtml(svc.icon || '🎬')}</div>`;
        return `
          <div class="service-card" data-svc-idx="${idx}">
            <button type="button" class="ve-item-del-btn ve-edit-only" data-del-svc-idx="${idx}" title="Remove service">×</button>
            ${iconEl}
            <h3 class="service-name" data-setting="dyn_svc_title_${idx}" data-dyn-type="svc_title" data-dyn-idx="${idx}">${escapeHtml(svc.title)}</h3>
            <p class="service-desc" data-setting="dyn_svc_desc_${idx}" data-dyn-type="svc_desc" data-dyn-idx="${idx}">${escapeHtml(svc.desc)}</p>
          </div>
        `;
      }).join('') + `
        <button type="button" id="ve-add-svc-btn" class="service-card ve-add-item-btn ve-edit-only" style="min-height: 180px; flex-direction: column;">
          <span style="font-size: 26px;">+</span>
          <span>Add Service</span>
        </button>
      `;

      syncEditableDomFlags();
      syncDynamicJsonIntoSettings();
    }

    function renderStatsBar() {
      const bar = document.querySelector('#stats .stats-bar');
      if (!bar || !Array.isArray(window.portfolioStats)) return;

      const sig = JSON.stringify(window.portfolioStats);
      if (bar.dataset.renderSig === sig && bar.children.length > 0) return;
      bar.dataset.renderSig = sig;

      bar.innerHTML = window.portfolioStats.map((st, idx) => {
        const hasLogo = Boolean(st.logoUrl && st.logoUrl.trim());
        const iconEl = hasLogo
          ? `<div class="stat-icon"><img src="${escapeHtml(st.logoUrl)}" alt="${escapeHtml(st.label)}" class="stat-icon-img"></div>`
          : `<div class="stat-icon" data-edit-icon="dyn_stat_icon_${idx}" data-stat-icon-idx="${idx}">${escapeHtml(st.icon || '🏆')}</div>`;
        return `
          <div class="stat-item" data-stat-idx="${idx}">
            <button type="button" class="ve-item-del-btn ve-edit-only" data-del-stat-idx="${idx}" title="Remove achievement">×</button>
            ${iconEl}
            <div class="stat-val" data-setting="dyn_stat_val_${idx}" data-dyn-type="stat_val" data-dyn-idx="${idx}">${escapeHtml(st.value)}</div>
            <div class="stat-lbl" data-setting="dyn_stat_lbl_${idx}" data-dyn-type="stat_lbl" data-dyn-idx="${idx}">${escapeHtml(st.label)}</div>
          </div>
        `;
      }).join('') + `
        <button type="button" id="ve-add-stat-btn" class="stat-item ve-add-item-btn ve-edit-only" style="min-height: 140px; flex-direction: column;">
          <span style="font-size: 24px;">+</span>
          <span>Add Achievement</span>
        </button>
      `;

      syncEditableDomFlags();
      syncDynamicJsonIntoSettings();
    }

    function renderSocialBars() {
      if (!Array.isArray(window.portfolioSocialLinks)) return;
      const heroIcons = document.querySelector('.social-bar .social-icons');
      const footerIcons = document.querySelector('.footer-col .social-icons');

      const visibleLinks = window.portfolioSocialLinks.filter(s => s && (s.url || '').trim() && !/^(none|hide|off)$/i.test(s.url.trim()));

      const buildAnchor = (item, isFooter) => {
        const preset = SOCIAL_PLATFORM_PRESETS[item.platform] || SOCIAL_PLATFORM_PRESETS.custom;
        const customUrl = (item.customLogoUrl || '').trim();
        let inner = '';
        if (customUrl) {
          inner = `<img src="${escapeHtml(customUrl)}" alt="${escapeHtml(preset.label)}" class="social-custom-img" decoding="sync">`;
        } else if (preset.defaultImg) {
          inner = `<img src="${escapeHtml(preset.defaultImg)}" alt="${escapeHtml(preset.label)}" class="${isFooter ? 'footer-fiverr-img' : 'fiverr-icon-img'}" decoding="sync">`;
        } else {
          inner = preset.svg || escapeHtml(preset.short || 'WEB');
        }
        return `<a href="${escapeHtml(item.url.trim())}" data-edit-link="link_${escapeHtml(item.platform)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(preset.label)}" class="social-link">${inner}</a>`;
      };

      const getDomSocialSig = (container) => {
        if (!container) return '';
        const cached = container.getAttribute('data-social-sig');
        if (cached !== null) return cached;
        return Array.from(container.querySelectorAll('a.social-link')).map(a => {
          const plat = (a.getAttribute('data-edit-link') || '').replace(/^link_/, '');
          const href = (a.getAttribute('href') || '').trim();
          const img = a.querySelector('img');
          const imgSrc = img ? (img.getAttribute('src') || '').trim() : '';
          const preset = SOCIAL_PLATFORM_PRESETS[plat] || {};
          const customLogoUrl = (preset.defaultImg && imgSrc === preset.defaultImg) ? '' : imgSrc;
          return `${plat}|${href}|${customLogoUrl}`;
        }).join(';;');
      };

      const socialSig = visibleLinks.map(item => `${item.platform}|${(item.url || '').trim()}|${(item.customLogoUrl || '').trim()}`).join(';;');
      if (heroIcons) {
        if (getDomSocialSig(heroIcons) !== socialSig) {
          heroIcons.innerHTML = visibleLinks.map(item => buildAnchor(item, false)).join('');
        }
        heroIcons.setAttribute('data-social-sig', socialSig);
      }
      if (footerIcons) {
        if (getDomSocialSig(footerIcons) !== socialSig) {
          footerIcons.innerHTML = visibleLinks.map(item => buildAnchor(item, true)).join('');
        }
        footerIcons.setAttribute('data-social-sig', socialSig);
      }
      syncDynamicJsonIntoSettings();
    }

    function renderFilterTabsAndVideoCheckboxes() {
      const filtersEl = document.querySelector('#all-projects-modal .modal-filters');
      const activeFilterBtn = filtersEl ? filtersEl.querySelector('.filter-tab.active') : null;
      const activeSlug = activeFilterBtn ? activeFilterBtn.getAttribute('data-filter') : 'all';

      if (filtersEl && Array.isArray(window.portfolioCategories)) {
        const tabsHtml = window.portfolioCategories.map((cat, idx) => {
          const isActive = cat.slug === activeSlug || (!activeSlug && idx === 0);
          const delBtn = cat.slug === 'all'
            ? ''
            : `<button type="button" class="ve-chip-del-btn ve-edit-only" data-del-cat-idx="${idx}" title="Remove category">×</button>`;
          return `<button type="button" class="filter-tab${isActive ? ' active' : ''}" data-filter="${escapeHtml(cat.slug)}"><span data-setting="dyn_cat_${idx}" data-dyn-type="category" data-dyn-idx="${idx}">${escapeHtml(cat.label)}</span>${delBtn}</button>`;
        }).join('');
        filtersEl.innerHTML = tabsHtml + `<button type="button" id="ve-add-category-btn" class="ve-add-item-btn ve-edit-only">+ Add Category</button>`;
      }

      renderVideoCategoryCheckboxes();
      syncEditableDomFlags();
      syncDynamicJsonIntoSettings();
    }

    function renderVideoCategoryCheckboxes(selectedSlugsStr) {
      const group = document.getElementById('admin-new-categories');
      if (!group) return;
      const slugSet = new Set(String(selectedSlugsStr || '').toLowerCase().split(/\s+/).filter(Boolean));
      const cats = (window.portfolioCategories || []).filter(c => c.slug !== 'all');
      const defaultSelected = selectedSlugsStr === undefined;

      const catCheckboxes = cats.map(c => {
        const checked = defaultSelected
          ? (c.slug === 'ai-video' || c.slug === 'editing')
          : slugSet.has(c.slug);
        return `<label><input type="checkbox" value="${escapeHtml(c.label)}" ${checked ? 'checked' : ''}> ${escapeHtml(c.label)}</label>`;
      }).join('');

      group.innerHTML = catCheckboxes + `<label><input type="checkbox" value="All"> All</label>`;
    }

    function renderTechGrid() {
      const grid = document.querySelector('#skills .tech-grid');
      if (!grid || !Array.isArray(window.portfolioTools)) return;

      const sig = JSON.stringify(window.portfolioTools);
      if (grid.dataset.renderSig === sig && grid.children.length > 0) return;
      grid.dataset.renderSig = sig;

      grid.innerHTML = window.portfolioTools.map((tool, idx) => {
        const customUrl = (tool.logoUrl || '').trim();
        const presetKey = tool.presetLogo || 'none';
        const presetObj = SOFTWARE_LOGO_PRESETS[presetKey];
        const hasLogo = Boolean(customUrl || (presetObj && presetObj.svg));
        const badgeCls = `${tool.badgeClass || 'tech-badge badge-custom'}${hasLogo ? ' has-logo' : ''}`;
        let badgeInner = '';
        if (customUrl) {
          badgeInner = `<img src="${escapeHtml(customUrl)}" alt="${escapeHtml(tool.name)}" class="tech-badge-img">`;
        } else if (presetObj && presetObj.svg) {
          badgeInner = presetObj.svg;
        } else {
          badgeInner = `<span data-setting="dyn_tool_badge_${idx}" data-dyn-type="tool_badge" data-dyn-idx="${idx}">${escapeHtml(tool.badge || 'Tool')}</span>`;
        }
        return `
          <div class="tech-card" data-tool-idx="${idx}">
            <button type="button" class="ve-item-del-btn ve-edit-only" data-del-tool-idx="${idx}" title="Remove software">×</button>
            <div class="${escapeHtml(badgeCls)}" title="Click in Edit Mode to set logo in Logos & Links">${badgeInner}</div>
            <span class="tech-title" data-setting="dyn_tool_name_${idx}" data-dyn-type="tool_name" data-dyn-idx="${idx}">${escapeHtml(tool.name)}</span>
          </div>
        `;
      }).join('') + `
        <button type="button" id="ve-add-tool-btn" class="tech-card ve-add-item-btn ve-edit-only" style="min-height: 112px; flex-direction: column;">
          <span style="font-size: 20px;">+</span>
          <span>Add Software</span>
        </button>
      `;

      syncEditableDomFlags();
      syncDynamicJsonIntoSettings();
    }

    function renderFaqAccordion() {
      const acc = document.querySelector('#faq-modal .faq-accordion');
      if (!acc || !Array.isArray(window.portfolioFaqs)) return;

      const openIndexes = new Set();
      acc.querySelectorAll('.faq-item').forEach((el, i) => {
        if (el.classList.contains('open')) openIndexes.add(i);
      });

      acc.innerHTML = window.portfolioFaqs.map((item, idx) => `
        <div class="faq-item${openIndexes.has(idx) ? ' open' : ''}">
          <button type="button" class="ve-item-del-btn ve-edit-only" data-del-faq-idx="${idx}" title="Remove FAQ" style="top: 14px; right: 44px;">×</button>
          <button type="button" class="faq-question">
            <span data-setting="dyn_faq_q_${idx}" data-dyn-type="faq_q" data-dyn-idx="${idx}">${escapeHtml(item.q)}</span>
            <span class="faq-icon">+</span>
          </button>
          <div class="faq-answer">
            <p data-setting="dyn_faq_a_${idx}" data-dyn-type="faq_a" data-dyn-idx="${idx}">${escapeHtml(item.a)}</p>
          </div>
        </div>
      `).join('') + `
        <button type="button" id="ve-add-faq-btn" class="ve-add-item-btn ve-edit-only" style="width: 100%; margin-top: 12px; padding: 12px;">+ Add FAQ Question</button>
      `;

      syncEditableDomFlags();
      syncDynamicJsonIntoSettings();
    }

    function renderTimelineItems() {
      const list = document.querySelector('#experience-modal .timeline-items');
      if (!list || !Array.isArray(window.portfolioTimeline)) return;

      list.innerHTML = window.portfolioTimeline.map((item, idx) => `
        <div class="timeline-item" data-year="${escapeHtml(item.year)}">
          <div class="timeline-node">
            <span class="node-dot"></span>
          </div>
          <div class="timeline-content glass-panel">
            <button type="button" class="ve-item-del-btn ve-edit-only" data-del-time-idx="${idx}" title="Remove milestone">×</button>
            <span class="timeline-year-tag" data-setting="dyn_time_y_${idx}" data-dyn-type="time_year" data-dyn-idx="${idx}">${escapeHtml(item.year)}</span>
            <h4 class="timeline-title" data-setting="dyn_time_t_${idx}" data-dyn-type="time_title" data-dyn-idx="${idx}">${escapeHtml(item.title)}</h4>
            <p data-setting="dyn_time_d_${idx}" data-dyn-type="time_desc" data-dyn-idx="${idx}">${escapeHtml(item.desc)}</p>
          </div>
        </div>
      `).join('') + `
        <div style="padding-left: 56px; margin-top: 14px;">
          <button type="button" id="ve-add-time-btn" class="ve-add-item-btn ve-edit-only" style="width: 100%; padding: 12px;">+ Add Career Milestone</button>
        </div>
      `;

      syncEditableDomFlags();
      syncDynamicJsonIntoSettings();
      if (typeof window.updateTimelineProgress === 'function') {
        setTimeout(window.updateTimelineProgress, 60);
      }
    }

    function renderPricingGrid() {
      const grid = document.querySelector('#pricing-modal .pricing-cards-grid');
      if (!grid || !Array.isArray(window.portfolioPricingPackages)) return;

      grid.innerHTML = window.portfolioPricingPackages.map((pkg, pIdx) => {
        const rowsHtml = (pkg.rows || []).map((row, rIdx) => `
          <div style="display: flex; flex-direction: column; gap: 3px;${rIdx > 0 ? ' border-top: 1px dashed rgba(255, 255, 255, 0.08); padding-top: 10px;' : ''}">
            <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">
              <span data-setting="dyn_pkg_${pIdx}_r_${rIdx}_lbl" data-dyn-type="pkg_row_lbl" data-pkg-idx="${pIdx}" data-row-idx="${rIdx}" style="font-weight: 600; color: #fff;">${escapeHtml(row.label)}</span>
              <span style="display: inline-flex; align-items: center;">
                <span data-setting="dyn_pkg_${pIdx}_r_${rIdx}_price" data-dyn-type="pkg_row_price" data-pkg-idx="${pIdx}" data-row-idx="${rIdx}" style="font-weight: 800; font-size: 16px; color: var(--orange-primary);">${escapeHtml(row.price)}</span>
                <button type="button" class="ve-row-del-btn ve-edit-only" data-del-pkg-row="${pIdx}:${rIdx}" title="Remove rate row">×</button>
              </span>
            </div>
            <span data-setting="dyn_pkg_${pIdx}_r_${rIdx}_sub" data-dyn-type="pkg_row_sub" data-pkg-idx="${pIdx}" data-row-idx="${rIdx}" style="font-size: 12px; color: var(--text-muted);">${escapeHtml(row.sub || 'Details...')}</span>
          </div>
        `).join('');

        return `
          <div class="pricing-card" style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 20px; padding: 24px; display: flex; flex-direction: column; justify-content: space-between;">
            <button type="button" class="ve-item-del-btn ve-edit-only" data-del-pkg-idx="${pIdx}" title="Remove package">×</button>
            <div>
              <div data-edit-icon="dyn_pkg_icon_${pIdx}" data-pkg-icon-idx="${pIdx}" style="font-size: 32px; margin-bottom: 8px; display: inline-block;">${escapeHtml(pkg.icon || '✨')}</div>
              <h3 data-setting="dyn_pkg_${pIdx}_title" data-dyn-type="pkg_title" data-pkg-idx="${pIdx}" style="font-size: 20px; font-weight: 800; color: #fff; margin-bottom: 6px;">${escapeHtml(pkg.title)}</h3>
              <p data-setting="dyn_pkg_${pIdx}_desc" data-dyn-type="pkg_desc" data-pkg-idx="${pIdx}" style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px; line-height: 1.5;">${escapeHtml(pkg.desc)}</p>
              <div style="border-top: 1px solid rgba(255, 255, 255, 0.1); padding-top: 14px; display: flex; flex-direction: column; gap: 12px; font-size: 14px;">
                ${rowsHtml}
                <button type="button" class="ve-add-item-btn ve-add-row-btn ve-edit-only" data-add-pkg-row="${pIdx}">+ Add Rate Row</button>
              </div>
            </div>
            <button type="button" class="btn-primary pricing-cta-btn" data-service="${escapeHtml(pkg.service || 'Video Editing')}" style="margin-top: 24px; width: 100%; justify-content: center;">
              ${escapeHtml((window.portfolioSiteUi && window.portfolioSiteUi.pricingCta) || 'Custom Offer & More Info →')}
            </button>
          </div>
        `;
      }).join('') + `
        <button type="button" id="ve-add-pkg-btn" class="ve-add-item-btn ve-edit-only" style="min-height: 220px; flex-direction: column; border-radius: 20px;">
          <span style="font-size: 26px;">+</span>
          <span>Add Pricing Package</span>
        </button>
      `;

      syncEditableDomFlags();
      syncDynamicJsonIntoSettings();
    }

    window.hydrateDynamicSectionsFromSettings = function (settings) {
      seedDefaultsFromDom();
      const tryParse = (jsonStr) => {
        if (!jsonStr || typeof jsonStr !== 'string') return null;
        try { return JSON.parse(jsonStr); } catch { return null; }
      };

      const parsedCats = tryParse(settings.custom_categories_json);
      if (Array.isArray(parsedCats) && parsedCats.length >= LIMITS.categories.min) {
        window.portfolioCategories = parsedCats;
      }

      const parsedSvcs = tryParse(settings.custom_services_json);
      if (Array.isArray(parsedSvcs) && parsedSvcs.length >= LIMITS.services.min) {
        window.portfolioServices = parsedSvcs;
      }

      const parsedTools = tryParse(settings.custom_tools_json);
      if (Array.isArray(parsedTools) && parsedTools.length >= LIMITS.tools.min) {
        window.portfolioTools = parsedTools;
      }

      const parsedStats = tryParse(settings.custom_stats_json);
      if (Array.isArray(parsedStats) && parsedStats.length >= LIMITS.stats.min) {
        window.portfolioStats = parsedStats;
      } else if (Array.isArray(window.portfolioStats)) {
        if (settings.subscribers && window.portfolioStats[0]) window.portfolioStats[0].value = settings.subscribers;
        if (settings.total_views && window.portfolioStats[1]) window.portfolioStats[1].value = settings.total_views;
        if (settings.experience_years && window.portfolioStats[2]) window.portfolioStats[2].value = settings.experience_years;
        if (settings.client_satisfaction && window.portfolioStats[3]) window.portfolioStats[3].value = settings.client_satisfaction;
      }

      const parsedSocials = tryParse(settings.custom_socials_json);
      if (Array.isArray(parsedSocials) && parsedSocials.length >= LIMITS.socials.min) {
        window.portfolioSocialLinks = parsedSocials;
      } else if (Array.isArray(window.portfolioSocialLinks)) {
        window.portfolioSocialLinks.forEach(s => {
          const legacyKey = `link_${s.platform}`;
          if (settings[legacyKey] !== undefined) s.url = /^(none|hide|off)$/i.test(settings[legacyKey]) ? '' : settings[legacyKey];
        });
      }

      const parsedContactSvcs = tryParse(settings.custom_contact_services_json);
      if (Array.isArray(parsedContactSvcs) && parsedContactSvcs.length >= LIMITS.contactServices.min) {
        window.portfolioContactServices = parsedContactSvcs;
      }

      const parsedFaqs = tryParse(settings.custom_faq_json);
      if (Array.isArray(parsedFaqs) && parsedFaqs.length >= LIMITS.faqs.min) {
        window.portfolioFaqs = parsedFaqs;
      }

      const parsedTimeline = tryParse(settings.custom_timeline_json);
      if (Array.isArray(parsedTimeline) && parsedTimeline.length >= LIMITS.timeline.min) {
        window.portfolioTimeline = parsedTimeline;
      }

      const parsedPricing = tryParse(settings.custom_pricing_json);
      if (Array.isArray(parsedPricing) && parsedPricing.length >= LIMITS.pricingPackages.min) {
        window.portfolioPricingPackages = parsedPricing;
      } else if (window.portfolioPricingPackages && window.portfolioPricingPackages.length >= 3) {
        const p = window.portfolioPricingPackages;
        if (settings.ai_pkg_title) p[0].title = settings.ai_pkg_title;
        if (settings.ai_pkg_desc) p[0].desc = settings.ai_pkg_desc;
        if (settings.ai_opt1_label) p[0].rows[0].label = settings.ai_opt1_label;
        if (settings.ai_opt1_price) p[0].rows[0].price = settings.ai_opt1_price;
        if (settings.ai_opt1_sub) p[0].rows[0].sub = settings.ai_opt1_sub;
        if (settings.ai_opt2_label) p[0].rows[1].label = settings.ai_opt2_label;
        if (settings.ai_opt2_price) p[0].rows[1].price = settings.ai_opt2_price;
        if (settings.ai_opt2_sub) p[0].rows[1].sub = settings.ai_opt2_sub;
        if (settings.motion_pkg_title) p[1].title = settings.motion_pkg_title;
        if (settings.motion_pkg_desc) p[1].desc = settings.motion_pkg_desc;
        if (settings.motion_30s_price) p[1].rows[0].price = settings.motion_30s_price;
        if (settings.motion_60s_price) p[1].rows[1].price = settings.motion_60s_price;
        if (settings.motion_90s_price) p[1].rows[2].price = settings.motion_90s_price;
        if (settings.footage_pkg_title) p[2].title = settings.footage_pkg_title;
        if (settings.footage_pkg_desc) p[2].desc = settings.footage_pkg_desc;
        if (settings.footage_rate_price || settings.footage_rate_unit) {
          p[2].rows[0].price = `${settings.footage_rate_price || '₹999'} ${settings.footage_rate_unit || '/ video'}`.trim();
        }
        if (settings.footage_rate_sub) p[2].rows[0].sub = settings.footage_rate_sub;
      }

      renderFilterTabsAndVideoCheckboxes();
      renderServicesGrid();
      renderTechGrid();
      renderStatsBar();
      renderSocialBars();
      renderContactServicesSelectAndEditor();
      renderFaqAccordion();
      renderTimelineItems();
      renderPricingGrid();
    };

    function hasLiveBackend() {
      return Boolean(PORTFOLIO_SHEET_CONFIG.adminWebAppUrl && PORTFOLIO_SHEET_CONFIG.adminWebAppUrl.trim());
    }

    function updateModeUI() {
      const live = hasLiveBackend();
      if (modeBadge) {
        modeBadge.textContent = live ? 'Live Sheet Sync Active' : 'Prototype Preview Mode';
        modeBadge.classList.toggle('is-live', live);
      }
      if (loginHint) {
        loginHint.innerHTML = live
          ? 'Connected to your secure Google Apps Script backend. Enter your Admin password to unlock Visual Live-Edit Mode.'
          : 'Preview password: <code>demo1234</code>';
      }
    }

    function collectAllVisualSettings() {
      syncDynamicJsonIntoSettings();
      const snap = Object.assign({}, window.portfolioSettings || {});

      document.querySelectorAll('[data-setting]').forEach(el => {
        if (el.closest('#admin-dev-modal') || el.closest('#visual-media-modal')) return;
        const k = el.getAttribute('data-setting');
        if (!k || k.startsWith('dyn_') || LOCKED_KEYS.has(k)) return;
        snap[k] = el.textContent.replace(/\s+/g, ' ').trim();
      });

      document.querySelectorAll('[data-edit-icon]').forEach(el => {
        const k = el.getAttribute('data-edit-icon');
        if (!k || k.startsWith('dyn_') || LOCKED_KEYS.has(k)) return;
        snap[k] = el.textContent.trim();
      });

      document.querySelectorAll('[data-edit-img]').forEach(img => {
        const k = img.getAttribute('data-edit-img');
        if (!k || LOCKED_KEYS.has(k)) return;
        const srcAttr = img.getAttribute('src');
        if (srcAttr) snap[k] = srcAttr.trim();
      });

      document.querySelectorAll('[data-edit-link]').forEach(a => {
        const k = a.getAttribute('data-edit-link');
        if (!k || LOCKED_KEYS.has(k)) return;
        if (a.style.display === 'none') {
          snap[k] = 'none';
        } else {
          const hrefAttr = a.getAttribute('href');
          if (hrefAttr) snap[k] = hrefAttr.trim();
        }
      });

      snap.pricing_locked = window.pricingLockRequired === false ? 'No' : 'Yes';
      return snap;
    }

    const veUndoBtn = document.getElementById('ve-undo-btn');
    const veRedoBtn = document.getElementById('ve-redo-btn');
    const UNDO_MAX = 40;
    let undoStack = [];
    let redoStack = [];
    let lastTrackedSnap = null;
    let lastTrackedSig = '';
    let historyTimer = null;
    let isApplyingHistory = false;

    function buildEditorSnapshot() {
      seedDefaultsFromDom();
      const useDraftVideos = modal && modal.classList.contains('active') && dashboardView && dashboardView.style.display !== 'none' && Array.isArray(draftProjects);
      return {
        projects: deepClone(useDraftVideos ? draftProjects : (window.projectsData || defaultProjectsData)),
        settings: collectAllVisualSettings(),
        categories: deepClone(window.portfolioCategories),
        services: deepClone(window.portfolioServices),
        tools: deepClone(window.portfolioTools),
        stats: deepClone(window.portfolioStats),
        socialLinks: deepClone(window.portfolioSocialLinks),
        contactServices: deepClone(window.portfolioContactServices),
        faqs: deepClone(window.portfolioFaqs),
        timeline: deepClone(window.portfolioTimeline),
        pricingPackages: deepClone(window.portfolioPricingPackages)
      };
    }

    function snapshotSignature(snap) {
      try {
        return JSON.stringify(snap);
      } catch (e) {
        return '';
      }
    }

    function updateUndoRedoButtons() {
      if (veUndoBtn) {
        veUndoBtn.disabled = undoStack.length === 0;
        veUndoBtn.title = undoStack.length > 0 ? `Undo (Ctrl+Z) — ${undoStack.length} step${undoStack.length === 1 ? '' : 's'}` : 'Undo (Ctrl+Z)';
      }
      if (veRedoBtn) {
        veRedoBtn.disabled = redoStack.length === 0;
        veRedoBtn.title = redoStack.length > 0 ? `Redo (Ctrl+Shift+Z) — ${redoStack.length} step${redoStack.length === 1 ? '' : 's'}` : 'Redo (Ctrl+Shift+Z)';
      }
    }

    function initHistoryBaseline() {
      clearTimeout(historyTimer);
      undoStack = [];
      redoStack = [];
      lastTrackedSnap = buildEditorSnapshot();
      lastTrackedSig = snapshotSignature(lastTrackedSnap);
      updateUndoRedoButtons();
    }

    function pushHistorySnapshot() {
      if (isApplyingHistory || !document.body.classList.contains('is-visual-edit-mode')) return;
      clearTimeout(historyTimer);
      const nextSnap = buildEditorSnapshot();
      const nextSig = snapshotSignature(nextSnap);
      if (!nextSig || nextSig === lastTrackedSig) return;
      if (lastTrackedSnap) {
        undoStack.push(lastTrackedSnap);
        if (undoStack.length > UNDO_MAX) undoStack.shift();
      }
      redoStack = [];
      lastTrackedSnap = nextSnap;
      lastTrackedSig = nextSig;
      updateUndoRedoButtons();
    }

    function scheduleHistoryCapture(delayMs) {
      if (isApplyingHistory || !document.body.classList.contains('is-visual-edit-mode')) return;
      clearTimeout(historyTimer);
      historyTimer = setTimeout(pushHistorySnapshot, delayMs || 280);
    }

    function applyEditorSnapshot(snap) {
      if (!snap) return;
      isApplyingHistory = true;
      clearTimeout(historyTimer);
      try {
        window.portfolioCategories = deepClone(snap.categories);
        window.portfolioServices = deepClone(snap.services);
        window.portfolioTools = deepClone(snap.tools);
        window.portfolioStats = deepClone(snap.stats);
        window.portfolioSocialLinks = deepClone(snap.socialLinks);
        window.portfolioContactServices = deepClone(snap.contactServices);
        window.portfolioFaqs = deepClone(snap.faqs);
        window.portfolioTimeline = deepClone(snap.timeline);
        window.portfolioPricingPackages = deepClone(snap.pricingPackages);
        window.projectsData = deepClone(snap.projects);

        renderAllProjects(window.projectsData);
        applyPortfolioSettings(deepClone(snap.settings));
        if (typeof window.applySiteTheme === 'function') {
          window.applySiteTheme((snap.settings && snap.settings.site_theme) || 'orange');
        }
        syncEditableDomFlags();

        if (modal && modal.classList.contains('active') && dashboardView && dashboardView.style.display !== 'none') {
          draftProjects = deepClone(window.projectsData);
          if (typeof renderAdminVideosList === 'function') renderAdminVideosList();
        }

        lastTrackedSnap = deepClone(snap);
        lastTrackedSig = snapshotSignature(lastTrackedSnap);
      } finally {
        isApplyingHistory = false;
        updateUndoRedoButtons();
      }
    }

    function performUndo() {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      // Flush pending typed edit first so Ctrl+Z cleanly undoes the word just typed
      if (historyTimer) {
        clearTimeout(historyTimer);
        historyTimer = null;
        pushHistorySnapshot();
      }
      if (undoStack.length === 0) {
        showVisualToast('Nothing to undo');
        return;
      }
      const prevSnap = undoStack.pop();
      if (lastTrackedSnap) redoStack.push(lastTrackedSnap);
      applyEditorSnapshot(prevSnap);
      setVisualStatus(`Undid last change (${undoStack.length} undo left)`);
      showVisualToast('↩ Undo');
    }

    function performRedo() {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      if (redoStack.length === 0) {
        showVisualToast('Nothing to redo');
        return;
      }
      const nextSnap = redoStack.pop();
      if (lastTrackedSnap) undoStack.push(lastTrackedSnap);
      applyEditorSnapshot(nextSnap);
      setVisualStatus(`Redid change (${redoStack.length} redo left)`);
      showVisualToast('↪ Redo');
    }

    function captureSavedSnapshot() {
      lastSavedSnapshot = buildEditorSnapshot();
    }

    function restoreLastSavedLayout() {
      if (!lastSavedSnapshot) {
        showVisualToast('No saved snapshot available yet.', true);
        return;
      }
      applyEditorSnapshot(lastSavedSnapshot);
      pushHistorySnapshot();
      setVisualStatus('Restored to last saved layout ✅');
      showVisualToast('Reset complete — restored last saved layout ✅');
    }

    function hideIconPicker() {
      if (iconPicker) iconPicker.classList.remove('active');
      activeIconKey = null;
      unlockBodyScroll();
    }

    function showIconPicker(targetEl, iconKey) {
      if (!iconPicker || !vipGrid) return;
      activeIconKey = iconKey;
      if (lenisInstance) lenisInstance.stop();

      if (!vipGrid.dataset.rendered) {
        vipGrid.innerHTML = CURATED_ICONS.map(ic =>
          `<button type="button" class="vip-icon-opt" data-picked-icon="${escapeHtml(ic)}">${escapeHtml(ic)}</button>`
        ).join('');
        vipGrid.dataset.rendered = '1';
      }

      if (vipCustomInput) vipCustomInput.value = targetEl.textContent.trim();

      const rect = targetEl.getBoundingClientRect();
      const pickerWidth = 310;
      const pickerHeight = 300;
      const left = Math.min(Math.max(12, rect.left), window.innerWidth - pickerWidth - 12);
      const top = rect.bottom + 8 + pickerHeight > window.innerHeight
        ? Math.max(64, rect.top - pickerHeight - 8)
        : rect.bottom + 8;

      iconPicker.style.left = `${left}px`;
      iconPicker.style.top = `${top}px`;
      iconPicker.classList.add('active');
    }

    function applyPickedIcon(iconChar) {
      if (!activeIconKey || !iconChar) return;
      const cleanIcon = iconChar.trim();
      if (!cleanIcon) return;

      document.querySelectorAll(`[data-edit-icon="${activeIconKey}"]`).forEach(el => {
        el.textContent = cleanIcon;
        const pkgIdx = el.getAttribute('data-pkg-icon-idx');
        if (pkgIdx !== null && window.portfolioPricingPackages && window.portfolioPricingPackages[Number(pkgIdx)]) {
          window.portfolioPricingPackages[Number(pkgIdx)].icon = cleanIcon;
        }
        const svcIdx = el.getAttribute('data-svc-icon-idx');
        if (svcIdx !== null && window.portfolioServices && window.portfolioServices[Number(svcIdx)]) {
          window.portfolioServices[Number(svcIdx)].icon = cleanIcon;
        }
        const statIdx = el.getAttribute('data-stat-icon-idx');
        if (statIdx !== null && window.portfolioStats && window.portfolioStats[Number(statIdx)]) {
          window.portfolioStats[Number(statIdx)].icon = cleanIcon;
        }
      });
      if (!activeIconKey.startsWith('dyn_')) {
        window.portfolioSettings[activeIconKey] = cleanIcon;
      }
      syncDynamicJsonIntoSettings();
      pushHistorySnapshot();
      setVisualStatus(`Updated icon -> ${cleanIcon} (remember to Save & Publish)`);
      hideIconPicker();
    }

    let hiddenFileInput = document.getElementById('ve-hidden-image-upload');
    if (!hiddenFileInput) {
      hiddenFileInput = document.createElement('input');
      hiddenFileInput.type = 'file';
      hiddenFileInput.id = 've-hidden-image-upload';
      hiddenFileInput.accept = 'image/*';
      hiddenFileInput.style.display = 'none';
      document.body.appendChild(hiddenFileInput);
    }

    let pendingUploadTargetInput = null;
    let pendingUploadKind = 'logo';
    let pendingUploadBtn = null;

    function compressImageToDataUrl(file, kind) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Invalid image file.'));
          img.onload = () => {
            const maxDim = kind === 'thumb' ? 1280 : (kind === 'hero-face' ? 1200 : 256);
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            if (w > maxDim || h > maxDim) {
              const scale = Math.min(maxDim / w, maxDim / h);
              w = Math.max(1, Math.round(w * scale));
              h = Math.max(1, Math.round(h * scale));
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);

            const isJpeg = (kind === 'thumb');
            const mimeType = isJpeg ? 'image/jpeg' : 'image/png';
            const dataUrl = isJpeg
              ? canvas.toDataURL('image/jpeg', 0.85)
              : canvas.toDataURL('image/png');
            const base64Data = dataUrl.split(',')[1] || '';
            const safeExt = isJpeg ? 'jpg' : 'png';
            const baseName = (file.name || 'upload').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
            resolve({ fileName: `${baseName}.${safeExt}`, mimeType, base64Data });
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    hiddenFileInput.addEventListener('change', () => {
      const file = hiddenFileInput.files && hiddenFileInput.files[0];
      hiddenFileInput.value = '';
      if (!file || !pendingUploadTargetInput) return;

      const targetInput = pendingUploadTargetInput;
      const kind = pendingUploadKind;
      const btn = pendingUploadBtn;

      if (!hasLiveBackend() || !sessionPassword) {
        showVisualToast('Connect Apps Script backend & unlock with password to upload images directly!', true);
        return;
      }

      const prevBtnText = btn ? btn.textContent : '';
      if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳...';
      }

      compressImageToDataUrl(file, kind)
        .then(payload => fetch(PORTFOLIO_SHEET_CONFIG.adminWebAppUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'uploadImage',
            password: sessionPassword,
            fileName: payload.fileName,
            mimeType: payload.mimeType,
            base64Data: payload.base64Data
          })
        }))
        .then(res => res.json())
        .then(data => {
          if (data && data.ok && data.url) {
            targetInput.value = data.url;
            targetInput.dispatchEvent(new Event('input', { bubbles: true }));
            showVisualToast('Image uploaded to Google Drive ✅ Click Apply / Update!');
          } else {
            showVisualToast((data && data.error) || 'Upload failed — re-deploy Apps Script with uploadImage code!', true);
          }
        })
        .catch(() => {
          showVisualToast('Upload error — check Apps Script Drive permission!', true);
        })
        .finally(() => {
          if (btn) {
            btn.disabled = false;
            btn.textContent = prevBtnText;
          }
        });
    });

    document.addEventListener('click', (e) => {
      const uploadBtn = e.target.closest('[data-upload-target]');
      if (!uploadBtn) return;
      e.preventDefault();
      e.stopPropagation();
      const targetId = uploadBtn.getAttribute('data-upload-target');
      const targetInput = document.getElementById(targetId);
      if (!targetInput) return;
      pendingUploadTargetInput = targetInput;
      pendingUploadKind = uploadBtn.getAttribute('data-upload-kind') || 'logo';
      pendingUploadBtn = uploadBtn;
      hiddenFileInput.click();
    });

    function buildSocialPreviewInner(platform, customLogoUrl) {
      const preset = SOCIAL_PLATFORM_PRESETS[platform] || SOCIAL_PLATFORM_PRESETS.custom;
      const custom = (customLogoUrl || '').trim();
      if (custom) return `<img src="${escapeHtml(custom)}" alt="" class="vm-preview-img">`;
      if (preset.defaultImg) return `<img src="${escapeHtml(preset.defaultImg)}" alt="" class="vm-preview-img">`;
      return preset.svg || escapeHtml(preset.short || 'WEB');
    }

    function buildSoftwarePreviewInner(presetKey, customLogoUrl) {
      const custom = (customLogoUrl || '').trim();
      if (custom) return `<img src="${escapeHtml(custom)}" alt="" class="vm-preview-img">`;
      const preset = SOFTWARE_LOGO_PRESETS[presetKey];
      if (preset && preset.svg) return preset.svg;
      return '<span class="vm-preview-txt">Aa</span>';
    }

    function getSoftwareLabel(presetKey) {
      const preset = SOFTWARE_LOGO_PRESETS[presetKey];
      return (preset && preset.label) ? preset.label : 'Text Badge Only';
    }

    // Floating Searchable Logo Dropdown Popover (attached to body so modal scroll never clips it)
    let presetPopover = document.getElementById('vm-preset-popover');
    if (!presetPopover) {
      presetPopover = document.createElement('div');
      presetPopover.id = 'vm-preset-popover';
      presetPopover.className = 'vm-preset-popover';
      presetPopover.setAttribute('data-lenis-prevent', '');
      presetPopover.innerHTML = `
        <div class="vm-pop-search-wrap">
          <span class="vm-pop-search-icon" aria-hidden="true">🔎</span>
          <input type="text" id="vm-pop-search-input" class="form-input vm-pop-search-input" placeholder="Search logo (e.g. AE, PR, CapCut, AI...)" autocomplete="off">
          <button type="button" id="vm-pop-search-clear" class="vm-pop-search-clear" title="Clear">×</button>
        </div>
        <div id="vm-pop-list" class="vm-pop-list" data-lenis-prevent></div>
      `;
      document.body.appendChild(presetPopover);
      presetPopover.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    }

    let activePresetRow = null;

    function closePresetPopover() {
      if (presetPopover) presetPopover.classList.remove('active');
      if (activePresetRow) {
        activePresetRow.querySelector('.vm-combo-btn')?.classList.remove('is-open');
        activePresetRow = null;
      }
    }

    function renderPresetPopoverList(query, selectedKey) {
      const listEl = document.getElementById('vm-pop-list');
      const clearBtn = document.getElementById('vm-pop-search-clear');
      if (!listEl) return;
      const q = String(query || '').trim().toLowerCase();
      if (clearBtn) clearBtn.style.display = q ? 'inline-flex' : 'none';

      let html = '';
      if (!q || 'text badge only none'.includes(q)) {
        html += `<button type="button" class="vm-pop-option${selectedKey === 'none' ? ' is-selected' : ''}" data-pick-preset="none">
          <span class="vm-pop-opt-icon"><span class="vm-preview-txt">Aa</span></span>
          <span class="vm-pop-opt-label">Text Badge Only</span>
        </button>`;
      }

      const groups = {};
      Object.keys(SOFTWARE_LOGO_PRESETS).forEach(k => {
        if (k === 'none') return;
        const item = SOFTWARE_LOGO_PRESETS[k];
        const g = item.group || 'Other';
        if (q && !item.label.toLowerCase().includes(q) && !g.toLowerCase().includes(q) && !k.toLowerCase().includes(q)) {
          return;
        }
        if (!groups[g]) groups[g] = [];
        groups[g].push({ key: k, item });
      });

      const groupNames = Object.keys(groups);
      if (groupNames.length === 0 && !html) {
        listEl.innerHTML = `<div class="vm-pop-empty">No logo found for "${escapeHtml(query)}"</div>`;
        return;
      }

      groupNames.forEach(gName => {
        html += `<div class="vm-pop-group-label">${escapeHtml(gName)}</div>`;
        html += groups[gName].map(({ key, item }) => `
          <button type="button" class="vm-pop-option${selectedKey === key ? ' is-selected' : ''}" data-pick-preset="${escapeHtml(key)}">
            <span class="vm-pop-opt-icon">${item.svg}</span>
            <span class="vm-pop-opt-label">${escapeHtml(item.label)}</span>
          </button>
        `).join('');
      });

      listEl.innerHTML = html;
    }

    function openPresetPopoverForRow(row, triggerBtn) {
      if (!row || !triggerBtn || !presetPopover) return;
      if (activePresetRow === row && presetPopover.classList.contains('active')) {
        closePresetPopover();
        return;
      }
      closePresetPopover();
      activePresetRow = row;
      triggerBtn.classList.add('is-open');

      const selectedKey = row.querySelector('.vm-tool-preset')?.value || 'none';
      const searchInp = document.getElementById('vm-pop-search-input');
      if (searchInp) searchInp.value = '';
      renderPresetPopoverList('', selectedKey);

      presetPopover.classList.add('active');
      const rect = triggerBtn.getBoundingClientRect();
      const popWidth = Math.min(Math.max(rect.width, 280), window.innerWidth - 20);
      const popHeight = Math.min(340, window.innerHeight - 28);
      presetPopover.style.width = `${popWidth}px`;
      const left = Math.min(Math.max(10, rect.left), window.innerWidth - popWidth - 10);
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const top = (spaceBelow < 220 && rect.top > spaceBelow)
        ? Math.max(10, rect.top - popHeight - 6)
        : Math.min(rect.bottom + 6, window.innerHeight - popHeight - 10);
      presetPopover.style.left = `${left}px`;
      presetPopover.style.top = `${top}px`;

      if (searchInp) setTimeout(() => searchInp.focus(), 30);
    }

    if (!presetPopover._eventsBound) {
      presetPopover.addEventListener('input', (e) => {
        if (e.target.id === 'vm-pop-search-input' && activePresetRow) {
          const selKey = activePresetRow.querySelector('.vm-tool-preset')?.value || 'none';
          renderPresetPopoverList(e.target.value, selKey);
        }
      });
      presetPopover.addEventListener('click', (e) => {
        if (e.target.closest('#vm-pop-search-clear')) {
          const inp = document.getElementById('vm-pop-search-input');
          if (inp) {
            inp.value = '';
            inp.focus();
          }
          const selKey = activePresetRow?.querySelector('.vm-tool-preset')?.value || 'none';
          renderPresetPopoverList('', selKey);
          return;
        }
        const optBtn = e.target.closest('[data-pick-preset]');
        if (optBtn && activePresetRow) {
          const picked = optBtn.getAttribute('data-pick-preset') || 'none';
          const hiddenInp = activePresetRow.querySelector('.vm-tool-preset');
          const comboBtn = activePresetRow.querySelector('.vm-combo-btn');
          const comboLabel = activePresetRow.querySelector('.vm-combo-label');
          const preview = activePresetRow.querySelector('.vm-logo-preview');
          const customUrl = activePresetRow.querySelector('.vm-tool-logo-input')?.value || '';
          if (hiddenInp) hiddenInp.value = picked;
          if (comboLabel) comboLabel.textContent = getSoftwareLabel(picked);
          if (preview) preview.innerHTML = buildSoftwarePreviewInner(picked, customUrl);
          if (comboBtn) comboBtn.setAttribute('data-selected', picked);
          closePresetPopover();
        }
      });
      document.addEventListener('click', (e) => {
        if (!presetPopover.classList.contains('active')) return;
        if (e.target.closest('#vm-preset-popover') || e.target.closest('.vm-combo-btn')) return;
        closePresetPopover();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && presetPopover.classList.contains('active')) {
          closePresetPopover();
        }
      });
      presetPopover._eventsBound = true;
    }

    function renderMediaModalSocialRows() {
      const socialEl = document.getElementById('vm-social-links-list');
      if (!socialEl || !Array.isArray(window.portfolioSocialLinks)) return;

      const optionsHtml = (selected) => Object.keys(SOCIAL_PLATFORM_PRESETS).map(k =>
        `<option value="${k}" ${selected === k ? 'selected' : ''}>${escapeHtml(SOCIAL_PLATFORM_PRESETS[k].label)}</option>`
      ).join('');

      socialEl.innerHTML = window.portfolioSocialLinks.map((item, idx) => {
        const plat = item.platform || 'custom';
        return `
        <div class="vm-social-row" data-social-row-idx="${idx}">
          <div class="vm-logo-preview" title="Preview">${buildSocialPreviewInner(plat, item.customLogoUrl)}</div>
          <select class="form-input form-select vm-social-platform" data-idx="${idx}">
            ${optionsHtml(plat)}
          </select>
          <input type="text" class="form-input vm-social-url" data-idx="${idx}" value="${escapeHtml(item.url || '')}" placeholder="URL (blank = hide)">
          <div class="ve-upload-wrap">
            <input type="text" id="vm-social-img-${idx}" class="form-input vm-social-img" data-idx="${idx}" value="${escapeHtml(item.customLogoUrl || '')}" placeholder="Custom logo URL">
            <button type="button" class="ve-upload-btn" data-upload-target="vm-social-img-${idx}" data-upload-kind="logo" title="Upload logo">📤</button>
          </div>
          <button type="button" class="admin-del-btn vm-del-social-btn" data-del-social-idx="${idx}">×</button>
        </div>`;
      }).join('');
    }

    // Live-update logo preview whenever user switches dropdown or pastes a custom URL inside Logos & Links modal
    if (mediaModal && !mediaModal._previewBound) {
      const refreshSocialRowPreview = (row) => {
        if (!row) return;
        const preview = row.querySelector('.vm-logo-preview');
        const plat = row.querySelector('.vm-social-platform')?.value || 'custom';
        const url = row.querySelector('.vm-social-img')?.value || '';
        if (preview) preview.innerHTML = buildSocialPreviewInner(plat, url);
      };
      const refreshTechRowPreview = (row) => {
        if (!row) return;
        const preview = row.querySelector('.vm-logo-preview');
        const presetKey = row.querySelector('.vm-tool-preset')?.value || 'none';
        const url = row.querySelector('.vm-tool-logo-input')?.value || '';
        if (preview) preview.innerHTML = buildSoftwarePreviewInner(presetKey, url);
      };
      const refreshHeroPreview = (inputId, previewId, fallbackSrc) => {
        const inp = document.getElementById(inputId);
        const box = document.getElementById(previewId);
        if (!box) return;
        const src = (inp && inp.value.trim()) ? inp.value.trim() : fallbackSrc;
        box.innerHTML = `<img src="${escapeHtml(src)}" alt="">`;
      };
      mediaModal.addEventListener('change', (e) => {
        if (e.target.closest('.vm-social-platform')) refreshSocialRowPreview(e.target.closest('.vm-social-row'));
        if (e.target.closest('.vm-tool-preset')) refreshTechRowPreview(e.target.closest('.vm-tech-row'));
      });
      mediaModal.addEventListener('input', (e) => {
        if (e.target.closest('.vm-social-img')) refreshSocialRowPreview(e.target.closest('.vm-social-row'));
        if (e.target.closest('.vm-tool-logo-input')) refreshTechRowPreview(e.target.closest('.vm-tech-row'));
        if (e.target.id === 'vm-hero-face-input') refreshHeroPreview('vm-hero-face-input', 'vm-hero-face-preview', 'images/hero-face.webp');
      });
      mediaModal.addEventListener('click', (e) => {
        if (e.target.closest('#vm-reset-hero-face-btn')) {
          const inp = document.getElementById('vm-hero-face-input');
          if (inp) inp.value = 'images/hero-face.webp';
          refreshHeroPreview('vm-hero-face-input', 'vm-hero-face-preview', 'images/hero-face.webp');
          return;
        }
        const comboBtn = e.target.closest('.vm-combo-btn');
        if (comboBtn) {
          e.preventDefault();
          e.stopPropagation();
          openPresetPopoverForRow(comboBtn.closest('.vm-tech-row'), comboBtn);
        }
      });
      const mediaScrollBox = mediaModal.querySelector('.modal-container');
      if (mediaScrollBox) {
        mediaScrollBox.addEventListener('scroll', closePresetPopover, { passive: true });
      }
      mediaModal._previewBound = true;
    }

    function closeOtherEditPanels(exceptId) {
      if (exceptId !== 'visual-media-modal' && mediaModal && mediaModal.classList.contains('active')) {
        applyVisualMediaChanges(true);
        closePresetPopover();
        mediaModal.classList.remove('active');
      }
      if (exceptId !== 'admin-dev-modal' && modal && modal.classList.contains('active')) {
        if (sessionPassword && dashboardView && dashboardView.style.display !== 'none' && Array.isArray(draftProjects)) {
          window.projectsData = draftProjects.map(item => Object.assign({}, item));
          renderAllProjects(window.projectsData);
        }
        modal.classList.remove('active');
      }
      if (exceptId !== 'visual-cv-modal') {
        const cvMod = document.getElementById('visual-cv-modal');
        if (cvMod && cvMod.classList.contains('active')) cvMod.classList.remove('active');
      }
      if (exceptId !== 'visual-ai-modal') {
        const aiMod = document.getElementById('visual-ai-modal');
        if (aiMod && aiMod.classList.contains('active')) aiMod.classList.remove('active');
      }
      if (exceptId !== 'visual-lang-modal') {
        const langMod = document.getElementById('visual-lang-modal');
        if (langMod && langMod.classList.contains('active')) langMod.classList.remove('active');
      }
      if (exceptId !== 'visual-theme-picker') {
        const tp = document.getElementById('visual-theme-picker');
        if (tp) tp.classList.remove('active');
      }
      hideIconPicker();
      if (typeof closePresetPopover === 'function') closePresetPopover();
    }

    function openVisualMediaModal() {
      if (!mediaModal) return;
      closeOtherEditPanels('visual-media-modal');

      const heroFaceEl = document.getElementById('hero-face-img');
      const heroFaceInput = document.getElementById('vm-hero-face-input');
      const heroFacePrev = document.getElementById('vm-hero-face-preview');
      const heroFaceSrc = (heroFaceEl && heroFaceEl.getAttribute('src')) || 'images/hero-face.webp';
      if (heroFaceInput) heroFaceInput.value = heroFaceSrc;
      if (heroFacePrev) heroFacePrev.innerHTML = `<img src="${escapeHtml(heroFaceSrc)}" alt="Hero Portrait">`;

      renderMediaModalSocialRows();

      const svcLogosEl = document.getElementById('vm-services-logos-list');
      if (svcLogosEl && Array.isArray(window.portfolioServices)) {
        svcLogosEl.innerHTML = window.portfolioServices.map((svc, idx) => `
          <div class="admin-field">
            <label for="vm-svc-logo-${idx}">${escapeHtml(svc.title)} (${escapeHtml(svc.icon || '🎬')})</label>
            <div class="ve-upload-wrap">
              <input type="text" id="vm-svc-logo-${idx}" class="form-input vm-svc-logo-input" data-svc-idx="${idx}" value="${escapeHtml(svc.logoUrl || '')}" placeholder="Blank = emoji">
              <button type="button" class="ve-upload-btn" data-upload-target="vm-svc-logo-${idx}" data-upload-kind="logo">📤 Upload</button>
            </div>
          </div>
        `).join('');
      }

      const techLogosContainer = document.getElementById('vm-tech-logos-list');
      if (techLogosContainer && Array.isArray(window.portfolioTools)) {
        closePresetPopover();
        techLogosContainer.innerHTML = window.portfolioTools.map((tool, idx) => {
          const presetKey = tool.presetLogo || 'none';
          return `
          <div class="vm-tech-row" data-tech-row-idx="${idx}">
            <div class="vm-logo-preview" title="Preview">${buildSoftwarePreviewInner(presetKey, tool.logoUrl)}</div>
            <span class="vm-tool-label">${escapeHtml(tool.name)}</span>
            <div class="vm-combo-wrap">
              <input type="hidden" class="vm-tool-preset" data-tool-idx="${idx}" value="${escapeHtml(presetKey)}">
              <button type="button" class="form-input vm-combo-btn" data-selected="${escapeHtml(presetKey)}" title="Search presets">
                <span class="vm-combo-label">${escapeHtml(getSoftwareLabel(presetKey))}</span>
                <span class="vm-combo-caret" aria-hidden="true">▾</span>
              </button>
            </div>
            <div class="ve-upload-wrap">
              <input type="text" id="vm-tool-logo-${idx}" class="form-input vm-tool-logo-input" data-tool-idx="${idx}" value="${escapeHtml(tool.logoUrl || '')}" placeholder="Custom logo URL">
              <button type="button" class="ve-upload-btn" data-upload-target="vm-tool-logo-${idx}" data-upload-kind="logo">📤 Upload</button>
            </div>
          </div>`;
        }).join('');
      }

      const statsLogosEl = document.getElementById('vm-stats-logos-list');
      if (statsLogosEl && Array.isArray(window.portfolioStats)) {
        statsLogosEl.innerHTML = window.portfolioStats.map((st, idx) => `
          <div class="admin-field">
            <label for="vm-stat-logo-${idx}">${escapeHtml(st.label)} (${escapeHtml(st.icon || '🏆')})</label>
            <div class="ve-upload-wrap">
              <input type="text" id="vm-stat-logo-${idx}" class="form-input vm-stat-logo-input" data-stat-idx="${idx}" value="${escapeHtml(st.logoUrl || '')}" placeholder="Blank = emoji">
              <button type="button" class="ve-upload-btn" data-upload-target="vm-stat-logo-${idx}" data-upload-kind="logo">📤 Upload</button>
            </div>
          </div>
        `).join('');
      }

      mediaModal.classList.add('active');
      lockBodyScroll();
    }

    function enterVisualEditMode() {
      if (typeof closeAllModals === 'function') closeAllModals();
      if (!lastSavedSnapshot) captureSavedSnapshot();
      document.body.classList.add('is-visual-edit-mode');
      syncEditableDomFlags();

      if (veLockStateEl) {
        const isOff = window.pricingLockRequired === false;
        veLockStateEl.textContent = isOff ? 'OFF' : 'ON';
        if (veToggleLockBtn) {
          const firstNode = veToggleLockBtn.firstChild;
          if (firstNode && firstNode.nodeType === 3) {
            firstNode.textContent = `${isOff ? '🔓' : '🔒'} Pricing Lock: `;
          }
        }
      }
      setVisualStatus('Click any text, icon or + Add button to edit live');
      initHistoryBaseline();
    }

    function exitVisualEditMode() {
      hideIconPicker();
      const tp = document.getElementById('visual-theme-picker');
      if (tp) tp.classList.remove('active');
      if (mediaModal) mediaModal.classList.remove('active');
      const cvMod = document.getElementById('visual-cv-modal');
      if (cvMod) cvMod.classList.remove('active');
      const aiMod = document.getElementById('visual-ai-modal');
      if (aiMod) aiMod.classList.remove('active');
      const langMod = document.getElementById('visual-lang-modal');
      if (langMod) langMod.classList.remove('active');
      document.body.classList.remove('is-visual-edit-mode');
      syncEditableDomFlags();
      unlockBodyScroll();
    }

    // Seed initial dynamic templates right away on startup and attach listeners
    seedDefaultsFromDom();
    renderFilterTabsAndVideoCheckboxes();
    renderServicesGrid();
    renderTechGrid();
    renderStatsBar();
    renderSocialBars();
    renderContactServicesSelectAndEditor();
    renderFaqAccordion();
    renderTimelineItems();
    renderPricingGrid();
    setTimeout(() => { if (!lastSavedSnapshot) captureSavedSnapshot(); }, 600);

    // Enforce paste character limits cleanly inside editable fields
    document.addEventListener('paste', (e) => {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      const el = e.target.closest('[data-setting][contenteditable="true"]');
      if (!el) return;
      e.preventDefault();
      const maxLen = getMaxCharsForElement(el);
      const currentText = el.textContent || '';
      const pasted = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s+/g, ' ');
      const sel = window.getSelection();
      const selectedLen = sel && !sel.isCollapsed ? sel.toString().length : 0;
      const available = Math.max(0, maxLen - (currentText.length - selectedLen));
      const allowedPaste = pasted.slice(0, available);
      if (pasted.length > available) {
        showVisualToast(`Character limit reached (max ${maxLen} characters)!`, true);
      }
      if (allowedPaste) {
        document.execCommand('insertText', false, allowedPaste);
      }
    });

    // Inline typing listener (enforces character limits + updates fixed & dynamic data)
    document.addEventListener('input', (e) => {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      const el = e.target.closest('[data-setting]');
      if (!el) return;
      const key = el.getAttribute('data-setting');
      if (!key || LOCKED_KEYS.has(key)) return;

      const maxLen = getMaxCharsForElement(el);
      let textVal = el.textContent || '';
      if (textVal.length > maxLen) {
        textVal = textVal.slice(0, maxLen);
        el.textContent = textVal;
        placeCaretAtEnd(el);
        showVisualToast(`Max ${maxLen} characters allowed in this field!`, true);
      }

      const dynType = el.getAttribute('data-dyn-type');

      if (dynType === 'category') {
        const idx = Number(el.getAttribute('data-dyn-idx'));
        if (window.portfolioCategories[idx]) {
          window.portfolioCategories[idx].label = textVal.replace(/\s+/g, ' ').trim();
          renderVideoCategoryCheckboxes();
          syncDynamicJsonIntoSettings();
        }
      } else if (dynType === 'svc_title' || dynType === 'svc_desc') {
        const idx = Number(el.getAttribute('data-dyn-idx'));
        if (window.portfolioServices[idx]) {
          window.portfolioServices[idx][dynType === 'svc_title' ? 'title' : 'desc'] = textVal.trim();
          syncDynamicJsonIntoSettings();
        }
      } else if (dynType === 'stat_val' || dynType === 'stat_lbl') {
        const idx = Number(el.getAttribute('data-dyn-idx'));
        if (window.portfolioStats[idx]) {
          window.portfolioStats[idx][dynType === 'stat_val' ? 'value' : 'label'] = textVal.trim();
          syncDynamicJsonIntoSettings();
        }
      } else if (dynType === 'tool_badge') {
        const idx = Number(el.getAttribute('data-dyn-idx'));
        if (window.portfolioTools[idx]) {
          window.portfolioTools[idx].badge = textVal.replace(/\s+/g, ' ').trim();
          syncDynamicJsonIntoSettings();
        }
      } else if (dynType === 'tool_name') {
        const idx = Number(el.getAttribute('data-dyn-idx'));
        if (window.portfolioTools[idx]) {
          window.portfolioTools[idx].name = textVal.replace(/\s+/g, ' ').trim();
          syncDynamicJsonIntoSettings();
        }
      } else if (dynType === 'contact_svc') {
        const idx = Number(el.getAttribute('data-dyn-idx'));
        if (window.portfolioContactServices[idx] !== undefined) {
          window.portfolioContactServices[idx] = textVal.replace(/\s+/g, ' ').trim();
          const sel = document.getElementById('contact-service');
          if (sel && sel.options[idx + 1]) {
            const cleanLbl = window.portfolioContactServices[idx] || 'Service';
            sel.options[idx + 1].value = cleanLbl;
            sel.options[idx + 1].textContent = cleanLbl;
          }
          syncDynamicJsonIntoSettings();
        }
      } else if (dynType === 'faq_q' || dynType === 'faq_a') {
        const idx = Number(el.getAttribute('data-dyn-idx'));
        if (window.portfolioFaqs[idx]) {
          window.portfolioFaqs[idx][dynType === 'faq_q' ? 'q' : 'a'] = textVal.trim();
          syncDynamicJsonIntoSettings();
        }
      } else if (dynType === 'time_year' || dynType === 'time_title' || dynType === 'time_desc') {
        const idx = Number(el.getAttribute('data-dyn-idx'));
        if (window.portfolioTimeline[idx]) {
          const prop = dynType === 'time_year' ? 'year' : (dynType === 'time_title' ? 'title' : 'desc');
          window.portfolioTimeline[idx][prop] = textVal.trim();
          syncDynamicJsonIntoSettings();
        }
      } else if (dynType === 'pkg_title' || dynType === 'pkg_desc') {
        const pIdx = Number(el.getAttribute('data-pkg-idx'));
        if (window.portfolioPricingPackages[pIdx]) {
          window.portfolioPricingPackages[pIdx][dynType === 'pkg_title' ? 'title' : 'desc'] = textVal.trim();
          syncDynamicJsonIntoSettings();
        }
      } else if (dynType === 'pkg_row_lbl' || dynType === 'pkg_row_price' || dynType === 'pkg_row_sub') {
        const pIdx = Number(el.getAttribute('data-pkg-idx'));
        const rIdx = Number(el.getAttribute('data-row-idx'));
        if (window.portfolioPricingPackages[pIdx] && window.portfolioPricingPackages[pIdx].rows[rIdx]) {
          const prop = dynType === 'pkg_row_lbl' ? 'label' : (dynType === 'pkg_row_price' ? 'price' : 'sub');
          window.portfolioPricingPackages[pIdx].rows[rIdx][prop] = textVal.trim();
          syncDynamicJsonIntoSettings();
        }
      } else {
        window.portfolioSettings[key] = textVal.trim();
        document.querySelectorAll(`[data-setting="${key}"]`).forEach(other => {
          if (other !== el) other.textContent = textVal;
        });
        if (key === 'contact_email_val') {
          document.querySelectorAll('a.contact-link[data-setting="contact_email_val"]').forEach(a => {
            a.href = `mailto:${textVal.trim()}`;
          });
        }
        if (key === 'contact_phone_val') {
          document.querySelectorAll('a.contact-link[data-setting="contact_phone_val"]').forEach(a => {
            a.href = `tel:${textVal.trim()}`;
          });
        }
      }

      setVisualStatus(`${textVal.length}/${maxLen} chars — click SAVE & PUBLISH 💾`);
      scheduleHistoryCapture(280);
    });

    document.addEventListener('blur', (e) => {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      if (e.target && e.target.closest && e.target.closest('[data-setting][contenteditable="true"]')) {
        pushHistorySnapshot();
      }
    }, true);

    document.addEventListener('click', (e) => {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      if (e.target.closest('#ve-add-category-btn, #ve-add-svc-btn, #ve-add-stat-btn, #ve-add-tool-btn, #ve-add-faq-btn, #ve-add-time-btn, #ve-add-pkg-btn, #ve-add-cs-btn, [data-add-pkg-row], .ve-item-del-btn, .ve-chip-del-btn, .ve-row-del-btn, .admin-move-btn, .admin-del-btn, #admin-add-video-btn')) {
        setTimeout(pushHistorySnapshot, 20);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      const keyLower = (e.key || '').toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && (keyLower === 'z' || keyLower === 'y')) {
        const activeTag = (document.activeElement && document.activeElement.tagName) || '';
        const isNativeField = (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT');
        if (!isNativeField) {
          e.preventDefault();
          e.stopPropagation();
          if (keyLower === 'y' || e.shiftKey) {
            performRedo();
          } else {
            performUndo();
          }
          return;
        }
      }
      const el = e.target.closest('[data-setting][contenteditable="true"]');
      if (el && e.key === ' ') {
        e.stopPropagation();
      }
      if (el && e.key === 'Enter' && !e.shiftKey && el.tagName !== 'P') {
        e.preventDefault();
        el.blur();
      }
    });

    document.addEventListener('keyup', (e) => {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      const el = e.target.closest('[data-setting][contenteditable="true"]');
      if (el && e.key === ' ' && el.closest('button')) {
        e.preventDefault();
        e.stopPropagation();
      }
    });

    // Global capture click handler for Visual Edit Mode (Icons, Links, Dynamic Add/Remove)
    document.addEventListener('click', (e) => {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;

      if (iconPicker && iconPicker.classList.contains('active') && !e.target.closest('#visual-icon-picker') && !e.target.closest('[data-edit-icon]')) {
        hideIconPicker();
      }

      const iconEl = e.target.closest('[data-edit-icon]');
      if (iconEl) {
        e.preventDefault();
        e.stopPropagation();
        showIconPicker(iconEl, iconEl.getAttribute('data-edit-icon'));
        return;
      }

      const linkEl = e.target.closest('[data-edit-link]');
      if (linkEl) {
        e.preventDefault();
        e.stopPropagation();
        openVisualMediaModal();
        return;
      }

      // Clicking a .tech-badge image/background or custom .service-icon-box / .stat-icon opens Logos & Links
      const badgeBox = e.target.closest('.tech-badge, .service-icon-box, .stat-icon');
      if (badgeBox && !e.target.closest('[data-setting]') && !e.target.closest('[data-edit-icon]') && !e.target.closest('.ve-item-del-btn')) {
        e.preventDefault();
        e.stopPropagation();
        openVisualMediaModal();
        return;
      }

      if (e.target.closest('a.contact-link[data-setting]')) {
        e.preventDefault();
      }

      // Dynamic Add / Remove buttons with strict Min/Max limit checks + popups
      if (e.target.closest('#ve-add-category-btn')) {
        e.preventDefault();
        if (window.portfolioCategories.length >= LIMITS.categories.max) {
          showVisualToast(`Maximum ${LIMITS.categories.max} categories limit reached!`, true);
          return;
        }
        const num = window.portfolioCategories.length;
        const label = `New Category ${num}`;
        window.portfolioCategories.push({ slug: `custom-${Date.now().toString(36).slice(-4)}`, label, key: `filter_dyn_${num}` });
        renderFilterTabsAndVideoCheckboxes();
        showVisualToast(`Category "${label}" added! Click text to rename.`);
        return;
      }

      const delCatBtn = e.target.closest('[data-del-cat-idx]');
      if (delCatBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (window.portfolioCategories.length <= LIMITS.categories.min) {
          showVisualToast(`Minimum 1 category tab is required besides All Work!`, true);
          return;
        }
        const idx = Number(delCatBtn.getAttribute('data-del-cat-idx'));
        window.portfolioCategories.splice(idx, 1);
        renderFilterTabsAndVideoCheckboxes();
        return;
      }

      if (e.target.closest('#ve-add-svc-btn')) {
        e.preventDefault();
        if (window.portfolioServices.length >= LIMITS.services.max) {
          showVisualToast(`Maximum ${LIMITS.services.max} services limit reached!`, true);
          return;
        }
        window.portfolioServices.push({ icon: '✨', logoUrl: '', title: 'New Service', desc: 'Describe your service value and deliverables...' });
        renderServicesGrid();
        return;
      }

      const delSvcBtn = e.target.closest('[data-del-svc-idx]');
      if (delSvcBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (window.portfolioServices.length <= LIMITS.services.min) {
          showVisualToast(`Minimum ${LIMITS.services.min} services must remain!`, true);
          return;
        }
        window.portfolioServices.splice(Number(delSvcBtn.getAttribute('data-del-svc-idx')), 1);
        renderServicesGrid();
        return;
      }

      if (e.target.closest('#ve-add-stat-btn')) {
        e.preventDefault();
        if (window.portfolioStats.length >= LIMITS.stats.max) {
          showVisualToast(`Maximum ${LIMITS.stats.max} achievement cards limit reached!`, true);
          return;
        }
        window.portfolioStats.push({ icon: '🏆', logoUrl: '', value: '50+', label: 'New Milestone' });
        renderStatsBar();
        return;
      }

      const delStatBtn = e.target.closest('[data-del-stat-idx]');
      if (delStatBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (window.portfolioStats.length <= LIMITS.stats.min) {
          showVisualToast(`Minimum ${LIMITS.stats.min} achievement cards must remain!`, true);
          return;
        }
        window.portfolioStats.splice(Number(delStatBtn.getAttribute('data-del-stat-idx')), 1);
        renderStatsBar();
        return;
      }

      if (e.target.closest('#ve-add-tool-btn')) {
        e.preventDefault();
        if (window.portfolioTools.length >= LIMITS.tools.max) {
          showVisualToast(`Maximum ${LIMITS.tools.max} software tools allowed!`, true);
          return;
        }
        window.portfolioTools.push({ badge: 'New', name: 'New Software', badgeClass: 'tech-badge badge-custom', logoUrl: '' });
        renderTechGrid();
        showVisualToast('New software added! Paste logo URL in "Logos & Links" if needed.');
        return;
      }

      const delToolBtn = e.target.closest('[data-del-tool-idx]');
      if (delToolBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (window.portfolioTools.length <= LIMITS.tools.min) {
          showVisualToast(`Minimum ${LIMITS.tools.min} software tools are required!`, true);
          return;
        }
        window.portfolioTools.splice(Number(delToolBtn.getAttribute('data-del-tool-idx')), 1);
        renderTechGrid();
        return;
      }

      if (e.target.closest('#ve-add-faq-btn')) {
        e.preventDefault();
        if (window.portfolioFaqs.length >= LIMITS.faqs.max) {
          showVisualToast(`Maximum ${LIMITS.faqs.max} FAQ items limit reached!`, true);
          return;
        }
        window.portfolioFaqs.push({ q: 'New Question? Click to edit', a: 'Write your detailed answer here.' });
        renderFaqAccordion();
        const items = document.querySelectorAll('#faq-modal .faq-item');
        if (items.length) items[items.length - 1].classList.add('open');
        return;
      }

      const delFaqBtn = e.target.closest('[data-del-faq-idx]');
      if (delFaqBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (window.portfolioFaqs.length <= LIMITS.faqs.min) {
          showVisualToast(`Minimum ${LIMITS.faqs.min} FAQ questions must remain!`, true);
          return;
        }
        window.portfolioFaqs.splice(Number(delFaqBtn.getAttribute('data-del-faq-idx')), 1);
        renderFaqAccordion();
        return;
      }

      if (e.target.closest('#ve-add-time-btn')) {
        e.preventDefault();
        if (window.portfolioTimeline.length >= LIMITS.timeline.max) {
          showVisualToast(`Maximum ${LIMITS.timeline.max} timeline milestones limit reached!`, true);
          return;
        }
        window.portfolioTimeline.push({ year: '2027', title: 'New Achievement', desc: 'Describe your milestone here...' });
        renderTimelineItems();
        return;
      }

      const delTimeBtn = e.target.closest('[data-del-time-idx]');
      if (delTimeBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (window.portfolioTimeline.length <= LIMITS.timeline.min) {
          showVisualToast(`Minimum ${LIMITS.timeline.min} career milestones must remain!`, true);
          return;
        }
        window.portfolioTimeline.splice(Number(delTimeBtn.getAttribute('data-del-time-idx')), 1);
        renderTimelineItems();
        return;
      }

      if (e.target.closest('#ve-add-pkg-btn')) {
        e.preventDefault();
        if (window.portfolioPricingPackages.length >= LIMITS.pricingPackages.max) {
          showVisualToast(`Maximum ${LIMITS.pricingPackages.max} pricing packages allowed!`, true);
          return;
        }
        window.portfolioPricingPackages.push({
          icon: '🚀',
          title: 'New Package',
          desc: 'Describe what this package includes...',
          service: 'AI Video Production',
          rows: [{ label: 'Standard Plan', price: '₹999', sub: 'Fast delivery • Commercial use' }]
        });
        renderPricingGrid();
        return;
      }

      const delPkgBtn = e.target.closest('[data-del-pkg-idx]');
      if (delPkgBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (window.portfolioPricingPackages.length <= LIMITS.pricingPackages.min) {
          showVisualToast(`Minimum ${LIMITS.pricingPackages.min} pricing package must remain!`, true);
          return;
        }
        window.portfolioPricingPackages.splice(Number(delPkgBtn.getAttribute('data-del-pkg-idx')), 1);
        renderPricingGrid();
        return;
      }

      const addPkgRowBtn = e.target.closest('[data-add-pkg-row]');
      if (addPkgRowBtn) {
        e.preventDefault();
        const pIdx = Number(addPkgRowBtn.getAttribute('data-add-pkg-row'));
        const pkg = window.portfolioPricingPackages[pIdx];
        if (!pkg) return;
        if (pkg.rows.length >= LIMITS.pricingRows.max) {
          showVisualToast(`Maximum ${LIMITS.pricingRows.max} rate rows per package!`, true);
          return;
        }
        pkg.rows.push({ label: 'New Option', price: '₹499', sub: 'Option details...' });
        renderPricingGrid();
        return;
      }

      const delPkgRowBtn = e.target.closest('[data-del-pkg-row]');
      if (delPkgRowBtn) {
        e.preventDefault();
        e.stopPropagation();
        const [pIdxStr, rIdxStr] = delPkgRowBtn.getAttribute('data-del-pkg-row').split(':');
        const pkg = window.portfolioPricingPackages[Number(pIdxStr)];
        if (!pkg) return;
        if (pkg.rows.length <= LIMITS.pricingRows.min) {
          showVisualToast(`Minimum ${LIMITS.pricingRows.min} rate row per package is required!`, true);
          return;
        }
        pkg.rows.splice(Number(rIdxStr), 1);
        renderPricingGrid();
        return;
      }

      if (e.target.closest('#ve-add-cs-btn')) {
        e.preventDefault();
        if (window.portfolioContactServices.length >= LIMITS.contactServices.max) {
          showVisualToast(`Maximum ${LIMITS.contactServices.max} dropdown service options allowed!`, true);
          return;
        }
        window.portfolioContactServices.push(`New Service ${window.portfolioContactServices.length + 1}`);
        renderContactServicesSelectAndEditor();
        showVisualToast('New service option added — click text above to rename!');
        return;
      }

      const delCsBtn = e.target.closest('[data-del-cs-idx]');
      if (delCsBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (window.portfolioContactServices.length <= LIMITS.contactServices.min) {
          showVisualToast(`Minimum ${LIMITS.contactServices.min} service option must remain!`, true);
          return;
        }
        window.portfolioContactServices.splice(Number(delCsBtn.getAttribute('data-del-cs-idx')), 1);
        renderContactServicesSelectAndEditor();
      }
    }, true);

    if (vipGrid) {
      vipGrid.addEventListener('click', (e) => {
        const opt = e.target.closest('[data-picked-icon]');
        if (opt) applyPickedIcon(opt.getAttribute('data-picked-icon'));
      });
    }
    if (vipCloseBtn) vipCloseBtn.addEventListener('click', hideIconPicker);
    if (vipApplyCustomBtn && vipCustomInput) {
      vipApplyCustomBtn.addEventListener('click', () => applyPickedIcon(vipCustomInput.value));
    }

    if (closeMediaBtn && mediaModal) {
      closeMediaBtn.addEventListener('click', () => {
        closePresetPopover();
        mediaModal.classList.remove('active');
        unlockBodyScroll();
      });
    }
    function applyVisualMediaChanges(silent) {
      // Save Hero Portrait
      const heroFaceEl = document.getElementById('hero-face-img');
      const heroFaceInput = document.getElementById('vm-hero-face-input');
      if (heroFaceEl && heroFaceInput) {
        const val = heroFaceInput.value.trim() || 'images/hero-face.webp';
        heroFaceEl.src = val;
        window.portfolioSettings = window.portfolioSettings || {};
        window.portfolioSettings.img_hero_face = val;
      }

      // Save Social Links
      const newSocials = [];
      document.querySelectorAll('#vm-social-links-list .vm-social-row').forEach(row => {
        const plat = row.querySelector('.vm-social-platform')?.value || 'custom';
        const url = row.querySelector('.vm-social-url')?.value.trim() || '';
        const customLogoUrl = row.querySelector('.vm-social-img')?.value.trim() || '';
        newSocials.push({ platform: plat, url, customLogoUrl });
      });
      if (newSocials.length >= LIMITS.socials.min) {
        window.portfolioSocialLinks = newSocials;
      }
      renderSocialBars();

      // Save Services custom logo URLs
      document.querySelectorAll('.vm-svc-logo-input').forEach(inp => {
        const sIdx = Number(inp.getAttribute('data-svc-idx'));
        if (window.portfolioServices && window.portfolioServices[sIdx]) {
          window.portfolioServices[sIdx].logoUrl = inp.value.trim();
        }
      });
      renderServicesGrid();

      // Save Tools preset + custom logo URLs
      document.querySelectorAll('#vm-tech-logos-list .vm-tech-row').forEach(row => {
        const tIdx = Number(row.getAttribute('data-tech-row-idx'));
        if (window.portfolioTools && window.portfolioTools[tIdx]) {
          const presetVal = row.querySelector('.vm-tool-preset')?.value || 'none';
          const customUrl = row.querySelector('.vm-tool-logo-input')?.value.trim() || '';
          window.portfolioTools[tIdx].presetLogo = presetVal;
          window.portfolioTools[tIdx].logoUrl = customUrl;
        }
      });
      renderTechGrid();

      // Save Stats custom logo URLs
      document.querySelectorAll('.vm-stat-logo-input').forEach(inp => {
        const stIdx = Number(inp.getAttribute('data-stat-idx'));
        if (window.portfolioStats && window.portfolioStats[stIdx]) {
          window.portfolioStats[stIdx].logoUrl = inp.value.trim();
        }
      });
      renderStatsBar();

      syncDynamicJsonIntoSettings();
      pushHistorySnapshot();
      if (!silent) {
        mediaModal.classList.remove('active');
        unlockBodyScroll();
        setVisualStatus('Logos & Links applied — click SAVE & PUBLISH 💾');
        showVisualToast('Logos & Links updated across sections ✅');
      }
    }

    if (vmApplyBtn && mediaModal) {
      vmApplyBtn.addEventListener('click', () => applyVisualMediaChanges(false));
    }

    const addSocialBtn = document.getElementById('vm-add-social-btn');
    if (addSocialBtn) {
      addSocialBtn.addEventListener('click', () => {
        if (!Array.isArray(window.portfolioSocialLinks)) return;
        if (window.portfolioSocialLinks.length >= LIMITS.socials.max) {
          showVisualToast(`Maximum ${LIMITS.socials.max} social links allowed!`, true);
          return;
        }
        window.portfolioSocialLinks.push({ platform: 'linkedin', url: 'https://linkedin.com', customLogoUrl: '' });
        renderMediaModalSocialRows();
      });
    }

    const vmSocialListEl = document.getElementById('vm-social-links-list');
    if (vmSocialListEl) {
      vmSocialListEl.addEventListener('click', (e) => {
        const delBtn = e.target.closest('[data-del-social-idx]');
        if (!delBtn) return;
        if (window.portfolioSocialLinks.length <= LIMITS.socials.min) {
          showVisualToast(`Minimum ${LIMITS.socials.min} social link row must remain!`, true);
          return;
        }
        const idx = Number(delBtn.getAttribute('data-del-social-idx'));
        window.portfolioSocialLinks.splice(idx, 1);
        renderMediaModalSocialRows();
      });
    }

    function openAdminModal(openToDashboardDirectly) {
      closeOtherEditPanels('admin-dev-modal');
      updateModeUI();
      if (loginError) loginError.textContent = '';
      if (saveStatus) {
        saveStatus.textContent = '';
        saveStatus.classList.remove('is-error');
      }
      if (sessionPassword && openToDashboardDirectly) {
        showDashboard();
      } else if (sessionPassword && !document.body.classList.contains('is-visual-edit-mode')) {
        enterVisualEditMode();
        return;
      } else {
        if (loginView) loginView.style.display = 'block';
        if (dashboardView) dashboardView.style.display = 'none';
      }
      modal.classList.add('active');
      lockBodyScroll();
      if (passInput && !sessionPassword) setTimeout(() => passInput.focus(), 80);
    }

    function getPlacementValue(item) {
      if (item.isShowreel) return 'Hero Showreel';
      if (item.showInCarousel) return 'Carousel + All';
      return 'All Only';
    }

    function resetVideoForm() {
      editingVideoIdx = null;
      if (videoFormTitle) videoFormTitle.textContent = '➕ Add New Video';
      if (addVideoBtn) addVideoBtn.textContent = '+ ADD TO LIST';
      if (cancelEditBtn) cancelEditBtn.style.display = 'none';
      ['admin-new-yt', 'admin-new-title', 'admin-new-badge', 'admin-new-thumb', 'admin-new-desc', 'admin-new-tags'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      const placementSel = document.getElementById('admin-new-placement');
      if (placementSel) placementSel.value = 'All Only';
      renderVideoCategoryCheckboxes();
    }

    function renderAdminVideosList() {
      if (!videosListEl) return;
      if (videoCountEl) videoCountEl.textContent = String(draftProjects.length);
      const eu = window.portfolioEditorUi || {};
      const lblAllOnly = eu.optAllOnly || 'All Only';
      const lblCarousel = eu.optCarousel || 'Carousel + All';
      const lblHero = eu.optHero || 'Hero Showreel';
      const lblEdit = eu.rowEdit || '✏️ Edit';
      const lblDel = eu.rowDelete || 'Delete';

      videosListEl.innerHTML = draftProjects.map((item, idx) => {
        const placement = getPlacementValue(item);
        return `
          <div class="admin-video-row" data-idx="${idx}">
            <div class="admin-video-meta">
              <div class="admin-video-title">#${idx + 1} • ${escapeHtml(item.title)}</div>
              <div class="admin-video-sub">${escapeHtml(item.category)} • ID: ${escapeHtml(item.youtubeId)}</div>
            </div>
            <select class="admin-mini-select admin-row-placement" data-idx="${idx}">
              <option value="All Only" ${placement === 'All Only' ? 'selected' : ''}>${escapeHtml(lblAllOnly)}</option>
              <option value="Carousel + All" ${placement === 'Carousel + All' ? 'selected' : ''}>${escapeHtml(lblCarousel)}</option>
              <option value="Hero Showreel" ${placement === 'Hero Showreel' ? 'selected' : ''}>${escapeHtml(lblHero)}</option>
            </select>
            <div class="admin-video-actions">
              <button type="button" class="admin-move-btn" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move Up">⬆</button>
              <button type="button" class="admin-move-btn" data-move-down="${idx}" ${idx === draftProjects.length - 1 ? 'disabled' : ''} title="Move Down">⬇</button>
              <button type="button" class="admin-edit-btn" data-edit-idx="${idx}">${escapeHtml(lblEdit)}</button>
              <button type="button" class="admin-del-btn" data-del-idx="${idx}">${escapeHtml(lblDel)}</button>
            </div>
          </div>
        `;
      }).join('');

      videosListEl.querySelectorAll('[data-move-up]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.getAttribute('data-move-up'));
          if (i <= 0) return;
          const tmp = draftProjects[i - 1];
          draftProjects[i - 1] = draftProjects[i];
          draftProjects[i] = tmp;
          if (editingVideoIdx === i) editingVideoIdx = i - 1;
          else if (editingVideoIdx === i - 1) editingVideoIdx = i;
          renderAdminVideosList();
        };
      });

      videosListEl.querySelectorAll('[data-move-down]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.getAttribute('data-move-down'));
          if (i >= draftProjects.length - 1) return;
          const tmp = draftProjects[i + 1];
          draftProjects[i + 1] = draftProjects[i];
          draftProjects[i] = tmp;
          if (editingVideoIdx === i) editingVideoIdx = i + 1;
          else if (editingVideoIdx === i + 1) editingVideoIdx = i;
          renderAdminVideosList();
        };
      });

      videosListEl.querySelectorAll('.admin-row-placement').forEach(sel => {
        sel.onchange = () => {
          const i = Number(sel.getAttribute('data-idx'));
          const val = sel.value;
          if (val === 'Hero Showreel') {
            draftProjects.forEach((p, idx) => {
              if (idx !== i && p.isShowreel) p.isShowreel = false;
            });
            draftProjects[i].isShowreel = true;
            draftProjects[i].showInCarousel = false;
            renderAdminVideosList();
          } else {
            draftProjects[i].isShowreel = false;
            draftProjects[i].showInCarousel = val === 'Carousel + All';
          }
        };
      });

      videosListEl.querySelectorAll('[data-edit-idx]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.getAttribute('data-edit-idx'));
          const item = draftProjects[i];
          if (!item) return;

          editingVideoIdx = i;
          if (videoFormTitle) videoFormTitle.textContent = `✏️ Edit Video #${i + 1}`;
          if (addVideoBtn) addVideoBtn.textContent = '💾 UPDATE VIDEO';
          if (cancelEditBtn) cancelEditBtn.style.display = 'inline-flex';

          const setField = (id, v) => {
            const el = document.getElementById(id);
            if (el) el.value = v || '';
          };
          setField('admin-new-yt', item.youtubeId ? `https://www.youtube.com/watch?v=${item.youtubeId}` : '');
          setField('admin-new-title', item.title);
          setField('admin-new-badge', item.category);
          setField('admin-new-thumb', item.thumbnail);
          setField('admin-new-desc', item.description);
          setField('admin-new-tags', Array.isArray(item.tags) ? item.tags.join(', ') : '');
          setField('admin-new-placement', getPlacementValue(item));
          renderVideoCategoryCheckboxes(item.categorySlug);

          if (videoFormTitle) videoFormTitle.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
      });

      videosListEl.querySelectorAll('[data-del-idx]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.getAttribute('data-del-idx'));
          if (editingVideoIdx === i) resetVideoForm();
          else if (editingVideoIdx !== null && editingVideoIdx > i) editingVideoIdx--;
          draftProjects.splice(i, 1);
          renderAdminVideosList();
        };
      });
    }

    function showDashboard() {
      draftProjects = (window.projectsData || defaultProjectsData).map(item => Object.assign({}, item));
      if (loginView) loginView.style.display = 'none';
      if (dashboardView) dashboardView.style.display = 'block';
      resetVideoForm();
      renderAdminVideosList();
    }

    function publishPortfolioChanges(projectsToSave, settingsToSave, onStatus) {
      const applyLocally = () => {
        window.projectsData = projectsToSave.map(item => Object.assign({}, item));
        renderAllProjects(window.projectsData);
        applyPortfolioSettings(settingsToSave);
        captureSavedSnapshot();
      };

      if (!hasLiveBackend()) {
        applyLocally();
        if (onStatus) onStatus('Preview saved locally! (Connect Apps Script URL in script.js for permanent Google Sheet sync.)', false);
        showVisualToast('Changes applied & snapshot updated ✅');
        return;
      }

      if (onStatus) onStatus('Saving to Google Sheet...', false);
      if (veSaveBtn) veSaveBtn.disabled = true;
      if (saveAllBtn) saveAllBtn.disabled = true;

      fetch(PORTFOLIO_SHEET_CONFIG.adminWebAppUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'saveAll',
          password: sessionPassword,
          projects: projectsToSave,
          settings: settingsToSave
        })
      })
        .then(res => res.json())
        .then(data => {
          if (data && data.ok) {
            applyLocally();
            if (onStatus) onStatus('Published live to Google Sheet ✅', false);
            showVisualToast('Published live to Google Sheet ✅');
          } else if (onStatus) {
            onStatus((data && data.error) || 'Save failed.', true);
          }
        })
        .catch(() => {
          if (onStatus) onStatus('Network error saving to Apps Script.', true);
        })
        .finally(() => {
          if (veSaveBtn) veSaveBtn.disabled = false;
          if (saveAllBtn) saveAllBtn.disabled = false;
        });
    }

    if (veVideosBtn) veVideosBtn.addEventListener('click', () => { hideThemePicker(); openAdminModal(true); });
    if (veMediaBtn) veMediaBtn.addEventListener('click', () => { hideThemePicker(); openVisualMediaModal(); });
    if (veResetBtn) veResetBtn.addEventListener('click', restoreLastSavedLayout);
    if (veUndoBtn) veUndoBtn.addEventListener('click', performUndo);
    if (veRedoBtn) veRedoBtn.addEventListener('click', performRedo);

    // Theme Color Swatch Picker Wiring
    const veThemeBtn = document.getElementById('ve-open-theme-btn');
    const themePicker = document.getElementById('visual-theme-picker');
    const vtpGrid = document.getElementById('vtp-grid');
    const vtpCloseBtn = document.getElementById('vtp-close-btn');
    if (themePicker && themePicker.parentElement !== document.body) {
      document.body.appendChild(themePicker);
    }
    if (vtpGrid && !vtpGrid.dataset.rendered) {
      const currentTheme = (window.portfolioSettings && window.portfolioSettings.site_theme) || 'orange';
      vtpGrid.innerHTML = SITE_THEME_PRESETS.map(t => `
        <button type="button" class="vtp-swatch-btn${t.id === currentTheme ? ' is-active' : ''}" data-theme-pick="${t.id}">
          <span class="vtp-dot" style="background: ${t.color};"></span>
          <span>${escapeHtml(t.name)}</span>
        </button>
      `).join('');
      vtpGrid.dataset.rendered = '1';
    }
    const hideThemePicker = () => {
      if (themePicker) themePicker.classList.remove('active');
    };
    if (veThemeBtn && themePicker) {
      veThemeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (themePicker.classList.contains('active')) {
          hideThemePicker();
          return;
        }
        closeOtherEditPanels('visual-theme-picker');
        unlockBodyScroll();
        const rect = veThemeBtn.getBoundingClientRect();
        const left = Math.min(Math.max(12, rect.left), window.innerWidth - 328);
        const top = Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - 372));
        themePicker.style.left = `${left}px`;
        themePicker.style.top = `${top}px`;
        themePicker.classList.add('active');
      });
    }
    if (vtpCloseBtn) vtpCloseBtn.addEventListener('click', hideThemePicker);
    if (vtpGrid) {
      vtpGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-theme-pick]');
        if (!btn) return;
        const picked = btn.getAttribute('data-theme-pick');
        window.applySiteTheme(picked);
        pushHistorySnapshot();
        setVisualStatus(`Theme changed -> ${picked.toUpperCase()} (click SAVE & PUBLISH 💾)`);
        showVisualToast(`Theme set to ${picked.toUpperCase()} 🎨`);
      });
    }
    document.addEventListener('click', (e) => {
      if (themePicker && themePicker.classList.contains('active') && !e.target.closest('#visual-theme-picker') && !e.target.closest('#ve-open-theme-btn')) {
        hideThemePicker();
      }
    });

    // =========================================================================
    // OWNER-ONLY AUTO RESUME / CV GENERATOR (PDF & LAZY-LOADED WORD .DOCX)
    // Zero impact on normal visitors or initial PageSpeed load
    // =========================================================================
    const veCvBtn = document.getElementById('ve-open-cv-btn');
    const cvModal = document.getElementById('visual-cv-modal');
    const closeCvBtn = document.getElementById('close-visual-cv-btn');
    const cvPreviewEl = document.getElementById('cv-live-preview');
    const cvPrintRoot = document.getElementById('cv-print-root');
    const cvEduInput = document.getElementById('cv-education-input');
    const cvLangInput = document.getElementById('cv-languages-input');
    const cvCustomRoleInput = document.getElementById('cv-custom-role-input');
    const cvMaxProjectsSel = document.getElementById('cv-max-projects-select');
    const cvPdfBtn = document.getElementById('cv-download-pdf-btn');
    const cvDocxBtn = document.getElementById('cv-download-docx-btn');

    const getCvSettingText = (key) => {
      const domEl = document.querySelector(`[data-setting="${key}"]`);
      if (domEl && !domEl.closest('#admin-dev-modal') && !domEl.closest('#visual-media-modal') && !domEl.closest('#visual-cv-modal')) {
        const txt = (domEl.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt) return txt;
      }
      const sVal = window.portfolioSettings && window.portfolioSettings[key];
      return sVal !== undefined && sVal !== null ? String(sVal).trim() : '';
    };

    const getCvAccentHex = (useTheme) => {
      if (!useTheme) return '#111827';
      const themeId = (window.portfolioSettings && window.portfolioSettings.site_theme) || document.documentElement.getAttribute('data-theme') || 'orange';
      const match = SITE_THEME_PRESETS.find(t => t.id === themeId);
      return match ? match.color : '#ff4500';
    };

    const collectCvData = () => {
      const first = getCvSettingText('hero_first_name');
      const last = getCvSettingText('hero_last_name');
      const fullName = (`${first} ${last}`).trim() || getCvSettingText('about_name_val') || 'Portfolio Owner';
      const customRole = cvCustomRoleInput ? cvCustomRoleInput.value.trim() : (window.portfolioSettings.cv_custom_role || '');
      const role = customRole || getCvSettingText('hero_role') || 'Creative Professional';
      const agencyLine = getCvSettingText('hero_agency_line');
      const summary = getCvSettingText('about_bio') || getCvSettingText('hero_subtext') || getCvSettingText('hero_tagline');
      const email = getCvSettingText('contact_email_val');
      const phone = getCvSettingText('contact_phone_val');
      const location = getCvSettingText('location_worldwide');
      const website = /^https?:/i.test(window.location.href) ? `${window.location.origin}${window.location.pathname}` : '';

      const incStats = !document.getElementById('cv-inc-stats') || document.getElementById('cv-inc-stats').checked;
      const incSkills = !document.getElementById('cv-inc-skills') || document.getElementById('cv-inc-skills').checked;
      const incServices = !document.getElementById('cv-inc-services') || document.getElementById('cv-inc-services').checked;
      const incTimeline = !document.getElementById('cv-inc-timeline') || document.getElementById('cv-inc-timeline').checked;
      const incProjects = !document.getElementById('cv-inc-projects') || document.getElementById('cv-inc-projects').checked;
      const incSocials = !document.getElementById('cv-inc-socials') || document.getElementById('cv-inc-socials').checked;
      const useTheme = !document.getElementById('cv-use-theme') || document.getElementById('cv-use-theme').checked;
      const maxProjects = cvMaxProjectsSel ? Number(cvMaxProjectsSel.value) : 5;

      const education = cvEduInput ? cvEduInput.value.trim() : (window.portfolioSettings.cv_education || '');
      const languages = cvLangInput ? cvLangInput.value.trim() : (window.portfolioSettings.cv_languages || '');

      const stats = incStats && Array.isArray(window.portfolioStats) ? window.portfolioStats.filter(s => s && (s.value || s.label)) : [];
      const skills = incSkills && Array.isArray(window.portfolioTools) ? window.portfolioTools.map(t => (t && t.name ? String(t.name).trim() : '')).filter(Boolean) : [];
      const services = incServices && Array.isArray(window.portfolioServices) ? window.portfolioServices.filter(s => s && s.title) : [];

      let timeline = [];
      if (incTimeline && Array.isArray(window.portfolioTimeline)) {
        timeline = window.portfolioTimeline.filter(item => item && (item.year || item.title)).slice();
        timeline.sort((a, b) => {
          const ya = parseInt(String(a.year || '').match(/\d{4}/)?.[0] || '0', 10);
          const yb = parseInt(String(b.year || '').match(/\d{4}/)?.[0] || '0', 10);
          return yb - ya;
        });
      }

      const rawProjects = Array.isArray(window.projectsData) && window.projectsData.length > 0 ? window.projectsData : (typeof defaultProjectsData !== 'undefined' ? defaultProjectsData : []);
      const projects = incProjects && maxProjects > 0
        ? rawProjects.filter(p => p && p.title).slice(0, maxProjects).map(p => ({
            title: String(p.title || '').trim(),
            category: String(p.category || '').trim(),
            description: String(p.description || '').trim(),
            url: p.youtubeId ? `https://www.youtube.com/watch?v=${encodeURIComponent(String(p.youtubeId).trim())}` : ''
          }))
        : [];

      const socials = incSocials && Array.isArray(window.portfolioSocialLinks)
        ? window.portfolioSocialLinks.filter(s => s && s.url && String(s.url).trim() && String(s.url).trim().toLowerCase() !== 'none').map(s => {
            const rawUrl = String(s.url).trim();
            const safeUrl = /^(https?:|mailto:|tel:)/i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
            const label = (typeof SOCIAL_PLATFORM_PRESETS !== 'undefined' && SOCIAL_PLATFORM_PRESETS[s.platform]) ? SOCIAL_PLATFORM_PRESETS[s.platform].label : (s.platform || 'Link');
            return { label, url: safeUrl };
          })
        : [];

      return {
        fullName, role, agencyLine, summary, email, phone, location, website,
        stats, skills, services, timeline, projects, socials,
        education, languages, accentHex: getCvAccentHex(useTheme)
      };
    };

    const buildCvInnerHtml = (d) => {
      const contactParts = [];
      if (d.location) contactParts.push(`<span>📍 ${escapeHtml(d.location)}</span>`);
      if (d.phone) contactParts.push(`<a href="tel:${escapeHtml(d.phone.replace(/[^\d+]/g, ''))}">📞 ${escapeHtml(d.phone)}</a>`);
      if (d.email) contactParts.push(`<a href="mailto:${escapeHtml(d.email)}">✉️ ${escapeHtml(d.email)}</a>`);
      if (d.website) contactParts.push(`<a href="${escapeHtml(d.website)}" target="_blank" rel="noopener">🌐 ${escapeHtml(d.website.replace(/^https?:\/\//i, '').replace(/\/$/, ''))}</a>`);

      const socialHtml = d.socials.length > 0
        ? `<div class="cv-social-bar">${d.socials.map(s => `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener"><strong>${escapeHtml(s.label)}:</strong> ${escapeHtml(s.url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''))}</a>`).join('')}</div>`
        : '';

      const statsHtml = d.stats.length > 0
        ? `<div class="cv-section"><h3 class="cv-section-title">Key Highlights &amp; Impact</h3><div class="cv-stats-row">${d.stats.map(s => `<div class="cv-stat-pill"><strong>${escapeHtml(s.value || '')}</strong>${escapeHtml(s.label || '')}</div>`).join('')}</div></div>`
        : '';

      const skillsHtml = d.skills.length > 0
        ? `<div class="cv-section"><h3 class="cv-section-title">Skills, Tools &amp; Software</h3><p class="cv-skills-text">${d.skills.map(sk => escapeHtml(sk)).join(' &nbsp;•&nbsp; ')}</p></div>`
        : '';

      const servicesHtml = d.services.length > 0
        ? `<div class="cv-section"><h3 class="cv-section-title">Core Services</h3><ul class="cv-list">${d.services.map(svc => `<li><strong>${escapeHtml(svc.title || '')}</strong>${svc.desc ? ` — ${escapeHtml(svc.desc)}` : ''}</li>`).join('')}</ul></div>`
        : '';

      const timelineHtml = d.timeline.length > 0
        ? `<div class="cv-section"><h3 class="cv-section-title">Experience &amp; Career Milestones</h3>${d.timeline.map(t => `<div class="cv-entry"><div class="cv-entry-head"><span class="cv-entry-title">${escapeHtml(t.title || '')}</span><span class="cv-entry-meta">${escapeHtml(t.year || '')}</span></div>${t.desc ? `<p class="cv-entry-desc">${escapeHtml(t.desc)}</p>` : ''}</div>`).join('')}</div>`
        : '';

      const projectsHtml = d.projects.length > 0
        ? `<div class="cv-section"><h3 class="cv-section-title">Selected Portfolio Projects</h3>${d.projects.map(p => `<div class="cv-entry"><div class="cv-entry-head">${p.url ? `<a class="cv-entry-title cv-proj-link" href="${escapeHtml(p.url)}" target="_blank" rel="noopener">${escapeHtml(p.title)} ↗</a>` : `<span class="cv-entry-title">${escapeHtml(p.title)}</span>`}<span class="cv-entry-meta">${escapeHtml(p.category || '')}</span></div>${p.description ? `<p class="cv-entry-desc">${escapeHtml(p.description)}</p>` : ''}</div>`).join('')}</div>`
        : '';

      const extraBlocks = [];
      if (d.education) extraBlocks.push(`<div><h3 class="cv-section-title">Education</h3><p class="cv-summary">${escapeHtml(d.education).replace(/\n/g, '<br>')}</p></div>`);
      if (d.languages) extraBlocks.push(`<div><h3 class="cv-section-title">Languages</h3><p class="cv-summary">${escapeHtml(d.languages)}</p></div>`);
      const extraHtml = extraBlocks.length > 0
        ? `<div class="cv-section${extraBlocks.length === 2 ? ' cv-two-col-meta' : ''}">${extraBlocks.join('')}</div>`
        : '';

      return `
        <div class="cv-header">
          <h1 class="cv-name">${escapeHtml(d.fullName)}</h1>
          <p class="cv-role">${escapeHtml(d.role)}</p>
          ${d.agencyLine ? `<p class="cv-agency">${escapeHtml(d.agencyLine)}</p>` : ''}
          <div class="cv-contact-bar">${contactParts.join('')}</div>
          ${socialHtml}
        </div>
        ${d.summary ? `<div class="cv-section"><h3 class="cv-section-title">Professional Summary</h3><p class="cv-summary">${escapeHtml(d.summary)}</p></div>` : ''}
        ${statsHtml}
        ${skillsHtml}
        ${servicesHtml}
        ${timelineHtml}
        ${projectsHtml}
        ${extraHtml}
      `;
    };

    const refreshCvPreview = () => {
      if (!cvPreviewEl) return;
      const d = collectCvData();
      cvPreviewEl.style.setProperty('--cv-accent', d.accentHex);
      cvPreviewEl.innerHTML = buildCvInnerHtml(d);
    };

    const syncCvInputsToSettings = () => {
      window.portfolioSettings = window.portfolioSettings || {};
      if (cvEduInput) window.portfolioSettings.cv_education = cvEduInput.value.trim();
      if (cvLangInput) window.portfolioSettings.cv_languages = cvLangInput.value.trim();
      if (cvCustomRoleInput) window.portfolioSettings.cv_custom_role = cvCustomRoleInput.value.trim();
    };

    const openCvModal = () => {
      if (!document.body.classList.contains('is-visual-edit-mode') || !cvModal) return;
      closeOtherEditPanels('visual-cv-modal');
      if (cvEduInput) cvEduInput.value = (window.portfolioSettings && window.portfolioSettings.cv_education) || '';
      if (cvLangInput) cvLangInput.value = (window.portfolioSettings && window.portfolioSettings.cv_languages) || '';
      if (cvCustomRoleInput) cvCustomRoleInput.value = (window.portfolioSettings && window.portfolioSettings.cv_custom_role) || '';
      refreshCvPreview();
      cvModal.classList.add('active');
      lockBodyScroll();
    };

    const closeCvModal = () => {
      if (cvModal) cvModal.classList.remove('active');
      unlockBodyScroll();
    };

    const makeSafeCvFileName = (name, ext) => {
      const clean = String(name || 'Resume').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'Resume';
      return `${clean}_Resume.${ext}`;
    };

    const getStandaloneCvPrintHtml = (d) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(d.fullName)} - Resume</title>
<style>
  @page { size: A4; margin: 9mm 11mm; }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #1f2937;
    font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .cv-sheet {
    --cv-accent: ${escapeHtml(d.accentHex)};
    width: 100%;
    margin: 0;
    padding: 0;
    font-size: 10.6px;
    line-height: 1.38;
    color: #1f2937;
  }
  .cv-header {
    border-bottom: 2px solid var(--cv-accent);
    padding-bottom: 8px;
    margin-bottom: 9px;
  }
  .cv-name {
    margin: 0;
    font-size: 21px;
    font-weight: 800;
    color: #111827;
    line-height: 1.12;
  }
  .cv-role {
    margin: 3px 0 0;
    font-size: 10.5px;
    font-weight: 700;
    color: var(--cv-accent);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .cv-agency { margin: 2px 0 0; font-size: 9.8px; color: #4b5563; }
  .cv-contact-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 3px 12px;
    margin-top: 6px;
    font-size: 9.6px;
    color: #374151;
  }
  .cv-social-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 3px 10px;
    margin-top: 4px;
    font-size: 9.2px;
    color: #4b5563;
  }
  a { color: #111827; text-decoration: none; }
  .cv-section { margin-bottom: 9px; break-inside: avoid; }
  .cv-section-title {
    margin: 0 0 4px;
    font-size: 9.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--cv-accent);
    border-bottom: 1px solid #e5e7eb;
    padding-bottom: 2px;
  }
  .cv-summary { margin: 0; font-size: 10px; color: #374151; }
  .cv-stats-row { display: flex; flex-wrap: wrap; gap: 6px; }
  .cv-stat-pill {
    border: 1px solid #e5e7eb;
    border-left: 3px solid var(--cv-accent);
    background: #f9fafb;
    border-radius: 3px;
    padding: 3px 8px;
    font-size: 9.6px;
  }
  .cv-stat-pill strong { color: #111827; font-weight: 800; margin-right: 3px; }
  .cv-skills-text { margin: 0; font-size: 9.8px; color: #1f2937; line-height: 1.45; }
  .cv-list { margin: 0; padding-left: 15px; }
  .cv-list li { margin-bottom: 2.5px; font-size: 9.8px; color: #374151; }
  .cv-list li strong { color: #111827; }
  .cv-entry { margin-bottom: 5px; break-inside: avoid; }
  .cv-entry-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .cv-entry-title { font-weight: 700; font-size: 10.1px; color: #111827; }
  .cv-entry-meta { font-size: 9.3px; font-weight: 700; color: var(--cv-accent); white-space: nowrap; }
  .cv-entry-desc { margin: 1px 0 0; font-size: 9.5px; color: #4b5563; }
  .cv-two-col-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
</style>
</head>
<body>
  <div class="cv-sheet">${buildCvInnerHtml(d)}</div>
</body>
</html>`;

    const downloadCvPdf = () => {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      const d = collectCvData();
      const printHtml = getStandaloneCvPrintHtml(d);

      // Reuse a dedicated hidden same-origin iframe (immune to site CSS, overflow:clip, or print timers)
      let iframe = document.getElementById('cv-print-iframe');
      if (iframe) iframe.remove();
      iframe = document.createElement('iframe');
      iframe.id = 'cv-print-iframe';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
      document.body.appendChild(iframe);

      const prevTitle = document.title;
      document.title = `${d.fullName} - Resume`;

      let triggered = false;
      const runPrint = () => {
        if (triggered) return;
        triggered = true;
        try {
          const win = iframe.contentWindow;
          if (!win) throw new Error('Iframe unavailable');
          win.addEventListener('afterprint', () => {
            document.title = prevTitle;
          }, { once: true });
          win.focus();
          win.print();
          setTimeout(() => { document.title = prevTitle; }, 4000);
        } catch (err) {
          document.title = prevTitle;
          showVisualToast('Print dialog blocked — opening printable tab...', true);
          const pop = window.open('', '_blank');
          if (pop) {
            pop.document.open();
            pop.document.write(printHtml);
            pop.document.close();
            setTimeout(() => { pop.focus(); pop.print(); }, 250);
          }
        }
      };

      const doc = iframe.contentDocument || iframe.contentWindow.document;
      doc.open();
      doc.write(printHtml);
      doc.close();
      iframe.onload = () => setTimeout(runPrint, 80);
      setTimeout(runPrint, 220);
    };

    let docxLoaderPromise = null;
    const loadDocxLibrary = () => {
      if (window.docx && window.docx.Document && window.docx.Packer) return Promise.resolve(window.docx);
      if (docxLoaderPromise) return docxLoaderPromise;
      docxLoaderPromise = new Promise((resolve, reject) => {
        const sc = document.createElement('script');
        sc.src = 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js';
        sc.async = true;
        const timer = setTimeout(() => reject(new Error('DOCX CDN timeout')), 9000);
        sc.onload = () => {
          clearTimeout(timer);
          if (window.docx && window.docx.Document) resolve(window.docx);
          else reject(new Error('DOCX global unavailable'));
        };
        sc.onerror = () => {
          clearTimeout(timer);
          reject(new Error('DOCX CDN failed'));
        };
        document.head.appendChild(sc);
      });
      return docxLoaderPromise;
    };

    const triggerBlobDownload = (blob, filename) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 400);
    };

    const downloadWordDocFallback = (d) => {
      const htmlDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(d.fullName)} - Resume</title>
        <style>
          body{font-family:Calibri,Arial,sans-serif;color:#1f2937;font-size:10.5pt;line-height:1.4;margin:24px;}
          h1{font-size:20pt;margin:0;color:#111827;}
          .cv-role{color:${escapeHtml(d.accentHex)};font-weight:bold;text-transform:uppercase;margin:2px 0 4px;}
          .cv-header{border-bottom:2pt solid ${escapeHtml(d.accentHex)};padding-bottom:8px;margin-bottom:12px;}
          .cv-section-title{color:${escapeHtml(d.accentHex)};font-size:9.5pt;text-transform:uppercase;border-bottom:0.75pt solid #d1d5db;padding-bottom:2px;margin:12px 0 5px;}
          .cv-entry-head{margin-top:4px;}
          .cv-entry-title{font-weight:bold;color:#111827;}
          .cv-entry-meta{color:${escapeHtml(d.accentHex)};font-size:9pt;margin-left:8px;}
          .cv-entry-desc,.cv-summary{margin:2px 0 6px;color:#374151;}
          a{color:#111827;text-decoration:none;}
          .cv-stat-pill{display:inline-block;margin-right:12px;margin-bottom:4px;}
          .cv-contact-bar span,.cv-contact-bar a,.cv-social-bar a{margin-right:10px;font-size:9.5pt;}
        </style></head><body>${buildCvInnerHtml(d)}</body></html>`;
      const blob = new Blob(['\ufeff', htmlDoc], { type: 'application/msword;charset=utf-8' });
      triggerBlobDownload(blob, makeSafeCvFileName(d.fullName, 'doc'));
    };

    const downloadCvDocx = async () => {
      if (!document.body.classList.contains('is-visual-edit-mode')) return;
      const d = collectCvData();
      const origLabel = cvDocxBtn ? cvDocxBtn.textContent : '';
      if (cvDocxBtn) {
        cvDocxBtn.disabled = true;
        cvDocxBtn.textContent = '⏳ Generating Word (.docx)...';
      }

      try {
        const lib = await loadDocxLibrary();
        const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, BorderStyle } = lib;
        const accent = (d.accentHex || '#111827').replace('#', '');
        const dark = '111827';
        const body = '374151';
        const muted = '6B7280';

        const makeHeading = (text) => new Paragraph({
          spacing: { before: 125, after: 42 },
          border: { bottom: { color: 'D1D5DB', size: 6, space: 2, style: BorderStyle.SINGLE } },
          children: [new TextRun({ text: text.toUpperCase(), bold: true, size: 17, color: accent, font: 'Calibri' })]
        });

        const children = [];

        // Header
        children.push(new Paragraph({
          spacing: { after: 18 },
          children: [new TextRun({ text: d.fullName, bold: true, size: 36, color: dark, font: 'Calibri' })]
        }));
        children.push(new Paragraph({
          spacing: { after: d.agencyLine ? 16 : 36 },
          children: [new TextRun({ text: d.role.toUpperCase(), bold: true, size: 18, color: accent, font: 'Calibri' })]
        }));
        if (d.agencyLine) {
          children.push(new Paragraph({
            spacing: { after: 36 },
            children: [new TextRun({ text: d.agencyLine, size: 17, color: muted, font: 'Calibri' })]
          }));
        }

        // Contact Line
        const contactRuns = [];
        const addSep = () => {
          if (contactRuns.length > 0) contactRuns.push(new TextRun({ text: '  |  ', size: 16, color: muted, font: 'Calibri' }));
        };
        if (d.location) {
          addSep();
          contactRuns.push(new TextRun({ text: d.location, size: 16, color: body, font: 'Calibri' }));
        }
        if (d.phone) {
          addSep();
          contactRuns.push(new ExternalHyperlink({
            link: `tel:${d.phone.replace(/[^\d+]/g, '')}`,
            children: [new TextRun({ text: d.phone, size: 16, color: dark, font: 'Calibri' })]
          }));
        }
        if (d.email) {
          addSep();
          contactRuns.push(new ExternalHyperlink({
            link: `mailto:${d.email}`,
            children: [new TextRun({ text: d.email, size: 16, color: dark, font: 'Calibri' })]
          }));
        }
        if (d.website) {
          addSep();
          contactRuns.push(new ExternalHyperlink({
            link: d.website,
            children: [new TextRun({ text: d.website.replace(/^https?:\/\//i, '').replace(/\/$/, ''), size: 16, color: accent, underline: {}, font: 'Calibri' })]
          }));
        }

        children.push(new Paragraph({
          spacing: { after: d.socials.length > 0 ? 25 : 70 },
          border: d.socials.length === 0 ? { bottom: { color: accent, size: 14, space: 4, style: BorderStyle.SINGLE } } : undefined,
          children: contactRuns
        }));

        if (d.socials.length > 0) {
          const socialRuns = [];
          d.socials.forEach((s, i) => {
            if (i > 0) socialRuns.push(new TextRun({ text: '  •  ', size: 15, color: muted, font: 'Calibri' }));
            socialRuns.push(new TextRun({ text: `${s.label}: `, bold: true, size: 15, color: body, font: 'Calibri' }));
            socialRuns.push(new ExternalHyperlink({
              link: s.url,
              children: [new TextRun({ text: s.url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''), size: 15, color: accent, font: 'Calibri' })]
            }));
          });
          children.push(new Paragraph({
            spacing: { after: 70 },
            border: { bottom: { color: accent, size: 14, space: 4, style: BorderStyle.SINGLE } },
            children: socialRuns
          }));
        }

        if (d.summary) {
          children.push(makeHeading('Professional Summary'));
          children.push(new Paragraph({
            spacing: { after: 42 },
            children: [new TextRun({ text: d.summary, size: 17, color: body, font: 'Calibri' })]
          }));
        }

        if (d.stats.length > 0) {
          children.push(makeHeading('Key Highlights & Impact'));
          const statRuns = [];
          d.stats.forEach((st, i) => {
            if (i > 0) statRuns.push(new TextRun({ text: '    |    ', size: 17, color: muted, font: 'Calibri' }));
            statRuns.push(new TextRun({ text: `${st.value || ''} `, bold: true, size: 18, color: dark, font: 'Calibri' }));
            statRuns.push(new TextRun({ text: st.label || '', size: 17, color: body, font: 'Calibri' }));
          });
          children.push(new Paragraph({ spacing: { after: 42 }, children: statRuns }));
        }

        if (d.skills.length > 0) {
          children.push(makeHeading('Skills, Tools & Software'));
          children.push(new Paragraph({
            spacing: { after: 42 },
            children: [new TextRun({ text: d.skills.join('  •  '), size: 17, color: dark, font: 'Calibri' })]
          }));
        }

        if (d.services.length > 0) {
          children.push(makeHeading('Core Services'));
          d.services.forEach(svc => {
            const runs = [new TextRun({ text: svc.title || '', bold: true, size: 17, color: dark, font: 'Calibri' })];
            if (svc.desc) runs.push(new TextRun({ text: ` — ${svc.desc}`, size: 17, color: body, font: 'Calibri' }));
            children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 24 }, children: runs }));
          });
        }

        if (d.timeline.length > 0) {
          children.push(makeHeading('Experience & Career Milestones'));
          d.timeline.forEach(t => {
            children.push(new Paragraph({
              spacing: { before: 40, after: 10 },
              children: [
                new TextRun({ text: t.title || '', bold: true, size: 18, color: dark, font: 'Calibri' }),
                t.year ? new TextRun({ text: `   [${t.year}]`, bold: true, size: 16, color: accent, font: 'Calibri' }) : new TextRun({ text: '' })
              ]
            }));
            if (t.desc) {
              children.push(new Paragraph({
                spacing: { after: 22 },
                children: [new TextRun({ text: t.desc, size: 17, color: body, font: 'Calibri' })]
              }));
            }
          });
        }

        if (d.projects.length > 0) {
          children.push(makeHeading('Selected Portfolio Projects'));
          d.projects.forEach(p => {
            const titleNode = p.url
              ? new ExternalHyperlink({
                  link: p.url,
                  children: [new TextRun({ text: `${p.title} ↗`, bold: true, size: 18, color: dark, underline: {}, font: 'Calibri' })]
                })
              : new TextRun({ text: p.title, bold: true, size: 18, color: dark, font: 'Calibri' });
            const rowChildren = [titleNode];
            if (p.category) rowChildren.push(new TextRun({ text: `   •   ${p.category}`, bold: true, size: 15, color: accent, font: 'Calibri' }));
            children.push(new Paragraph({ spacing: { before: 40, after: 10 }, children: rowChildren }));
            if (p.description) {
              children.push(new Paragraph({
                spacing: { after: 22 },
                children: [new TextRun({ text: p.description, size: 16, color: body, font: 'Calibri' })]
              }));
            }
          });
        }

        if (d.education) {
          children.push(makeHeading('Education'));
          d.education.split(/\r?\n/).forEach(line => {
            if (!line.trim()) return;
            children.push(new Paragraph({ spacing: { after: 22 }, children: [new TextRun({ text: line.trim(), size: 17, color: body, font: 'Calibri' })] }));
          });
        }

        if (d.languages) {
          children.push(makeHeading('Languages'));
          children.push(new Paragraph({ spacing: { after: 24 }, children: [new TextRun({ text: d.languages, size: 17, color: body, font: 'Calibri' })] }));
        }

        const doc = new Document({
          sections: [{
            properties: {
              page: {
                size: { width: 11906, height: 16838 }, // True A4 (210mm x 297mm)
                margin: { top: 500, right: 620, bottom: 460, left: 620 }
              }
            },
            children
          }]
        });

        const blob = await Packer.toBlob(doc);
        triggerBlobDownload(blob, makeSafeCvFileName(d.fullName, 'docx'));
        showVisualToast('Word (.docx) Resume downloaded! ✅');
      } catch (err) {
        downloadWordDocFallback(d);
        showVisualToast('Downloaded editable Word (.doc) file (offline fallback) ✅');
      } finally {
        if (cvDocxBtn) {
          cvDocxBtn.disabled = false;
          cvDocxBtn.textContent = origLabel || '📝 Download Word (.docx Editable)';
        }
      }
    };

    if (veCvBtn) veCvBtn.addEventListener('click', openCvModal);
    if (closeCvBtn) closeCvBtn.addEventListener('click', closeCvModal);
    if (cvModal) {
      cvModal.addEventListener('click', (e) => {
        if (e.target === cvModal) closeCvModal();
      });
    }
    [cvEduInput, cvLangInput, cvCustomRoleInput].forEach(inp => {
      if (inp) inp.addEventListener('input', () => {
        syncCvInputsToSettings();
        refreshCvPreview();
      });
    });
    if (cvMaxProjectsSel) cvMaxProjectsSel.addEventListener('change', refreshCvPreview);
    ['cv-inc-stats', 'cv-inc-skills', 'cv-inc-services', 'cv-inc-timeline', 'cv-inc-projects', 'cv-inc-socials', 'cv-use-theme'].forEach(id => {
      const cb = document.getElementById(id);
      if (cb) cb.addEventListener('change', refreshCvPreview);
    });
    if (cvPdfBtn) cvPdfBtn.addEventListener('click', downloadCvPdf);
    if (cvDocxBtn) cvDocxBtn.addEventListener('click', downloadCvDocx);

    // =========================================================================
    // OWNER-ONLY AI AUTO-FILL (GEMINI API VIA GOOGLE APPS SCRIPT BACKEND)
    // API key stays safely inside Apps Script Script Properties (never frontend)
    // =========================================================================
    const veAiBtn = document.getElementById('ve-open-ai-btn');
    const aiModal = document.getElementById('visual-ai-modal');
    const closeAiBtn = document.getElementById('close-visual-ai-btn');
    const aiInput = document.getElementById('ve-ai-input');
    const aiChips = document.getElementById('ve-ai-chips');
    const aiMicBtn = document.getElementById('ve-ai-mic-btn');
    const aiGenBtn = document.getElementById('ve-ai-generate-btn');
    const aiStatus = document.getElementById('ve-ai-status');

    const SPEECH_LOCALE_MAP = {
      'English': 'en-US',
      'Hindi': 'hi-IN',
      'Spanish': 'es-ES',
      'French': 'fr-FR',
      'German': 'de-DE',
      'Portuguese': 'pt-BR',
      'Arabic': 'ar-SA',
      'Japanese': 'ja-JP',
      'Korean': 'ko-KR',
      'Chinese (Simplified)': 'zh-CN',
      'Russian': 'ru-RU',
      'Italian': 'it-IT',
      'Turkish': 'tr-TR',
      'Indonesian': 'id-ID',
      'Dutch': 'nl-NL',
      'Urdu': 'ur-PK',
      'Bengali': 'bn-IN',
      'Tamil': 'ta-IN',
      'Telugu': 'te-IN',
      'Marathi': 'mr-IN'
    };

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    let activeRecognition = null;
    let isMicListening = false;

    const getAiSpeakLabel = () => {
      return (window.portfolioAiUi && window.portfolioAiUi.micBtn) || '🎤 Speak';
    };

    const stopAiMic = () => {
      if (activeRecognition) {
        try { activeRecognition.stop(); } catch (e) {}
      }
      isMicListening = false;
      if (aiMicBtn) {
        aiMicBtn.classList.remove('is-listening');
        aiMicBtn.textContent = getAiSpeakLabel();
      }
    };

    if (aiMicBtn) {
      aiMicBtn.addEventListener('click', () => {
        if (!SpeechRec) {
          setAiStatus('Voice input requires Chrome, Edge, or Safari.', true);
          return;
        }
        if (isMicListening) {
          stopAiMic();
          setAiStatus('Voice input stopped.');
          return;
        }
        try {
          const rec = new SpeechRec();
          const siteLang = (window.portfolioSettings && window.portfolioSettings.site_language) || '';
          // Auto-match active site language when set, otherwise let browser pick user's spoken language
          if (siteLang && SPEECH_LOCALE_MAP[siteLang]) {
            rec.lang = SPEECH_LOCALE_MAP[siteLang];
          } else if (navigator.language) {
            rec.lang = navigator.language;
          }
          rec.continuous = true;
          rec.interimResults = false;
          const baseText = aiInput ? aiInput.value.trim() : '';
          let transcriptSoFar = '';

          rec.onstart = () => {
            isMicListening = true;
            aiMicBtn.classList.add('is-listening');
            aiMicBtn.textContent = '⏹ Stop';
            setAiStatus('Listening... Speak naturally about your work.');
          };
          rec.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
              if (event.results[i].isFinal) {
                transcriptSoFar += (transcriptSoFar ? ' ' : '') + event.results[i][0].transcript.trim();
              }
            }
            if (aiInput) {
              aiInput.value = [baseText, transcriptSoFar].filter(Boolean).join(' ');
            }
          };
          rec.onerror = (ev) => {
            stopAiMic();
            const code = ev && ev.error;
            if (code === 'not-allowed' || code === 'service-not-allowed') {
              setAiStatus('Microphone permission blocked. Allow mic in browser settings.', true);
            } else {
              setAiStatus('Could not capture voice. Please try again or type.', true);
            }
          };
          rec.onend = () => {
            isMicListening = false;
            aiMicBtn.classList.remove('is-listening');
            aiMicBtn.textContent = getAiSpeakLabel();
          };

          activeRecognition = rec;
          rec.start();
        } catch (err) {
          stopAiMic();
          setAiStatus('Microphone unavailable in this browser.', true);
        }
      });
    }

    const openAiModal = () => {
      if (!document.body.classList.contains('is-visual-edit-mode') || !aiModal) return;
      closeOtherEditPanels('visual-ai-modal');
      stopAiMic();
      if (aiStatus) {
        aiStatus.textContent = '';
        aiStatus.classList.remove('is-error');
      }
      aiModal.classList.add('active');
      lockBodyScroll();
      if (aiInput) setTimeout(() => aiInput.focus(), 60);
    };

    const closeAiModal = () => {
      stopAiMic();
      if (aiModal) aiModal.classList.remove('active');
      unlockBodyScroll();
    };

    const aiChatEl = document.getElementById('ve-ai-chat');
    const aiSendBtn = document.getElementById('ve-ai-send-btn');
    const aiResetBtn = document.getElementById('ve-ai-reset-btn');
    const aiProgressBar = document.getElementById('ve-ai-progress-bar');
    const aiProgressPct = document.getElementById('ve-ai-progress-pct');
    const aiChecklist = document.getElementById('ve-ai-checklist');

    const AI_REQUIRED_PILLS = ['name', 'role', 'services', 'tools', 'experience', 'achievements', 'pricing', 'contact'];
    let aiConversation = [];
    let aiCollected = {};
    let aiProgress = 0;

    const matchSoftwarePreset = (toolName) => {
      const q = String(toolName || '').toLowerCase();
      if (!q || typeof SOFTWARE_LOGO_PRESETS !== 'object') return 'none';
      const keys = Object.keys(SOFTWARE_LOGO_PRESETS).filter(k => k !== 'none');
      const exact = keys.find(k => SOFTWARE_LOGO_PRESETS[k].label.toLowerCase().includes(q) || q.includes(k));
      if (exact) return exact;
      if (/premiere|\bpr\b/.test(q)) return 'premiere';
      if (/after\s*effects|\bae\b/.test(q)) return 'aftereffects';
      if (/davinci|resolve/.test(q)) return 'davinci';
      if (/photoshop|\bps\b/.test(q)) return 'photoshop';
      if (/illustrator|\bai\b/.test(q)) return 'illustrator';
      if (/audition|\bau\b/.test(q)) return 'audition';
      if (/capcut/.test(q)) return 'capcut';
      if (/canva/.test(q)) return 'canva';
      if (/figma/.test(q)) return 'figma';
      if (/blender/.test(q)) return 'blender';
      if (/eleven/.test(q)) return 'elevenlabs';
      if (/midjourney/.test(q)) return 'midjourney';
      return 'none';
    };

    const appendAiMsg = (text, role) => {
      if (!aiChatEl || !text) return;
      const div = document.createElement('div');
      div.className = `ve-ai-msg ${role === 'user' ? 'is-user' : 'is-ai'}`;
      div.textContent = String(text).trim();
      aiChatEl.appendChild(div);
      aiChatEl.scrollTop = aiChatEl.scrollHeight;
    };

    const updateAiProgressUI = (pct, statusMap) => {
      const safePct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
      aiProgress = safePct;
      if (aiProgressBar) aiProgressBar.style.width = `${safePct}%`;
      if (aiProgressPct) aiProgressPct.textContent = `${safePct}%`;
      if (aiChecklist && statusMap && typeof statusMap === 'object') {
        aiChecklist.querySelectorAll('.ve-ai-pill').forEach(pill => {
          const req = pill.getAttribute('data-req');
          const label = pill.textContent.replace(/^[✓○]\s*/, '').trim();
          const done = Boolean(statusMap[req]);
          pill.classList.toggle('is-done', done);
          pill.textContent = `${done ? '✓' : '○'} ${label}`;
        });
      }
      if (aiGenBtn) {
        const ready = safePct >= 100;
        aiGenBtn.disabled = !ready;
        aiGenBtn.textContent = ready
          ? '✨ Auto-Fill Entire Site (100%)'
          : `✨ Auto-Fill Entire Site (${safePct}%)`;
        aiGenBtn.title = ready
          ? 'All details collected — click to fill your entire website!'
          : 'Complete 100% of required details to unlock';
      }
    };

    const computeDoneMap = (c) => {
      const col = c || {};
      const has = (v) => Boolean(v && String(v).trim().length >= 2);
      return {
        name: has(col.name),
        role: has(col.role),
        services: has(col.services),
        tools: has(col.tools),
        experience: has(col.experienceYears) || has(col.timelineNotes),
        achievements: has(col.achievements),
        pricing: has(col.pricing),
        contact: has(col.contactEmail) || has(col.contactPhone) || has(col.location)
      };
    };

    const resetAiInterview = () => {
      aiConversation = [];
      aiCollected = {};
      aiProgress = 0;
      if (aiChatEl) {
        const welcome = (window.portfolioAiUi && window.portfolioAiUi.welcome)
          || 'Hi! Tell me about yourself in any language (type or speak). I will ask quick follow-up questions until your portfolio is 100% ready, then auto-fill the entire website!';
        aiChatEl.innerHTML = `<div class="ve-ai-msg is-ai" id="ve-ai-welcome-msg">${escapeHtml(welcome)}</div>`;
      }
      if (aiChips) aiChips.style.display = '';
      if (aiInput) aiInput.value = '';
      setAiStatus('');
      updateAiProgressUI(0, {});
    };

    const setAiStatus = (msg, isErr) => {
      if (!aiStatus) return;
      aiStatus.textContent = msg || '';
      aiStatus.classList.toggle('is-error', Boolean(isErr));
    };

    const applyAiGeneratedCopy = (copy) => {
      if (!copy || typeof copy !== 'object') return 0;
      let filledCount = 0;

      const setTextKey = (key, val) => {
        const clean = String(val || '').trim();
        if (!clean) return;
        window.portfolioSettings[key] = clean;
        document.querySelectorAll(`[data-setting="${key}"]`).forEach(el => {
          el.textContent = clean;
        });
        filledCount++;
      };

      // 1. Brand, Hero & Contact Identity
      if (copy.identity && typeof copy.identity === 'object') {
        const id = copy.identity;
        setTextKey('brand_first', id.brandFirst);
        setTextKey('brand_last', id.brandLast);
        setTextKey('hero_first_name', id.heroFirstName || id.brandFirst);
        setTextKey('hero_last_name', id.heroLastName || id.brandLast);
        setTextKey('about_name_val', id.fullName);
        if (id.fullName) {
          setTextKey('copyright_text', `© 2026 ${String(id.fullName).trim()}. All rights reserved.`);
        }
        if (id.email) {
          setTextKey('contact_email_val', id.email);
          document.querySelectorAll('a.contact-link[data-setting="contact_email_val"]').forEach(a => {
            a.href = `mailto:${String(id.email).trim()}`;
          });
        }
        if (id.phone) {
          setTextKey('contact_phone_val', id.phone);
          document.querySelectorAll('a.contact-link[data-setting="contact_phone_val"]').forEach(a => {
            a.href = `tel:${String(id.phone).replace(/[^\d+]/g, '')}`;
          });
        }
        setTextKey('location', id.location);
        setTextKey('location_worldwide', id.locationWorldwide || id.location);
        setTextKey('availability', id.availability);
        setTextKey('experience_years', id.experienceYears);
        if (id.experienceYears) {
          setTextKey('experience_years_label', `${String(id.experienceYears).trim()} Years`);
          setTextKey('experience_modal_title', `${String(id.experienceYears).trim()} Years Career Timeline`);
        }
        setTextKey('highlight_label', id.highlightLabel);
        setTextKey('subscribers_label', id.highlightLabel);
      }

      // 2. Hero Section
      if (copy.hero && typeof copy.hero === 'object') {
        setTextKey('hero_badge', copy.hero.badge);
        setTextKey('hero_role', copy.hero.role);
        setTextKey('hero_agency_line', copy.hero.agencyLine);
        setTextKey('hero_tagline', copy.hero.tagline);
        setTextKey('hero_subtext', copy.hero.subtext);
        setTextKey('hero_gig_title', copy.hero.showreelTitle);
        setTextKey('footer_tagline', copy.hero.footerTagline || copy.hero.tagline);
        setTextKey('contact_lead', copy.hero.contactLead);
      }

      // 3. Services (4 cards)
      if (Array.isArray(copy.services) && copy.services.length > 0) {
        const defaultIcons = ['🎬', '✂️', '🎨', '🚀', '📱', '🎧'];
        window.portfolioServices = copy.services.slice(0, LIMITS.services.max).map((svc, idx) => ({
          icon: svc.icon || (window.portfolioServices && window.portfolioServices[idx] && window.portfolioServices[idx].icon) || defaultIcons[idx % defaultIcons.length],
          logoUrl: (window.portfolioServices && window.portfolioServices[idx] && window.portfolioServices[idx].logoUrl) || '',
          title: String(svc.title || '').trim().slice(0, 40) || `Service ${idx + 1}`,
          desc: String(svc.desc || '').trim().slice(0, 180) || ''
        }));
        renderServicesGrid();
        filledCount++;
      }

      // 4. Tools & Software (matched to 68 SVG presets!)
      if (Array.isArray(copy.tools) && copy.tools.length > 0) {
        window.portfolioTools = copy.tools.slice(0, LIMITS.tools.max).map(nm => {
          const cleanName = String(typeof nm === 'string' ? nm : (nm && nm.name) || '').trim();
          const preset = matchSoftwarePreset(cleanName);
          return {
            badge: cleanName.slice(0, 2).toUpperCase() || 'T',
            name: cleanName,
            badgeClass: 'tech-badge badge-custom',
            presetLogo: preset,
            logoUrl: ''
          };
        }).filter(t => t.name);
        if (window.portfolioTools.length >= LIMITS.tools.min) {
          renderTechGrid();
          filledCount++;
        }
      }

      // 5. Achievements / Stats (4 cards)
      if (Array.isArray(copy.stats) && copy.stats.length >= LIMITS.stats.min) {
        const defaultIcons = ['📦', '🤝', '🔥', '⚡'];
        window.portfolioStats = copy.stats.slice(0, LIMITS.stats.max).map((st, idx) => ({
          icon: st.icon || (window.portfolioStats && window.portfolioStats[idx] && window.portfolioStats[idx].icon) || defaultIcons[idx % defaultIcons.length],
          logoUrl: (window.portfolioStats && window.portfolioStats[idx] && window.portfolioStats[idx].logoUrl) || '',
          value: String(st.value || '').trim().slice(0, 16) || '100%',
          label: String(st.label || '').trim().slice(0, 28) || 'Milestone'
        }));
        renderStatsBar();
        filledCount++;
      }

      // 6. About Me
      if (copy.about && typeof copy.about === 'object') {
        setTextKey('about_heading', copy.about.heading);
        setTextKey('about_bio', copy.about.bio);
      }

      // 7. Career Timeline
      if (Array.isArray(copy.timeline) && copy.timeline.length >= LIMITS.timeline.min) {
        window.portfolioTimeline = copy.timeline.slice(0, LIMITS.timeline.max).map(item => ({
          year: String(item.year || '2026').trim().slice(0, 12),
          title: String(item.title || 'Milestone').trim().slice(0, 40),
          desc: String(item.desc || '').trim().slice(0, 140)
        }));
        renderTimelineItems();
        filledCount++;
      }

      // 8. FAQs
      if (Array.isArray(copy.faqs) && copy.faqs.length >= LIMITS.faqs.min) {
        window.portfolioFaqs = copy.faqs.slice(0, LIMITS.faqs.max).map(item => ({
          q: String(item.q || '').trim().slice(0, 100),
          a: String(item.a || '').trim().slice(0, 220)
        })).filter(x => x.q && x.a);
        if (window.portfolioFaqs.length >= LIMITS.faqs.min) {
          renderFaqAccordion();
          filledCount++;
        }
      }

      // 9. Pricing Packages (3 cards)
      if (Array.isArray(copy.pricing) && copy.pricing.length >= LIMITS.pricingPackages.min) {
        const defaultIcons = ['🤖', '🎨', '✂️'];
        window.portfolioPricingPackages = copy.pricing.slice(0, LIMITS.pricingPackages.max).map((pkg, idx) => ({
          icon: pkg.icon || defaultIcons[idx % defaultIcons.length],
          title: String(pkg.title || `Package ${idx + 1}`).trim().slice(0, 32),
          desc: String(pkg.desc || '').trim().slice(0, 110),
          service: String(pkg.service || (copy.services && copy.services[0] && copy.services[0].title) || 'Video Editing').trim(),
          rows: Array.isArray(pkg.rows) && pkg.rows.length > 0
            ? pkg.rows.slice(0, LIMITS.pricingRows.max).map(r => ({
              label: String(r.label || 'Standard').trim(),
              price: String(r.price || 'Custom Quote').trim(),
              sub: String(r.sub || '').trim()
            }))
            : [{ label: 'Starting From', price: 'Custom Quote', sub: 'Message for exact rate' }]
        }));
        renderPricingGrid();
        filledCount++;
      }

      syncDynamicJsonIntoSettings();
      if (filledCount > 0) pushHistorySnapshot();
      return filledCount;
    };

    const sendAiInterviewMessage = () => {
      stopAiMic();
      const userMsg = aiInput ? aiInput.value.trim() : '';
      if (!userMsg) return;
      if (!hasLiveBackend() || !sessionPassword) {
        setAiStatus('Connect Apps Script backend & unlock first.', true);
        return;
      }

      appendAiMsg(userMsg, 'user');
      aiConversation.push({ role: 'user', text: userMsg });
      if (aiInput) aiInput.value = '';
      if (aiChips) aiChips.style.display = 'none';

      const prevSend = aiSendBtn ? aiSendBtn.innerHTML : 'Send →';
      if (aiSendBtn) {
        aiSendBtn.disabled = true;
        aiSendBtn.innerHTML = '<span class="btn-inline-spinner"></span>...';
      }
      if (aiInput) aiInput.disabled = true;
      setAiStatus('Analyzing your details...');

      const language = (window.portfolioSettings && window.portfolioSettings.site_language) || 'English';
      const abortCtrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timeoutId = abortCtrl ? setTimeout(() => abortCtrl.abort(), 30000) : null;

      fetch(PORTFOLIO_SHEET_CONFIG.adminWebAppUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        signal: abortCtrl ? abortCtrl.signal : undefined,
        body: JSON.stringify({
          action: 'aiInterview',
          password: sessionPassword,
          language,
          collected: aiCollected,
          conversation: aiConversation.slice(-10)
        })
      })
        .then(res => res.text())
        .then(rawText => {
          let data = null;
          try { data = JSON.parse(rawText); } catch (e) {}
          if (!data) {
            setAiStatus('Invalid response from Apps Script. Check deployment.', true);
            return;
          }
          if (data.ok && data.result) {
            const r = data.result;
            if (r.offTopic) {
              appendAiMsg(r.reply || 'Please share details about your freelance work, skills, experience, pricing, or contact info.', 'ai');
              setAiStatus('');
              return;
            }
            if (r.collected && typeof r.collected === 'object') {
              Object.keys(r.collected).forEach(k => {
                const v = r.collected[k];
                if (v !== undefined && v !== null && String(v).trim()) {
                  aiCollected[k] = String(v).trim();
                }
              });
            }
            const doneMap = computeDoneMap(aiCollected);
            const doneCount = Object.values(doneMap).filter(Boolean).length;
            const computedPct = Math.round((doneCount / AI_REQUIRED_PILLS.length) * 100);
            updateAiProgressUI(computedPct, doneMap);

            const replyText = r.reply || (computedPct >= 100
              ? '100% complete! Click "Auto-Fill Entire Site" below to build your full portfolio.'
              : 'Got it! Please share the remaining highlighted details.');
            appendAiMsg(replyText, 'ai');
            aiConversation.push({ role: 'ai', text: replyText });
            setAiStatus(computedPct >= 100 ? 'Ready! Click Auto-Fill Entire Site 🚀' : `${computedPct}% collected — answer the follow-up above.`);
          } else {
            setAiStatus((data && data.error) || 'Update Code.gs with aiInterview handler.', true);
          }
        })
        .catch((err) => {
          setAiStatus(err && err.name === 'AbortError'
            ? 'Timed out after 30s. Please try sending again.'
            : 'Network error calling Apps Script.', true);
        })
        .finally(() => {
          if (timeoutId) clearTimeout(timeoutId);
          if (aiSendBtn) {
            aiSendBtn.disabled = false;
            aiSendBtn.innerHTML = prevSend;
          }
          if (aiInput) {
            aiInput.disabled = false;
            aiInput.focus();
          }
        });
    };

    if (veAiBtn) veAiBtn.addEventListener('click', openAiModal);
    if (closeAiBtn) closeAiBtn.addEventListener('click', closeAiModal);
    if (aiResetBtn) aiResetBtn.addEventListener('click', resetAiInterview);
    if (aiSendBtn) aiSendBtn.addEventListener('click', sendAiInterviewMessage);
    if (aiInput) {
      aiInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendAiInterviewMessage();
        }
      });
      aiInput.addEventListener('focus', () => {
        if (aiChatEl) {
          setTimeout(() => { aiChatEl.scrollTop = aiChatEl.scrollHeight; }, 220);
        }
      });
    }
    if (aiModal) {
      aiModal.addEventListener('click', (e) => {
        if (e.target === aiModal) closeAiModal();
      });
    }
    if (aiChips && aiInput) {
      aiChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.ve-ai-chip');
        if (!chip) return;
        aiInput.value = chip.getAttribute('data-chip') || '';
        aiInput.focus();
      });
    }
    if (aiGenBtn) {
      aiGenBtn.addEventListener('click', () => {
        stopAiMic();
        if (aiProgress < 100) {
          setAiStatus('Please answer the follow-up questions to reach 100%.', true);
          return;
        }
        if (!hasLiveBackend() || !sessionPassword) {
          setAiStatus('Connect Apps Script backend & unlock first.', true);
          return;
        }

        const language = (window.portfolioSettings && window.portfolioSettings.site_language) || 'English';
        const prevHtml = aiGenBtn.innerHTML;
        aiGenBtn.disabled = true;
        aiGenBtn.innerHTML = '<span class="btn-inline-spinner"></span>Building Site...';
        setAiStatus(`Building your complete portfolio in ${language}...`);

        const abortCtrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timeoutId = abortCtrl ? setTimeout(() => abortCtrl.abort(), 45000) : null;

        fetch(PORTFOLIO_SHEET_CONFIG.adminWebAppUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          signal: abortCtrl ? abortCtrl.signal : undefined,
          body: JSON.stringify({
            action: 'aiGenerate',
            password: sessionPassword,
            collected: aiCollected,
            roughText: aiConversation.filter(m => m.role === 'user').map(m => m.text).join(' | '),
            language
          })
        })
          .then(res => res.text())
          .then(rawText => {
            let data = null;
            try { data = JSON.parse(rawText); } catch (e) {}
            if (!data) {
              setAiStatus('Invalid response from Apps Script. Check deployment.', true);
              return;
            }
            if (data.ok && data.copy) {
              const count = applyAiGeneratedCopy(data.copy);
              if (count > 0) {
                closeAiModal();
                setVisualStatus(`Entire website auto-filled! Ctrl+Z to undo or SAVE & PUBLISH 💾`);
                showVisualToast(`🎉 Entire portfolio auto-filled! (Ctrl+Z to undo)`);
              } else {
                setAiStatus('AI returned empty text — try again.', true);
              }
            } else {
              setAiStatus(data.error || 'Could not generate portfolio copy.', true);
            }
          })
          .catch((err) => {
            setAiStatus(err && err.name === 'AbortError'
              ? 'Timed out after 45s. Please try again.'
              : 'Network error calling Apps Script.', true);
          })
          .finally(() => {
            if (timeoutId) clearTimeout(timeoutId);
            aiGenBtn.disabled = aiProgress < 100;
            aiGenBtn.innerHTML = prevHtml;
          });
      });
    }

    // =========================================================================
    // OWNER-ONLY FULL-SITE LANGUAGE TRANSLATOR (GEMINI VIA APPS SCRIPT)
    // Permanently updates editable text (saved to Google Sheet + Ctrl+Z undo)
    // Zero external widget / zero lag for visitors
    // =========================================================================
    const veLangBtn = document.getElementById('ve-open-lang-btn');
    const langModal = document.getElementById('visual-lang-modal');
    const closeLangBtn = document.getElementById('close-visual-lang-btn');
    const siteLangSelect = document.getElementById('ve-site-lang-select');
    const translateSiteBtn = document.getElementById('ve-translate-site-btn');
    const langStatus = document.getElementById('ve-lang-status');

    const SKIP_TRANSLATE_KEYS = new Set([
      'creator_credit',
      'brand_first',
      'brand_last',
      'hero_first_name',
      'hero_last_name',
      'about_name_val',
      'contact_email_val',
      'contact_phone_val',
      'copyright_text',
      'experience_years',
      'subscribers',
      'total_views',
      'stat3_val',
      'client_satisfaction',
      'site_language',
      'site_theme',
      'pricing_locked'
    ]);

    const setLangStatus = (msg, isErr) => {
      if (!langStatus) return;
      langStatus.textContent = msg || '';
      langStatus.classList.toggle('is-error', Boolean(isErr));
    };

    const openLangModal = () => {
      if (!document.body.classList.contains('is-visual-edit-mode') || !langModal) return;
      closeOtherEditPanels('visual-lang-modal');
      if (siteLangSelect && window.portfolioSettings && window.portfolioSettings.site_language) {
        siteLangSelect.value = window.portfolioSettings.site_language;
      }
      setLangStatus('');
      langModal.classList.add('active');
      lockBodyScroll();
    };

    const closeLangModal = () => {
      if (langModal) langModal.classList.remove('active');
      unlockBodyScroll();
    };

    const collectAiUiMap = () => {
      const getText = (id) => (document.getElementById(id)?.textContent || '').trim();
      const chips = Array.from(document.querySelectorAll('#ve-ai-chips .ve-ai-chip')).map(btn => ({
        label: (btn.textContent || '').trim(),
        chip: (btn.getAttribute('data-chip') || '').trim()
      }));
      return {
        eyebrow: getText('ve-ai-eyebrow'),
        title: getText('ve-ai-title'),
        progressLbl: getText('ve-ai-progress-lbl'),
        welcome: getText('ve-ai-welcome-msg'),
        micBtn: getText('ve-ai-mic-btn'),
        sendBtn: getText('ve-ai-send-btn'),
        placeholder: (document.getElementById('ve-ai-input')?.getAttribute('placeholder') || '').trim(),
        chips
      };
    };

    const applyAiUiMap = (aiUi) => {
      if (!aiUi || typeof aiUi !== 'object') return;
      const setT = (id, val) => {
        const el = document.getElementById(id);
        if (el && val) el.textContent = String(val).trim();
      };
      setT('ve-ai-eyebrow', aiUi.eyebrow);
      setT('ve-ai-title', aiUi.title);
      setT('ve-ai-progress-lbl', aiUi.progressLbl);
      setT('ve-ai-welcome-msg', aiUi.welcome);
      setT('ve-ai-mic-btn', aiUi.micBtn);
      setT('ve-ai-send-btn', aiUi.sendBtn);
      const inp = document.getElementById('ve-ai-input');
      if (inp && aiUi.placeholder) inp.setAttribute('placeholder', String(aiUi.placeholder).trim());
      if (Array.isArray(aiUi.chips)) {
        const btns = document.querySelectorAll('#ve-ai-chips .ve-ai-chip');
        aiUi.chips.forEach((c, i) => {
          if (!btns[i] || !c) return;
          if (c.label) btns[i].textContent = String(c.label).trim();
          if (c.chip) btns[i].setAttribute('data-chip', String(c.chip).trim());
        });
      }
      window.portfolioAiUi = aiUi;
      try {
        window.portfolioSettings.ai_ui_json = JSON.stringify(aiUi);
      } catch (e) {}
    };

    const DEMO_PLACEHOLDER_WORDS = new Set(['your', 'brand', 'name', 'your name', 'your brand']);

    const collectSiteUiMap = () => {
      const su = window.portfolioSiteUi || {};
      const selOpt = document.querySelector('#contact-service option[disabled]');
      return {
        pricingTitle: su.pricingTitle || 'PRICING',
        badgeLocked: su.badgeLocked || 'Locked',
        badgeUnlocked: su.badgeUnlocked || 'Unlocked',
        subLocked: su.subLocked || 'Watch 1 sample video to unlock',
        subUnlocked: su.subUnlocked || 'Instant Access',
        counterLocked: su.counterLocked || 'Videos Watched',
        counterUnlocked: su.counterUnlocked || 'Unlocked',
        toastTitle: (document.querySelector('.pricing-toast-hi')?.textContent || 'Watch 1 sample video to unlock pricing!').trim(),
        toastSub: (document.querySelector('.pricing-toast-en')?.textContent || 'Click any project video below to view full rates.').trim(),
        pricingCta: su.pricingCta || (document.querySelector('.pricing-cta-btn')?.textContent || 'Custom Offer & More Info →').trim(),
        phName: (document.getElementById('contact-name')?.getAttribute('placeholder') || 'Enter your name').trim(),
        phSelect: (selOpt?.textContent || 'Select a service').trim(),
        phMsg: (document.getElementById('contact-message')?.getAttribute('placeholder') || 'Type your message here (optional)...').trim(),
        addDropdownOpt: (document.getElementById('ve-add-cs-btn')?.textContent || '+ Add Dropdown Option').trim(),
        editDropdownHdr: (document.querySelector('.ve-cs-header')?.textContent || '✏️ Edit Dropdown Services (Live Mode)').trim()
      };
    };

    const applySiteUiMap = (su) => {
      if (!su || typeof su !== 'object') return;
      window.portfolioSiteUi = su;
      if (typeof window.updatePricingWidgetUI === 'function') window.updatePricingWidgetUI();
      const th = document.querySelector('.pricing-toast-hi');
      const te = document.querySelector('.pricing-toast-en');
      if (th && su.toastTitle) th.textContent = String(su.toastTitle).trim();
      if (te && su.toastSub) te.textContent = String(su.toastSub).trim();
      if (su.pricingCta) {
        document.querySelectorAll('.pricing-cta-btn').forEach(btn => {
          btn.textContent = String(su.pricingCta).trim();
        });
      }
      const nInp = document.getElementById('contact-name');
      const mInp = document.getElementById('contact-message');
      const selOpt = document.querySelector('#contact-service option[disabled]');
      if (nInp && su.phName) nInp.setAttribute('placeholder', String(su.phName).trim());
      if (mInp && su.phMsg) mInp.setAttribute('placeholder', String(su.phMsg).trim());
      if (selOpt && su.phSelect) selOpt.textContent = String(su.phSelect).trim();
      const addCs = document.getElementById('ve-add-cs-btn');
      const csHdr = document.querySelector('.ve-cs-header');
      if (addCs && su.addDropdownOpt) addCs.textContent = String(su.addDropdownOpt).trim();
      if (csHdr && su.editDropdownHdr) csHdr.textContent = String(su.editDropdownHdr).trim();
      try { window.portfolioSettings.site_ui_json = JSON.stringify(su); } catch (e) {}
    };

    const collectEditorUiMap = () => {
      const txt = (sel) => (document.querySelector(sel)?.textContent || '').trim();
      const ph = (sel) => (document.querySelector(sel)?.getAttribute('placeholder') || '').trim();
      const vFields = document.querySelectorAll('#admin-tab-videos .admin-field');
      const vLbl = (i) => {
        const lbl = vFields[i]?.querySelector('label');
        if (!lbl) return '';
        const first = lbl.firstChild;
        return (first && first.nodeType === 3 ? first.textContent : lbl.textContent || '').trim();
      };
      const vmHeads = document.querySelectorAll('#visual-media-modal .admin-box-title');
      const vmTitle = (i) => {
        const h = vmHeads[i];
        if (!h) return '';
        const first = h.firstChild;
        return (first && first.nodeType === 3 ? first.textContent : h.textContent || '').trim();
      };
      const eu = window.portfolioEditorUi || {};
      return {
        liveLabel: txt('.visual-toolbar-brand > span:nth-child(2)'),
        statusDefault: txt('#visual-edit-status-pill'),
        btnAi: txt('#ve-open-ai-btn'),
        btnVideos: txt('#ve-open-videos-btn'),
        btnMedia: txt('#ve-open-media-btn'),
        btnTheme: txt('#ve-open-theme-btn'),
        btnLang: txt('#ve-open-lang-btn'),
        btnCv: txt('#ve-open-cv-btn'),
        btnReset: txt('#ve-reset-saved-btn'),
        btnSave: txt('#ve-save-publish-btn'),
        btnExit: txt('#ve-exit-btn'),
        lockLabel: eu.lockLabel || 'Pricing Lock',
        themeTitle: txt('#visual-theme-picker .vip-header span'),
        langTag: txt('#visual-lang-modal .section-tag'),
        langTitle: txt('#visual-lang-modal .modal-title'),
        langSelectLbl: (document.querySelector('#visual-lang-modal label[for="ve-site-lang-select"]')?.firstChild?.textContent || 'Select Language').trim(),
        langSelectHint: txt('#visual-lang-modal .ve-size-hint'),
        langBtn: txt('#ve-translate-site-btn'),
        langNote: txt('#visual-lang-modal .ve-lang-note'),
        mediaTag: txt('#visual-media-modal .section-tag'),
        mediaTitle: txt('#visual-media-modal .modal-title'),
        mediaApply: txt('#vm-apply-btn'),
        mediaAddSocial: txt('#vm-add-social-btn'),
        mediaHeroH: vmTitle(0),
        mediaSocialH: vmTitle(1),
        mediaToolsH: vmTitle(2),
        mediaSvcH: vmTitle(3),
        mediaStatsH: vmTitle(4),
        videosTag: txt('#admin-dev-modal .section-tag'),
        videosTitle: txt('#admin-dev-modal .modal-title'),
        videosBadge: txt('#admin-mode-badge'),
        videosTab: (document.querySelector('.admin-tab-btn')?.firstChild?.textContent || '🎬 Videos Manager (').replace(/\($/, '').trim(),
        videosFormTitle: txt('#admin-video-form-title'),
        videosListTitle: txt('#admin-tab-videos .admin-card-box:last-child .admin-box-title'),
        videosAdd: txt('#admin-add-video-btn'),
        videosCancel: txt('#admin-cancel-edit-btn'),
        videosSave: txt('#admin-save-all-btn'),
        lblYt: vLbl(0),
        lblTitle: vLbl(1),
        lblTitleHint: vFields[1]?.querySelector('.ve-size-hint')?.textContent?.trim() || 'Blank = Auto',
        lblPlacement: vLbl(2),
        lblBadge: vLbl(3),
        lblThumb: vLbl(4),
        lblCats: vLbl(5),
        lblDesc: vLbl(6),
        lblTags: vLbl(7),
        phTitle: ph('#admin-new-title'),
        phBadge: ph('#admin-new-badge'),
        phThumb: ph('#admin-new-thumb'),
        phDesc: ph('#admin-new-desc'),
        phTags: ph('#admin-new-tags'),
        btnUpload: (document.querySelector('#admin-tab-videos .ve-upload-btn')?.textContent || '📤 Upload').trim(),
        optAllOnly: eu.optAllOnly || 'All Only',
        optCarousel: eu.optCarousel || 'Carousel + All',
        optHero: eu.optHero || 'Hero Showreel',
        rowEdit: eu.rowEdit || '✏️ Edit',
        rowDelete: eu.rowDelete || 'Delete',
        cvTag: txt('#visual-cv-modal .section-tag'),
        cvTitle: txt('#visual-cv-modal .modal-title'),
        cvPdf: txt('#cv-download-pdf-btn'),
        cvDocx: txt('#cv-download-docx-btn'),
        cvHint: txt('#visual-cv-modal .cv-export-hint'),
        cvPreviewLbl: txt('#visual-cv-modal .cv-preview-label'),
        cvDetailsH: txt('#visual-cv-modal .cv-controls-panel .admin-card-box:first-child .admin-box-title'),
        cvSectionsH: txt('#visual-cv-modal .cv-controls-panel .admin-card-box:nth-child(2) .admin-box-title')
      };
    };

    const applyEditorUiMap = (eu) => {
      if (!eu || typeof eu !== 'object') return;
      const setS = (sel, val) => {
        const el = document.querySelector(sel);
        if (el && val) el.textContent = String(val).trim();
      };
      const setPh = (sel, val) => {
        const el = document.querySelector(sel);
        if (el && val) el.setAttribute('placeholder', String(val).trim());
      };
      setS('.visual-toolbar-brand > span:nth-child(2)', eu.liveLabel);
      setS('#visual-edit-status-pill', eu.statusDefault);
      setS('#ve-open-ai-btn', eu.btnAi);
      setS('#ve-open-videos-btn', eu.btnVideos);
      setS('#ve-open-media-btn', eu.btnMedia);
      setS('#ve-open-theme-btn', eu.btnTheme);
      setS('#ve-open-lang-btn', eu.btnLang);
      setS('#ve-open-cv-btn', eu.btnCv);
      setS('#ve-reset-saved-btn', eu.btnReset);
      setS('#ve-save-publish-btn', eu.btnSave);
      setS('#ve-exit-btn', eu.btnExit);
      setS('#visual-theme-picker .vip-header span', eu.themeTitle);
      setS('#visual-lang-modal .section-tag', eu.langTag);
      setS('#visual-lang-modal .modal-title', eu.langTitle);
      const langLbl = document.querySelector('#visual-lang-modal label[for="ve-site-lang-select"]');
      if (langLbl && eu.langSelectLbl && langLbl.firstChild) langLbl.firstChild.textContent = `${String(eu.langSelectLbl).trim()} `;
      setS('#visual-lang-modal .ve-size-hint', eu.langSelectHint);
      setS('#ve-translate-site-btn', eu.langBtn);
      setS('#visual-lang-modal .ve-lang-note', eu.langNote);
      setS('#visual-media-modal .section-tag', eu.mediaTag);
      setS('#visual-media-modal .modal-title', eu.mediaTitle);
      setS('#vm-apply-btn', eu.mediaApply);
      setS('#vm-add-social-btn', eu.mediaAddSocial);
      const vmHeads = document.querySelectorAll('#visual-media-modal .admin-box-title');
      const setFirstText = (el, val) => {
        if (!el || !val) return;
        const first = el.firstChild;
        if (first && first.nodeType === 3) first.textContent = `${String(val).trim()} `;
        else el.textContent = String(val).trim();
      };
      setFirstText(vmHeads[0], eu.mediaHeroH);
      setFirstText(vmHeads[1], eu.mediaSocialH);
      setFirstText(vmHeads[2], eu.mediaToolsH);
      setFirstText(vmHeads[3], eu.mediaSvcH);
      setFirstText(vmHeads[4], eu.mediaStatsH);
      setS('#admin-dev-modal .section-tag', eu.videosTag);
      setS('#admin-dev-modal .modal-title', eu.videosTitle);
      setS('#admin-mode-badge', eu.videosBadge);
      const tabBtn = document.querySelector('.admin-tab-btn');
      if (tabBtn && eu.videosTab && tabBtn.firstChild) tabBtn.firstChild.textContent = `${String(eu.videosTab).trim()} (`;
      setS('#admin-video-form-title', eu.videosFormTitle);
      setS('#admin-tab-videos .admin-card-box:last-child .admin-box-title', eu.videosListTitle);
      setS('#admin-add-video-btn', eu.videosAdd);
      setS('#admin-cancel-edit-btn', eu.videosCancel);
      setS('#admin-save-all-btn', eu.videosSave);
      const vFields = document.querySelectorAll('#admin-tab-videos .admin-field');
      const setLbl = (i, val) => {
        const lbl = vFields[i]?.querySelector('label');
        if (!lbl || !val) return;
        const first = lbl.firstChild;
        if (first && first.nodeType === 3) first.textContent = `${String(val).trim()} `;
      };
      setLbl(0, eu.lblYt);
      setLbl(1, eu.lblTitle);
      if (vFields[1]?.querySelector('.ve-size-hint') && eu.lblTitleHint) {
        vFields[1].querySelector('.ve-size-hint').textContent = String(eu.lblTitleHint).trim();
      }
      setLbl(2, eu.lblPlacement);
      setLbl(3, eu.lblBadge);
      setLbl(4, eu.lblThumb);
      setLbl(5, eu.lblCats);
      setLbl(6, eu.lblDesc);
      setLbl(7, eu.lblTags);
      setPh('#admin-new-title', eu.phTitle);
      setPh('#admin-new-badge', eu.phBadge);
      setPh('#admin-new-thumb', eu.phThumb);
      setPh('#admin-new-desc', eu.phDesc);
      setPh('#admin-new-tags', eu.phTags);
      if (eu.btnUpload) {
        document.querySelectorAll('#admin-tab-videos .ve-upload-btn').forEach(b => { b.textContent = String(eu.btnUpload).trim(); });
      }
      const pSel = document.getElementById('admin-new-placement');
      if (pSel && pSel.options.length >= 3) {
        if (eu.optAllOnly) pSel.options[0].textContent = String(eu.optAllOnly).trim();
        if (eu.optCarousel) pSel.options[1].textContent = String(eu.optCarousel).trim();
        if (eu.optHero) pSel.options[2].textContent = String(eu.optHero).trim();
      }
      setS('#visual-cv-modal .section-tag', eu.cvTag);
      setS('#visual-cv-modal .modal-title', eu.cvTitle);
      setS('#cv-download-pdf-btn', eu.cvPdf);
      setS('#cv-download-docx-btn', eu.cvDocx);
      setS('#visual-cv-modal .cv-export-hint', eu.cvHint);
      setS('#visual-cv-modal .cv-preview-label', eu.cvPreviewLbl);
      setS('#visual-cv-modal .cv-controls-panel .admin-card-box:first-child .admin-box-title', eu.cvDetailsH);
      setS('#visual-cv-modal .cv-controls-panel .admin-card-box:nth-child(2) .admin-box-title', eu.cvSectionsH);
      if (eu.lockLabel && veToggleLockBtn && veToggleLockBtn.firstChild && veToggleLockBtn.firstChild.nodeType === 3) {
        const isOff = window.pricingLockRequired === false;
        veToggleLockBtn.firstChild.textContent = `${isOff ? '🔓' : '🔒'} ${String(eu.lockLabel).trim()}: `;
      }
      window.portfolioEditorUi = eu;
      if (typeof renderAdminVideosList === 'function' && Array.isArray(draftProjects) && draftProjects.length > 0) {
        renderAdminVideosList();
      }
      try { window.portfolioSettings.editor_ui_json = JSON.stringify(eu); } catch (e) {}
    };

    const collectTranslatablePayload = () => {
      const settingsMap = {};
      document.querySelectorAll('[data-setting]').forEach(el => {
        if (el.closest('#admin-dev-modal') || el.closest('#visual-media-modal') || el.closest('#visual-cv-modal') || el.closest('#visual-ai-modal') || el.closest('#visual-lang-modal')) return;
        const k = el.getAttribute('data-setting');
        if (!k || k.startsWith('dyn_') || k.endsWith('_json') || k.endsWith('_price') || /^tech\d+_/.test(k) || LOCKED_KEYS.has(k)) return;
        if (k === 'contact_email_val' || k === 'contact_phone_val' || k === 'experience_years' || k === 'subscribers' || k === 'total_views' || k === 'stat3_val' || k === 'client_satisfaction' || k === 'site_language' || k === 'site_theme' || k === 'pricing_locked') return;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt) return;
        // Translate brand/hero/about name ONLY if still a generic demo placeholder!
        if (['brand_first', 'brand_last', 'hero_first_name', 'hero_last_name', 'about_name_val'].includes(k)) {
          if (!DEMO_PLACEHOLDER_WORDS.has(txt.toLowerCase())) return;
        }
        if (!settingsMap[k]) settingsMap[k] = txt;
      });

      return {
        settings: settingsMap,
        services: (window.portfolioServices || []).map(s => ({ title: s.title || '', desc: s.desc || '' })),
        statsLabels: (window.portfolioStats || []).map(s => s.label || ''),
        categories: (window.portfolioCategories || []).map(c => c.label || ''),
        faqs: (window.portfolioFaqs || []).map(f => ({ q: f.q || '', a: f.a || '' })),
        timeline: (window.portfolioTimeline || []).map(t => ({ title: t.title || '', desc: t.desc || '' })),
        pricing: (window.portfolioPricingPackages || []).map(p => ({
          title: p.title || '',
          desc: p.desc || '',
          rows: (p.rows || []).map(r => ({ label: r.label || '', sub: r.sub || '' }))
        })),
        contactServices: Array.isArray(window.portfolioContactServices) ? window.portfolioContactServices.slice() : [],
        toolsNames: (window.portfolioTools || []).map(t => t.name || ''),
        projects: (window.projectsData || []).map(p => ({
          title: p.title || '',
          category: p.category || '',
          description: p.description || '',
          tags: Array.isArray(p.tags) ? p.tags.slice() : []
        })),
        aiUi: collectAiUiMap(),
        siteUi: collectSiteUiMap(),
        editorUi: collectEditorUiMap()
      };
    };

    const applyTranslatedPayload = (tr, targetLang) => {
      if (!tr || typeof tr !== 'object') return;
      if (tr.settings && typeof tr.settings === 'object') {
        Object.keys(tr.settings).forEach(k => {
          if (LOCKED_KEYS.has(k) || k === 'contact_email_val' || k === 'contact_phone_val' || k === 'site_language' || k === 'site_theme' || k === 'pricing_locked') return;
          const val = String(tr.settings[k] || '').trim();
          if (!val) return;
          window.portfolioSettings[k] = val;
          document.querySelectorAll(`[data-setting="${k}"]`).forEach(el => {
            el.textContent = val;
          });
        });
      }
      if (Array.isArray(tr.services) && window.portfolioServices) {
        tr.services.forEach((s, i) => {
          if (!window.portfolioServices[i]) return;
          if (s && s.title) window.portfolioServices[i].title = String(s.title).trim();
          if (s && s.desc) window.portfolioServices[i].desc = String(s.desc).trim();
        });
        renderServicesGrid();
      }
      if (Array.isArray(tr.statsLabels) && window.portfolioStats) {
        tr.statsLabels.forEach((lbl, i) => {
          if (window.portfolioStats[i] && lbl) window.portfolioStats[i].label = String(lbl).trim();
        });
        renderStatsBar();
      }
      if (Array.isArray(tr.categories) && window.portfolioCategories) {
        tr.categories.forEach((lbl, i) => {
          if (window.portfolioCategories[i] && lbl) window.portfolioCategories[i].label = String(lbl).trim();
        });
        renderFilterTabsAndVideoCheckboxes();
      }
      if (Array.isArray(tr.faqs) && window.portfolioFaqs) {
        tr.faqs.forEach((f, i) => {
          if (!window.portfolioFaqs[i]) return;
          if (f && f.q) window.portfolioFaqs[i].q = String(f.q).trim();
          if (f && f.a) window.portfolioFaqs[i].a = String(f.a).trim();
        });
        renderFaqAccordion();
      }
      if (Array.isArray(tr.timeline) && window.portfolioTimeline) {
        tr.timeline.forEach((t, i) => {
          if (!window.portfolioTimeline[i]) return;
          if (t && t.title) window.portfolioTimeline[i].title = String(t.title).trim();
          if (t && t.desc) window.portfolioTimeline[i].desc = String(t.desc).trim();
        });
        renderTimelineItems();
      }
      if (Array.isArray(tr.pricing) && window.portfolioPricingPackages) {
        tr.pricing.forEach((p, i) => {
          const dest = window.portfolioPricingPackages[i];
          if (!dest || !p) return;
          if (p.title) dest.title = String(p.title).trim();
          if (p.desc) dest.desc = String(p.desc).trim();
          if (Array.isArray(p.rows) && Array.isArray(dest.rows)) {
            p.rows.forEach((r, rIdx) => {
              if (!dest.rows[rIdx] || !r) return;
              if (r.label) dest.rows[rIdx].label = String(r.label).trim();
              if (r.sub) dest.rows[rIdx].sub = String(r.sub).trim();
            });
          }
        });
        renderPricingGrid();
      }
      if (Array.isArray(tr.contactServices) && tr.contactServices.length > 0) {
        window.portfolioContactServices = tr.contactServices.map(s => String(s || '').trim()).filter(Boolean);
        renderContactServicesSelectAndEditor();
      }
      if (Array.isArray(tr.toolsNames) && window.portfolioTools) {
        tr.toolsNames.forEach((nm, i) => {
          if (window.portfolioTools[i] && nm) window.portfolioTools[i].name = String(nm).trim();
        });
        renderTechGrid();
      }
      if (Array.isArray(tr.projects) && Array.isArray(window.projectsData)) {
        tr.projects.forEach((tp, i) => {
          const dest = window.projectsData[i];
          if (!dest || !tp) return;
          if (tp.title) dest.title = String(tp.title).trim();
          if (tp.category) dest.category = String(tp.category).trim();
          if (tp.description) dest.description = String(tp.description).trim();
          if (Array.isArray(tp.tags) && tp.tags.length > 0) {
            dest.tags = tp.tags.map(tg => String(tg || '').trim()).filter(Boolean);
          }
        });
        renderAllProjects(window.projectsData);
        if (modal && modal.classList.contains('active') && dashboardView && dashboardView.style.display !== 'none') {
          draftProjects = deepClone(window.projectsData);
          if (typeof renderAdminVideosList === 'function') renderAdminVideosList();
        }
      }
      if (tr.aiUi && typeof tr.aiUi === 'object') {
        applyAiUiMap(tr.aiUi);
      }
      if (tr.siteUi && typeof tr.siteUi === 'object') {
        applySiteUiMap(tr.siteUi);
      }
      if (tr.editorUi && typeof tr.editorUi === 'object') {
        applyEditorUiMap(tr.editorUi);
      }

      window.portfolioSettings.site_language = targetLang;
      syncDynamicJsonIntoSettings();
      pushHistorySnapshot();
    };

    if (veLangBtn) veLangBtn.addEventListener('click', openLangModal);
    window.applyAiUiMap = applyAiUiMap;
    window.applySiteUiMap = applySiteUiMap;
    window.applyEditorUiMap = applyEditorUiMap;
    if (window.portfolioSettings && window.portfolioSettings.ai_ui_json) {
      try { applyAiUiMap(JSON.parse(window.portfolioSettings.ai_ui_json)); } catch (e) {}
    }
    if (window.portfolioSettings && window.portfolioSettings.site_ui_json) {
      try { applySiteUiMap(JSON.parse(window.portfolioSettings.site_ui_json)); } catch (e) {}
    }
    if (window.portfolioSettings && window.portfolioSettings.editor_ui_json) {
      try { applyEditorUiMap(JSON.parse(window.portfolioSettings.editor_ui_json)); } catch (e) {}
    }
    if (closeLangBtn) closeLangBtn.addEventListener('click', closeLangModal);
    if (langModal) {
      langModal.addEventListener('click', (e) => {
        if (e.target === langModal) closeLangModal();
      });
    }
    if (translateSiteBtn) {
      translateSiteBtn.addEventListener('click', () => {
        if (!hasLiveBackend() || !sessionPassword) {
          setLangStatus('Connect Apps Script backend & unlock first.', true);
          return;
        }
        const targetLang = (siteLangSelect && siteLangSelect.value) || 'English';
        const payload = collectTranslatablePayload();
        const prevHtml = translateSiteBtn.innerHTML;
        translateSiteBtn.disabled = true;
        translateSiteBtn.innerHTML = '<span class="btn-inline-spinner"></span>Translating...';
        setLangStatus(`Translating entire website into ${targetLang}...`);

        fetch(PORTFOLIO_SHEET_CONFIG.adminWebAppUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'translateSite',
            password: sessionPassword,
            targetLang,
            payload
          })
        })
          .then(res => res.json())
          .then(data => {
            if (data && data.ok && data.translated) {
              applyTranslatedPayload(data.translated, targetLang);
              closeLangModal();
              setVisualStatus(`Website translated to ${targetLang} — click SAVE & PUBLISH 💾`);
              showVisualToast(`🌐 Translated to ${targetLang}! (Ctrl+Z to undo)`);
            } else {
              setLangStatus((data && data.error) || 'Add translateSite block in Apps Script Code.gs.', true);
            }
          })
          .catch(() => {
            setLangStatus('Network error calling Apps Script.', true);
          })
          .finally(() => {
            translateSiteBtn.disabled = false;
            translateSiteBtn.innerHTML = prevHtml;
          });
      });
    }

    if (veToggleLockBtn) {
      veToggleLockBtn.addEventListener('click', () => {
        const nextLocked = window.pricingLockRequired === false ? 'Yes' : 'No';
        applyPortfolioSettings({ pricing_locked: nextLocked });
        pushHistorySnapshot();
        setVisualStatus(nextLocked === 'Yes'
          ? 'Pricing Lock: ON (watch 1 video to unlock) — click SAVE & PUBLISH 💾'
          : 'Pricing Lock: OFF (direct access) — click SAVE & PUBLISH 💾');
      });
    }

    if (veSaveBtn) {
      veSaveBtn.addEventListener('click', () => {
        if (mediaModal && mediaModal.classList.contains('active')) {
          applyVisualMediaChanges(true);
        }
        if (modal && modal.classList.contains('active') && sessionPassword && dashboardView && dashboardView.style.display !== 'none' && Array.isArray(draftProjects)) {
          window.projectsData = draftProjects.map(item => Object.assign({}, item));
          renderAllProjects(window.projectsData);
        }
        const currentSettings = collectAllVisualSettings();
        const currentProjects = (window.projectsData || defaultProjectsData).map(item => Object.assign({}, item));
        publishPortfolioChanges(currentProjects, currentSettings, (msg, isErr) => {
          setVisualStatus(msg, isErr);
        });
      });
    }

    if (veExitBtn) veExitBtn.addEventListener('click', exitVisualEditMode);
    if (cancelEditBtn) cancelEditBtn.addEventListener('click', resetVideoForm);

    if (copyrightTrigger) {
      let tapCount = 0;
      let tapTimer = null;
      copyrightTrigger.addEventListener('click', () => {
        if (document.body.classList.contains('is-visual-edit-mode')) return;
        tapCount++;
        clearTimeout(tapTimer);
        if (tapCount >= 5) {
          tapCount = 0;
          openAdminModal(false);
        } else {
          tapTimer = setTimeout(() => { tapCount = 0; }, 1500);
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        openAdminModal(false);
      }
    });

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const entered = passInput ? passInput.value.trim() : '';
      if (!entered) return;
      if (loginError) loginError.textContent = '';

      if (!hasLiveBackend()) {
        if (entered === 'demo1234') {
          sessionPassword = entered;
          enterVisualEditMode();
        } else if (loginError) {
          loginError.textContent = 'Wrong prototype password (use demo1234).';
        }
        return;
      }

      const unlockBtn = document.getElementById('admin-unlock-btn');
      const prevBtnHtml = unlockBtn ? unlockBtn.innerHTML : 'UNLOCK DEVELOPER MODE 🚀';
      if (unlockBtn) {
        unlockBtn.disabled = true;
        unlockBtn.innerHTML = '<span class="btn-inline-spinner"></span>Verifying password...';
      }
      if (passInput) passInput.disabled = true;
      if (loginError) {
        loginError.className = 'admin-login-status';
        loginError.textContent = 'Checking password, please wait...';
      }

      fetch(PORTFOLIO_SHEET_CONFIG.adminWebAppUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'verify', password: entered })
      })
        .then(res => res.json())
        .then(data => {
          if (data && data.ok) {
            if (loginError) {
              loginError.className = 'admin-login-status';
              loginError.textContent = 'Unlocked! Loading Live Edit Mode...';
            }
            sessionPassword = entered;
            enterVisualEditMode();
          } else if (loginError) {
            loginError.className = 'admin-error-msg';
            loginError.textContent = (data && data.error) || 'Incorrect password.';
          }
        })
        .catch(() => {
          if (loginError) {
            loginError.className = 'admin-error-msg';
            loginError.textContent = 'Could not connect to Apps Script backend.';
          }
        })
        .finally(() => {
          if (unlockBtn) {
            unlockBtn.disabled = false;
            unlockBtn.innerHTML = prevBtnHtml;
          }
          if (passInput) {
            passInput.disabled = false;
            if (!sessionPassword) passInput.focus();
          }
        });
    });

    if (addVideoBtn) {
      addVideoBtn.addEventListener('click', () => {
        const ytInput = document.getElementById('admin-new-yt');
        const titleInput = document.getElementById('admin-new-title');
        const placementSel = document.getElementById('admin-new-placement');
        const badgeInput = document.getElementById('admin-new-badge');
        const thumbInput = document.getElementById('admin-new-thumb');
        const descInput = document.getElementById('admin-new-desc');
        const tagsInput = document.getElementById('admin-new-tags');

        const { youtubeId, isShortsUrl } = extractYouTubeInfo(ytInput ? ytInput.value : '');
        if (!youtubeId) {
          if (saveStatus) {
            saveStatus.textContent = 'Please paste a valid YouTube or Shorts link first.';
            saveStatus.classList.add('is-error');
          }
          return;
        }

        const checkedCats = Array.from(document.querySelectorAll('#admin-new-categories input:checked')).map(c => c.value);
        const rawCats = checkedCats.join(', ');
        const rawBadge = badgeInput ? badgeInput.value.trim() : '';
        const rawTags = tagsInput ? tagsInput.value.trim() : '';
        const rawTitle = titleInput ? titleInput.value.trim() : '';
        const rawDesc = descInput ? descInput.value.trim() : '';
        const rawThumb = thumbInput ? thumbInput.value.trim() : '';
        const placement = placementSel ? placementSel.value : 'All Only';

        const categorySlug = normalizeCategorySlugs(rawCats, rawTags, rawBadge);
        const category = inferBadgeLabel(rawBadge, categorySlug);
        const prevItem = editingVideoIdx !== null ? draftProjects[editingVideoIdx] : null;
        const isVertical = prevItem ? (prevItem.youtubeId === youtubeId ? prevItem.isVertical : Boolean(isShortsUrl && !rawThumb)) : Boolean(isShortsUrl && !rawThumb);
        const tags = rawTags ? rawTags.split(',').map(t => t.trim()).filter(Boolean) : categorySlug.split(' ').map(s => s.toUpperCase());

        if (placement === 'Hero Showreel') {
          draftProjects.forEach((p, idx) => {
            if (idx !== editingVideoIdx) p.isShowreel = false;
          });
        }

        const nextItem = {
          id: prevItem ? prevItem.id : draftProjects.length + 1,
          title: rawTitle || 'Featured Video Project',
          category,
          categorySlug,
          description: rawDesc || 'High-impact video production tailored for audience retention and brand conversion.',
          youtubeId,
          thumbnail: rawThumb,
          isVertical,
          isShowreel: placement === 'Hero Showreel',
          showInCarousel: placement === 'Carousel + All',
          tags,
          needsTitleLookup: !rawTitle,
          needsDescLookup: !rawDesc
        };

        enrichMissingYouTubeMetadata([nextItem]).then(() => {
          if (editingVideoIdx !== null) {
            draftProjects[editingVideoIdx] = nextItem;
            if (saveStatus) {
              saveStatus.textContent = `Updated "${nextItem.title}" — click SAVE & PUBLISH 💾`;
              saveStatus.classList.remove('is-error');
            }
          } else {
            draftProjects.push(nextItem);
            if (saveStatus) {
              saveStatus.textContent = `Added "${nextItem.title}" to list — click SAVE & PUBLISH 💾`;
              saveStatus.classList.remove('is-error');
            }
          }
          resetVideoForm();
          renderAdminVideosList();
        });
      });
    }

    if (saveAllBtn) {
      saveAllBtn.addEventListener('click', () => {
        const latestSettings = collectAllVisualSettings();
        publishPortfolioChanges(draftProjects, latestSettings, (msg, isErr) => {
          if (saveStatus) {
            saveStatus.textContent = msg;
            saveStatus.classList.toggle('is-error', Boolean(isErr));
          }
          setVisualStatus(msg, isErr);
        });
      });
    }
  }

  // =========================================================================
  // ONE-TIME SMOOTH SCROLL REVEAL & NUMBER COUNT-UP ENGINE
  // GPU-only (transform + opacity), runs once per element, zero ongoing load
  // =========================================================================
  function initScrollRevealAndCounters() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    function markRevealed(el) {
      if (!el || el.classList.contains('is-revealed')) return;
      el.classList.add('is-revealed');
      // Clean transition after animation ends so hover transitions work normally
      const delayMs = parseInt(el.style.getPropertyValue('--reveal-delay') || '0', 10) || 0;
      setTimeout(() => {
        el.classList.add('reveal-done');
        el.style.removeProperty('--reveal-delay');
      }, 960 + delayMs);
    }

    function tagReveal(el, dirClass, delayMs, soft) {
      if (!el || el.dataset.revealTagged) return;
      el.dataset.revealTagged = '1';
      el.classList.add(soft ? 'reveal-soft' : 'reveal-item', dirClass || 'reveal-up');
      if (delayMs > 0) {
        el.style.setProperty('--reveal-delay', `${delayMs}ms`);
      }
    }

    // 1. Bespoke Video-Editor Hero Opening Choreography (cinematic slow eased pacing, 0% ongoing GPU load)
    const heroChoreo = [
      { el: document.querySelector('.greeting-badge'), base: 'hero-anim', fx: 'hero-fx-badge', delay: 0, dur: 700 },
      { el: document.querySelector('.hero-name'), base: 'hero-anim-type', fx: 'hero-fx-name', delay: 140, dur: 1150 },
      { el: document.querySelector('.hero-role-bar'), base: 'hero-anim-type', fx: 'hero-fx-type', delay: 620, dur: 1100 },
      { el: document.querySelector('.hero-subrole-badge'), base: 'hero-anim', fx: 'hero-fx-lower', delay: 760, dur: 800 },
      { el: document.querySelector('.hero-tagline'), base: 'hero-anim', fx: 'hero-fx-lower', delay: 920, dur: 760 },
      { el: document.querySelector('.hero-subtext'), base: 'hero-anim', fx: 'hero-fx-lower', delay: 1060, dur: 760 },
      { el: document.querySelector('#hero-view-work-btn'), base: 'hero-anim', fx: 'hero-fx-left', delay: 1180, dur: 740 },
      { el: document.querySelector('#open-faq-btn'), base: 'hero-anim', fx: 'hero-fx-right', delay: 1260, dur: 740 },
      { el: document.querySelector('#open-experience-modal-btn'), base: 'hero-anim', fx: 'hero-fx-stamp', delay: 1340, dur: 800 },
      { el: document.querySelector('#hero-gig-showcase'), base: 'hero-anim-soft', fx: 'hero-fx-monitor', delay: 540, dur: 1020 }
    ];

    // Add sequential pop-in for each social icon inside the social bar
    document.querySelectorAll('.social-bar .social-label').forEach(el => {
      heroChoreo.push({ el, base: 'hero-anim', fx: 'hero-fx-lower', delay: 1440, dur: 680 });
    });
    document.querySelectorAll('.social-bar .social-link').forEach((el, i) => {
      heroChoreo.push({ el, base: 'hero-anim', fx: 'hero-fx-social', delay: 1520 + i * 95, dur: 660 });
    });

    const heroItems = [];
    heroChoreo.forEach(({ el, base, fx, delay, dur }) => {
      if (!el || el.dataset.revealTagged) return;
      el.dataset.revealTagged = '1';
      el.classList.add(base, fx);
      el.style.setProperty('--hero-delay', `${delay}ms`);
      el.style.setProperty('--hero-dur', `${dur}ms`);
      heroItems.push({ el, endMs: delay + dur + 80 });
    });

    function runHeroEntrance() {
      requestAnimationFrame(() => {
        heroItems.forEach(({ el, endMs }) => {
          el.classList.add('is-playing');
          // Clean animation classes once finished so ongoing GPU load = 0% & hover styles work cleanly
          setTimeout(() => {
            el.classList.add('reveal-done');
            el.classList.remove('is-playing');
            el.style.removeProperty('--hero-delay');
            el.style.removeProperty('--hero-dur');
          }, endMs);
        });
      });
    }

    // Start hero entrance right when preloader fades out (or max 900ms failsafe)
    let heroTriggered = false;
    const triggerHeroOnce = () => {
      if (heroTriggered) return;
      heroTriggered = true;
      runHeroEntrance();
    };
    const runAfterPreloader = [];
    const preloaderEl = document.getElementById('preloader');
    if (!preloaderEl || preloaderEl.classList.contains('loaded')) {
      setTimeout(() => {
        triggerHeroOnce();
        runAfterPreloader.forEach(fn => fn());
      }, 60);
    } else {
      const pObserver = new MutationObserver(() => {
        if (preloaderEl.classList.contains('loaded')) {
          pObserver.disconnect();
          setTimeout(() => {
            triggerHeroOnce();
            runAfterPreloader.forEach(fn => fn());
          }, 120);
        }
      });
      pObserver.observe(preloaderEl, { attributes: true, attributeFilter: ['class'] });
      setTimeout(() => {
        pObserver.disconnect();
        triggerHeroOnce();
        runAfterPreloader.forEach(fn => fn());
      }, isMobile ? 550 : 950);
    }

    // 2. Smooth One-Time Number Count-Up (works with 50K+, 10M+, 3+, 100%, decimals, etc.)
    function animateStatCounter(el) {
      if (!el || el.dataset.counted || document.body.classList.contains('is-visual-edit-mode')) return;
      const originalText = (el.textContent || '').trim();
      const match = originalText.match(/^([^\d\-]*)(\d+(?:\.\d+)?)(.*)$/);
      if (!match) return;

      el.dataset.counted = '1';
      const prefix = match[1];
      const targetNum = parseFloat(match[2]);
      const suffix = match[3];
      const decimals = (match[2].split('.')[1] || '').length;
      const duration = 1100;
      const startTime = performance.now();

      function step(now) {
        if (document.body.classList.contains('is-visual-edit-mode')) {
          el.textContent = originalText;
          return;
        }
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = targetNum * eased;
        const formatted = decimals > 0 ? current.toFixed(decimals) : Math.round(current).toString();
        el.textContent = `${prefix}${formatted}${suffix}`;
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = originalText;
        }
      }
      requestAnimationFrame(step);
    }

    // 3. Scroll-Triggered One-Time Section & Card Reveals (Noxfolio-style, carousel untouched!)
    let revealObserver = null;

    function observeEl(el) {
      if (!el || el.classList.contains('is-revealed')) return;
      if (revealObserver) {
        revealObserver.observe(el);
      } else {
        markRevealed(el);
        el.querySelectorAll('.stat-val').forEach(animateStatCounter);
      }
    }

    if ('IntersectionObserver' in window && !isLowEnd) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          revealObserver.unobserve(el);
          markRevealed(el);
          if (el.classList.contains('stat-item')) {
            const valEl = el.querySelector('.stat-val');
            if (valEl) animateStatCounter(valEl);
          }
        });
      }, { threshold: 0.01, rootMargin: '120px 0px 120px 0px' });
    }

    let initialRevealBootDone = false;

    function collectAndObserveTargets(instantReveal) {
      const forceShowNow = Boolean(instantReveal || initialRevealBootDone || isLowEnd);
      const applyReveal = (el, dirClass, delayMs) => {
        if (!el) return;
        if (forceShowNow) {
          el.dataset.revealTagged = '1';
          el.classList.add('is-revealed', 'reveal-done');
          if (el.classList.contains('stat-item')) {
            const valEl = el.querySelector('.stat-val');
            if (valEl && !isLowEnd) animateStatCounter(valEl);
          }
          return;
        }
        tagReveal(el, dirClass, delayMs);
        observeEl(el);
      };

      document.querySelectorAll('#main-content .section-header').forEach(el => {
        applyReveal(el, 'reveal-up', 0);
      });

      // Pricing card: plays on scroll on mobile (below the fold) and immediately on desktop (above the fold)
      const pricingWidgetEl = document.getElementById('hero-pricing-widget');
      if (pricingWidgetEl && !pricingWidgetEl.dataset.revealTagged) {
        pricingWidgetEl.dataset.revealTagged = '1';
        pricingWidgetEl.classList.add('hero-anim', 'hero-fx-hud');
        pricingWidgetEl.style.setProperty('--hero-dur', '980ms');
        pricingWidgetEl.style.setProperty('--hero-delay', '120ms');
        const playPricingOnce = () => {
          if (pricingWidgetEl.classList.contains('is-playing') || pricingWidgetEl.classList.contains('reveal-done')) return;
          pricingWidgetEl.classList.add('is-playing');
          setTimeout(() => {
            pricingWidgetEl.classList.add('reveal-done');
            pricingWidgetEl.classList.remove('is-playing');
            pricingWidgetEl.style.removeProperty('--hero-dur');
            pricingWidgetEl.style.removeProperty('--hero-delay');
          }, 1200);
        };
        if ('IntersectionObserver' in window) {
          runAfterPreloader.push(() => {
            const pwObs = new IntersectionObserver((entries) => {
              if (entries.some(en => en.isIntersecting)) {
                pwObs.disconnect();
                playPricingOnce();
              }
            }, { threshold: 0.15 });
            pwObs.observe(pricingWidgetEl);
          });
        } else {
          runAfterPreloader.push(playPricingOnce);
        }
      }

      // Animate outer carousel wrapper once on scroll — leaves .carousel-card & loop JS 100% untouched!
      const carouselWrapEl = document.querySelector('#projects .carousel-wrapper');
      if (carouselWrapEl) {
        applyReveal(carouselWrapEl, 'reveal-up', 80);
      }

      document.querySelectorAll('#services .service-card').forEach((el, i) => {
        applyReveal(el, 'reveal-up', Math.min(i, 5) * 65);
      });

      document.querySelectorAll('#skills .tech-card').forEach((el, i) => {
        applyReveal(el, 'reveal-up', Math.min(i, 7) * 45);
      });

      document.querySelectorAll('#stats .stat-item').forEach((el, i) => {
        applyReveal(el, 'reveal-up', Math.min(i, 5) * 65);
      });

      const aboutLeft = document.querySelector('#about .about-left');
      if (aboutLeft) {
        applyReveal(aboutLeft, 'reveal-left', 0);
      }
      document.querySelectorAll('#about .info-card').forEach((el, i) => {
        applyReveal(el, 'reveal-right', Math.min(i, 5) * 55);
      });

      const contactInfo = document.querySelector('#contact .contact-info');
      if (contactInfo) {
        applyReveal(contactInfo, 'reveal-left', 0);
      }
      const contactFormBox = document.querySelector('#contact .contact-form-box');
      if (contactFormBox) {
        applyReveal(contactFormBox, 'reveal-right', 90);
      }

      document.querySelectorAll('.footer-grid > *').forEach((el, i) => {
        applyReveal(el, 'reveal-up', i * 70);
      });
    }

    window.refreshRevealTargets = collectAndObserveTargets;
    collectAndObserveTargets(false);
    initialRevealBootDone = true;

    // Failsafe: guarantee zero elements ever stay stuck at opacity: 0 on slow devices
    setTimeout(() => {
      document.querySelectorAll('.reveal-item:not(.is-revealed), .reveal-soft:not(.is-revealed)').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.35) {
          markRevealed(el);
        }
      });
    }, 1200);
  }

  let setupExecuted = false;
  function setupFeatures() {
    if (setupExecuted) return;
    setupExecuted = true;
    initGlobalModalDelegation();
    initProjectsCarousel();
    initProjectsModal();
    initCinemaModal();
    initContactForm();
    initFaqModal();
    initHeroViewWorkBtn();
    initExperienceModal();
    initPricingSystem();
    initAdminDevMode();
    initScrollRevealAndCounters();
    loadAndRenderProjectsData();
  }
  document.addEventListener('DOMContentLoaded', setupFeatures);
  if (document.readyState === 'interactive' || document.readyState === 'complete') {
    setupFeatures();
  }
})();
