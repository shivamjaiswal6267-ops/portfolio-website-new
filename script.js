// Unified 3D Parallax & Portfolio Renderer Engine — Shivam Jaiswal Portfolio
(function() {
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

  // Mobile Device Detection
  const isMobile = window.innerWidth < 768 || ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  // State Variables
  let isLoaded = false;
  let mouseX = 0, mouseY = 0;
  let targetMouseX = 0, targetMouseY = 0;
  let scrollY = 0, targetScrollY = 0;
  let lenisInstance = null;

  // Scroll Lock Helpers for Modals (Prevents Background Body Scroll Leak & iPhone Safari Freeze)
  function lockBodyScroll() {
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
    if (lenisInstance) lenisInstance.stop();
  }

  function unlockBodyScroll() {
    const activeModals = document.querySelectorAll('.modal-overlay.active, .cinema-modal-overlay.active');
    if (activeModals.length === 0) {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      document.body.style.touchAction = '';
      if (lenisInstance) lenisInstance.start();
    }
  }

  // =========================================================================
  // PRELOADER & ASSET LOADER
  // =========================================================================
  function initPreloader() {
    let loadedAssets = 0;
    const totalAssets = 2; // bg + face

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

    const bgObj = new Image();
    bgObj.src = 'images/hero-bg.webp';
    bgObj.onload = checkComplete;
    bgObj.onerror = checkComplete;

    const faceObj = new Image();
    faceObj.src = 'images/hero-face.webp';
    faceObj.onload = checkComplete;
    faceObj.onerror = checkComplete;

    // Safety timeout to dismiss preloader after 600ms max
    setTimeout(() => {
      dismissPreloader();
    }, 600);
  }

  function dismissPreloader() {
    if (isLoaded) return;
    isLoaded = true;
    if (progressBar) progressBar.style.width = '100%';
    if (progressText) progressText.textContent = '100%';
    if (progressDetail) progressDetail.textContent = 'Ready!';
    
    setTimeout(() => {
      if (preloader) preloader.classList.add('loaded');
    }, 300);
  }

  // =========================================================================
  // 3D PARALLAX & FIXED CHARACTER ENGINE
  // Layer 1 (Bg): Slow background shift
  // Layer 2 (Face): Position FIXED in CENTER, zero X/Y translate, 3D scroll depth breathing effect
  // Layer 3 (Particles): Scroll-velocity reactive depth particles
  // =========================================================================
  function init3DParallax() {
    if (isMobile) return;

    // Mousemove listener (Desktop)
    window.addEventListener('mousemove', (e) => {
      targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    // Scroll listener
    window.addEventListener('scroll', () => {
      targetScrollY = window.scrollY || window.pageYOffset || 0;
    }, { passive: true });

    // Main 3D Parallax Animation Loop
    function renderParallax() {
      const lerp = 0.08;
      mouseX += (targetMouseX - mouseX) * lerp;
      mouseY += (targetMouseY - mouseY) * lerp;
      scrollY += (targetScrollY - scrollY) * lerp;

      // 1. Background layer: Moves SLOWEST (Fixed full page)
      const bgX = mouseX * -12;
      const bgY = mouseY * -8;

      if (layerBg) {
        layerBg.style.transform = `translate3d(${bgX.toFixed(2)}px, ${bgY.toFixed(2)}px, 0)`;
      }

      // 2. Face layer: STRICTLY FIXED IN CENTER (top: 50%, left: 50%, translate(-50%, -50%))
      // On scroll, applies a subtle 3D depth/glow breathing pulse effect without moving position
      const scrollPhase = scrollY * 0.005;
      const breathScale = 1 + Math.sin(scrollPhase) * 0.02 + Math.abs(mouseX) * 0.008;
      const glowSpread = 25 + Math.abs(Math.sin(scrollPhase)) * 15;
      const glowOpacity = 0.35 + Math.abs(Math.sin(scrollPhase)) * 0.15;

      if (faceImg) {
        faceImg.style.transform = `translate(-50%, -50%) scale(${breathScale.toFixed(4)}) translateZ(0)`;
        faceImg.style.filter = `contrast(1.08) brightness(1.03) drop-shadow(0 0 ${glowSpread.toFixed(1)}px rgba(255, 69, 0, ${glowOpacity.toFixed(2)}))`;
      }

      // 3. Particles canvas subtle background shift
      const particleX = mouseX * 25;
      const particleY = mouseY * 15;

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

    if (isMobile) {
      particlesCanvas.style.display = 'none';
      return;
    }

    const ctx = particlesCanvas.getContext('2d');
    let particles = [];
    const particleCount = isMobile ? 30 : 60;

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

        const colors = [
          'rgba(255, 69, 0, ',    // Vibrant orange
          'rgba(255, 140, 0, ',   // Dark orange/amber
          'rgba(255, 180, 50, ',  // Gold glow
          'rgba(255, 255, 255, '  // Sparkling white
        ];
        this.colorPrefix = colors[Math.floor(Math.random() * colors.length)];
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
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${this.colorPrefix}${this.alpha.toFixed(2)})`;
        ctx.shadowBlur = this.radius * 3.5;
        ctx.shadowColor = 'rgba(255, 69, 0, 0.7)';
        ctx.fill();
      }
    }

    particles = Array.from({ length: particleCount }, () => new Particle());

    function animateParticles() {
      if (isMobile && isMobileScrolling) {
        requestAnimationFrame(animateParticles);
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

    contactForm.addEventListener('submit', function(e) {
      e.preventDefault();

      const nameInput = document.getElementById('contact-name');
      const serviceSelect = document.getElementById('contact-service');
      const messageInput = document.getElementById('contact-message');

      const name = nameInput ? nameInput.value.trim() : '';
      const service = serviceSelect ? serviceSelect.value : '';
      const message = messageInput ? messageInput.value.trim() : '';

      if (!name || !service || !message) {
        alert('Please fill out all fields and select a service.');
        return;
      }

      const formattedText = `Hi Shivam, my name is ${name}. I need help with: ${service}. Message: ${message}`;
      const whatsappUrl = `https://wa.me/916267031972?text=${encodeURIComponent(formattedText)}`;

      if (window.gtag) gtag('event', 'contact_click', { event_category: 'Conversion', method: 'WhatsApp' });

      window.open(whatsappUrl, '_blank');
    });
  }

  // =========================================================================
  // CENTRALIZED PROJECTS DATA (GOOGLE SHEET LIVE SYNC + JSON FALLBACK)
  // =========================================================================
  const PORTFOLIO_SHEET_CONFIG = {
    // Paste your Google Sheet URL or Sheet ID below (Share Sheet as "Anyone with the link -> Viewer")
    sheetUrlOrId: '16kV2ORI8kQnHOfw2lNAN56YMZxXqOtAXmJ5dnv26uFM',
    // Tab 1 (Projects) — leave empty for the first sheet tab
    sheetName: '',
    // Tab 2 (Settings) — optional second tab for variable stats, bio & pricing (Main Name stays locked!)
    settingsSheetName: 'Settings'
  };

  window.pricingLockRequired = true;

  const defaultProjectsData = [
    {
      "id": 1,
      "title": "Ai Commercial Reel For vintage combo brand | info reel.",
      "category": "AI COMMERCIAL",
      "categorySlug": "ai-video editing",
      "description": "High-converting AI commercial reel crafted for vintage combo brand with dynamic product pacing, custom sound design, and viral retention.",
      "youtubeId": "H0g3pCASyz4",
      "thumbnail": "images/ai-commercial-1.webp",
      "showInCarousel": true,
      "tags": ["AI Commercial", "Premiere Pro", "Branding", "Reel"]
    },
    {
      "id": 2,
      "title": "Talking head simple Reel",
      "category": "AI COMMERCIAL",
      "categorySlug": "ai-video editing",
      "description": "Clean, engaging AI talking head reel with retention-focused editing, synchronized kinetic captions, and seamless audio enhancement.",
      "youtubeId": "cIppQuO4TdE",
      "thumbnail": "images/ai-commercial-2.webp",
      "showInCarousel": true,
      "tags": ["AI Talking Head", "Reels", "Video Editing", "Content"]
    },
    {
      "id": 3,
      "title": "WhatsApp AI Cinematic Short Film",
      "category": "AI SHORT FILM",
      "categorySlug": "ai-video scripting editing",
      "description": "Story-driven AI short film utilizing full AI workflow generation, custom cinematic narrative, character consistency, and sound design in Premiere Pro.",
      "youtubeId": "VJKznoS4TIo",
      "thumbnail": "https://img.youtube.com/vi/VJKznoS4TIo/maxresdefault.jpg",
      "showInCarousel": true,
      "tags": ["AI Film", "Storytelling", "Premiere Pro", "Cinematic"]
    },
    {
      "id": 4,
      "title": "NEW KMR App Walkthrough & Tutorial",
      "category": "TUTORIAL & MOTION",
      "categorySlug": "motion editing",
      "description": "High-impact compact app tutorial with custom script, ElevenLabs voiceover, engaging pacing, and clear CTA breakdown.",
      "youtubeId": "aNH3TN466LU",
      "thumbnail": "https://img.youtube.com/vi/aNH3TN466LU/maxresdefault.jpg",
      "showInCarousel": true,
      "tags": ["App Tutorial", "ElevenLabs", "Premiere Pro", "Scriptwriting"]
    },
    {
      "id": 5,
      "title": "Scholarship Promotion — AI Short Film",
      "category": "AI SHORT FILM",
      "categorySlug": "ai-video scripting editing",
      "description": "Full AI-generated promotional short film for Shubh Computer Education. Custom script, AI character synthesis, ElevenLabs voiceover, and sound design.",
      "youtubeId": "ovGpENKV_Yc",
      "thumbnail": "images/scholarship-promotion-ai.webp",
      "showInCarousel": true,
      "tags": ["AI Short Film", "Promotion", "Scriptwriting", "Voiceover"]
    },
    {
      "id": 6,
      "title": "Why Ai commercial is important for you? About my service",
      "category": "AI COMMERCIAL",
      "categorySlug": "ai-video editing",
      "description": "Comprehensive breakdown of high-converting AI commercial advantages for businesses, brand storytelling, and full-funnel advertisement mastery.",
      "youtubeId": "ZQwVLIkF0cQ",
      "thumbnail": "images/gig-showreel.webp",
      "showInCarousel": false,
      "tags": ["AI Commercial", "Showreel", "Client Service", "Voiceover"]
    },
    {
      "id": 7,
      "title": "Complete App Masterclass & Motion Design",
      "category": "TUTORIAL & MOTION",
      "categorySlug": "motion editing ai-video",
      "description": "Comprehensive app tutorial featuring high-impact screen recording, custom After Effects motion graphics, original voiceover, and engaging CTA pacing.",
      "youtubeId": "HRAMQcXxt9I",
      "thumbnail": "https://img.youtube.com/vi/HRAMQcXxt9I/maxresdefault.jpg",
      "showInCarousel": false,
      "tags": ["After Effects", "Motion Graphics", "Voiceover", "AI Video"]
    },
    {
      "id": 8,
      "title": "High-Converting AI Commercial Showreel",
      "category": "AI COMMERCIAL",
      "categorySlug": "ai-video editing",
      "description": "100% AI-generated commercial video crafted for client gigs. Scriptwriting, ElevenLabs cinematic voiceover, custom prompt engineering, and Premiere Pro mastering.",
      "youtubeId": "ckwfOdij-uQ",
      "thumbnail": "https://img.youtube.com/vi/ckwfOdij-uQ/maxresdefault.jpg",
      "showInCarousel": false,
      "tags": ["AI Video", "Premiere Pro", "ElevenLabs", "Commercial"]
    },
    {
      "id": 9,
      "title": "KJSST Mobile Finance — AI Short Film",
      "category": "AI SHORT FILM",
      "categorySlug": "ai-video scripting editing",
      "description": "Full AI-generated narrative commercial. Concept, scriptwriting, AI character synthesis, Premiere Pro editing, and After Effects sound design.",
      "youtubeId": "RmndE-qelJ8",
      "thumbnail": "images/kjsst-mobile-finance.webp",
      "showInCarousel": false,
      "tags": ["AI Short Film", "Premiere Pro", "After Effects", "Direction"]
    },
    {
      "id": 10,
      "title": "Breaking Bad Inspired Fashion Montage",
      "category": "MOTION GRAPHICS",
      "categorySlug": "motion editing",
      "description": "13-second high-energy kinetic intro & fashion montage for New Kumar Collection. Custom typography, 3D motion graphics, and chemical VFX in After Effects.",
      "youtubeId": "XOiF_tvb0xo",
      "thumbnail": "images/breaking-bad-montage.webp",
      "showInCarousel": false,
      "tags": ["After Effects", "Motion Graphics", "Typography", "VFX"]
    },
    {
      "id": 11,
      "title": "Offline vs Online Shopping — KMR Commercial",
      "category": "AI COMMERCIAL",
      "categorySlug": "ai-video editing",
      "description": "High-impact commercial video for KMR Wholesale Electronics. AI image synthesis, product compositing, dynamic typography, and pacing.",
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

  function normalizeCategorySlugs(rawCategories, rawTags, rawBadge) {
    const combined = [rawCategories, rawTags, rawBadge]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (/\b(all|all work|sab|sab kuch|everything)\b/.test(combined)) {
      return 'ai-video editing motion scripting';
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

  function createProjectCardHTML(item, isCarousel = false) {
    const isVertical = Boolean(item.isVertical);
    const thumbSrc = resolveThumbnailSrc(item.thumbnail, item.youtubeId);
    const fallbackSrc = `https://img.youtube.com/vi/${escapeHtml(item.youtubeId)}/hqdefault.jpg`;
    const catSlug = escapeHtml(item.categorySlug || 'ai-video editing');
    const titleSafe = escapeHtml(item.title);
    const categorySafe = escapeHtml(item.category);
    const descSafe = escapeHtml(item.description);
    const ytIdSafe = escapeHtml(item.youtubeId);
    const tagSpans = (item.tags || []).map(t => `<span>${escapeHtml(t)}</span>`).join('');

    const thumbInnerHTML = isVertical
      ? `<img class="project-thumb-blur-bg" src="${escapeHtml(thumbSrc)}" loading="lazy" decoding="async" aria-hidden="true" alt="" onerror="this.src='${fallbackSrc}'">
         <img class="project-thumb-main" src="${escapeHtml(thumbSrc)}" loading="lazy" decoding="async" onerror="this.src='${fallbackSrc}'" alt="${titleSafe}">`
      : `<img src="${escapeHtml(thumbSrc)}" loading="lazy" decoding="async" onerror="this.src='${fallbackSrc}'" alt="${titleSafe}">`;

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

    // Anti-resale lock: never allow Main Name or contact identity to be overridden from the Sheet
    const lockedKeys = new Set([
      'name', 'main_name', 'brand_name', 'email', 'phone', 'whatsapp',
      'youtube_url', 'instagram_url', 'fiverr_url', 'copyright'
    ]);

    const settings = {};
    dataRows.forEach(row => {
      const k = getCell(row, idxKey).toLowerCase().replace(/[\s-]+/g, '_');
      const v = getCell(row, idxValue);
      if (k && v !== '' && !lockedKeys.has(k)) {
        settings[k] = v;
      }
    });

    return settings;
  }

  function applyPortfolioSettings(settings) {
    if (!settings || typeof settings !== 'object') return;

    const setElementsText = (key, text) => {
      if (!text) return;
      document.querySelectorAll(`[data-setting="${key}"]`).forEach(el => {
        el.textContent = text;
      });
    };

    const directKeys = [
      'hero_badge', 'hero_role', 'hero_agency_line', 'hero_tagline', 'hero_subtext',
      'subscribers', 'total_views', 'client_satisfaction', 'about_heading', 'about_bio',
      'availability', 'pricing_subtitle',
      'ai_pkg_title', 'ai_pkg_desc', 'ai_opt1_label', 'ai_opt1_price', 'ai_opt1_sub',
      'ai_opt2_label', 'ai_opt2_price', 'ai_opt2_sub',
      'motion_pkg_title', 'motion_pkg_desc', 'motion_30s_price', 'motion_60s_price', 'motion_90s_price',
      'footage_pkg_title', 'footage_pkg_desc', 'footage_rate_price', 'footage_rate_unit', 'footage_rate_sub'
    ];

    directKeys.forEach(k => {
      if (settings[k]) setElementsText(k, settings[k]);
    });

    if (settings.experience_years) {
      const exp = settings.experience_years;
      setElementsText('experience_years', exp);
      setElementsText('experience_years_label', `${exp} Years`);
      setElementsText('experience_modal_title', `${exp} Years Career Timeline`);
    }

    if (settings.subscribers) {
      setElementsText('subscribers_label', `${settings.subscribers} Subscribers`);
    }

    if (settings.location) {
      setElementsText('location', settings.location);
      setElementsText('location_worldwide', `${settings.location} (Available Worldwide)`);
    }

    if (settings.pricing_locked !== undefined) {
      const lockVal = String(settings.pricing_locked).trim().toLowerCase();
      window.pricingLockRequired = !(/^(no|false|0|unlocked|open|off)$/.test(lockVal));
      if (typeof window.updatePricingWidgetUI === 'function') {
        window.updatePricingWidgetUI();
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

    if (showcaseCard && activeShowreel.youtubeId) {
      showcaseCard.setAttribute('data-youtube-id', activeShowreel.youtubeId);
    }
    if (thumbImg && activeShowreel.youtubeId) {
      thumbImg.src = resolveThumbnailSrc(activeShowreel.thumbnail, activeShowreel.youtubeId);
      thumbImg.alt = activeShowreel.title || 'Featured Showreel';
    }
    if (titleEl && activeShowreel.title) {
      titleEl.textContent = activeShowreel.title;
    }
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

      carouselEl.removeAttribute('data-cloned');
      carouselEl.innerHTML = carouselItems.map(item => createProjectCardHTML(item, true)).join('');
      initProjectsCarousel();
    }

    if (modalGridEl) {
      modalGridEl.innerHTML = dataList.map(item => createProjectCardHTML(item, false)).join('');
      initProjectsModal();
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

    window.openCinemaPlayer = function(youtubeId) {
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

    window.closeCinemaPlayer = function() {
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

    // Filter to only original cards (ignore existing clones)
    let originalCards = Array.from(carousel.children).filter(card => !card.classList.contains('is-clone'));
    if (originalCards.length === 0) return;

    const N = originalCards.length;

    // Reset carousel innerHTML to only clean original cards
    carousel.innerHTML = '';
    originalCards.forEach(card => {
      card.classList.remove('is-clone', 'pos-active', 'pos-inactive');
      carousel.appendChild(card);
    });

    // Create cloned sets before and after original cards for seamless infinite loop
    originalCards.forEach(card => {
      const cloneBefore = card.cloneNode(true);
      cloneBefore.classList.add('is-clone');
      carousel.insertBefore(cloneBefore, originalCards[0]);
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

    function updateCarousel(withTransition = true) {
      const firstCard = allCards[0];
      const defaultWidth = isMobile ? Math.floor(window.innerWidth * 0.82) : 340;
      const cardWidth = (firstCard && firstCard.offsetWidth > 0) ? firstCard.offsetWidth : defaultWidth;
      const gap = isMobile ? 16 : 24;
      const step = cardWidth + gap;

      const trackIndex = N + virtualIndex;

      if (withTransition) {
        carousel.style.transition = 'transform 0.55s cubic-bezier(0.25, 1, 0.5, 1)';
        isTransitioning = true;

        clearTimeout(transitionTimeout);
        // Safety timeout so isTransitioning is NEVER permanently stuck
        transitionTimeout = setTimeout(() => {
          handleTransitionEnd();
        }, 580);
      } else {
        carousel.style.transition = 'none';
        isTransitioning = false;
        clearTimeout(transitionTimeout);
      }

      // Center active card horizontally
      carousel.style.transform = `translateX(calc(50% - ${cardWidth / 2}px - ${trackIndex * step}px))`;

      const realIndex = ((virtualIndex % N) + N) % N;

      allCards.forEach((card, idx) => {
        card.classList.remove('pos-active', 'pos-inactive');
        if (idx === trackIndex) {
          card.classList.add('pos-active');
        } else {
          card.classList.add('pos-inactive');
        }
      });

      // Update dots
      if (dotsContainer) {
        const dots = dotsContainer.getElementsByClassName('dot');
        Array.from(dots).forEach((dot, idx) => {
          if (idx === realIndex) dot.classList.add('active');
          else dot.classList.remove('active');
        });
      }
    }

    function handleTransitionEnd() {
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

    function startAutoSlide() {
      stopAutoSlide();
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

    // Window resize
    const onResize = () => updateCarousel(false);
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

    updateCarousel(false);
    startAutoSlide();

    // Store cleanup controller for future re-render calls
    window._carouselController = {
      destroy: () => {
        stopAutoSlide();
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
      if (openBtn) openBtn.addEventListener('click', openModal);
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

    // Category Filters
    const filterTabs = modal.querySelectorAll('.filter-tab');
    const modalCards = modal.querySelectorAll('.modal-project-card');

    filterTabs.forEach(tab => {
      tab.onclick = () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const filter = tab.getAttribute('data-filter') || '';
        modalCards.forEach(card => {
          const category = card.getAttribute('data-category') || '';
          if (filter === 'all' || category.includes(filter)) {
            card.classList.remove('hide');
          } else {
            card.classList.add('hide');
          }
        });
      };
    });

    // Open Cinema Video Player on Modal Card click
    modalCards.forEach(card => {
      card.addEventListener('click', (e) => {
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

    if (openBtn) openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeModal();
      }
    });

    // Accordion expand/collapse
    const faqItems = modal.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
      const questionBtn = item.querySelector('.faq-question');
      if (questionBtn) {
        questionBtn.addEventListener('click', () => {
          const isOpen = item.classList.contains('open');
          faqItems.forEach(other => other.classList.remove('open'));
          if (!isOpen) {
            item.classList.add('open');
          }
        });
      }
    });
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

    if (openBtn) openBtn.addEventListener('click', openModal);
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

      items.forEach((item, idx) => {
        const itemTop = item.offsetTop - scrollArea.offsetTop;
        if (scrollTop + scrollArea.clientHeight * 0.75 >= itemTop || idx === 0) {
          item.classList.add('active');
        } else {
          item.classList.remove('active');
        }
      });
    }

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

      if (unlocked) {
        pricingWidget.classList.remove('locked');
        pricingWidget.classList.add('unlocked');
        if (widgetIcon) widgetIcon.textContent = '🔓';
        if (widgetBadge) {
          widgetBadge.textContent = 'Unlocked';
          widgetBadge.className = 'pricing-widget-status-badge unlocked';
        }
        if (widgetTitle) widgetTitle.textContent = '🔓 PRICING';
        if (widgetSubtext) widgetSubtext.textContent = 'Instant Access';
        if (widgetCounter) widgetCounter.textContent = '1/1 Unlocked';
      } else {
        pricingWidget.classList.remove('unlocked');
        pricingWidget.classList.add('locked');
        if (widgetIcon) widgetIcon.textContent = '🔒';
        if (widgetBadge) {
          widgetBadge.textContent = 'Locked';
          widgetBadge.className = 'pricing-widget-status-badge locked';
        }
        if (widgetTitle) widgetTitle.textContent = '🔒 PRICING';
        if (widgetSubtext) widgetSubtext.textContent = 'Watch 1 video to unlock';
        if (widgetCounter) widgetCounter.textContent = '0/1 Videos Watched';
      }
    }

    window.updatePricingWidgetUI = updatePricingWidgetUI;
    window.markVideoAsWatched = function() {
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
      pricingWidget.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        if (isUnlocked()) {
          openPricingModal();
        } else {
          showLockedToast();
        }
      };

      pricingWidget.onkeydown = function(e) {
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

    // Handle CTA buttons inside Pricing Modal
    const ctaBtns = pricingModal ? pricingModal.querySelectorAll('.pricing-cta-btn') : [];
    ctaBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const requestedService = btn.getAttribute('data-service');
        closePricingModal();

        // Scroll to contact section
        const contactSection = document.getElementById('contact');
        if (contactSection) {
          contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        // Pre-select service in form dropdown
        if (requestedService) {
          const serviceSelect = document.getElementById('contact-service');
          if (serviceSelect) {
            serviceSelect.value = requestedService;
          }
        }
      });
    });

    // Initial state check
    updatePricingWidgetUI();
  }

  // =========================================================================
  // LENIS SMOOTH SCROLL ENGINE (DESKTOP ONLY — DISABLED ON MOBILE TOUCH)
  // =========================================================================
  function initLenisScroll() {
    if (!isMobile && typeof Lenis !== 'undefined') {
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

  window.addEventListener('resize', initLenisScroll, { passive: true });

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
      // 1. Video Project Card Click (Opens Lightbox Video Player)
      const card = e.target.closest('[data-youtube-id]');
      if (card && !e.target.closest('.carousel-arrow') && !e.target.closest('.pricing-cta-btn')) {
        e.preventDefault();
        const youtubeId = card.getAttribute('data-youtube-id');
        if (youtubeId && window.openCinemaPlayer) {
          window.openCinemaPlayer(youtubeId);
        }
        return;
      }

      // 2. View My Work / All Projects Modal
      if (e.target.closest('#hero-view-work-btn') || e.target.closest('#open-projects-modal-btn') || e.target.closest('.open-projects-modal-btn')) {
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

      // 4. 4+ Years Experience Modal
      if (e.target.closest('#open-experience-modal-btn')) {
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
        e.preventDefault();
        if (window.pricingLockRequired === false || localStorage.getItem('hasWatchedVideo') === 'true') {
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
    loadAndRenderProjectsData();
  }
  document.addEventListener('DOMContentLoaded', setupFeatures);
  if (document.readyState === 'interactive' || document.readyState === 'complete') {
    setupFeatures();
  }
})();
