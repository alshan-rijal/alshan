(function () {
  'use strict';

  const FIREBASE_LOAD_TIMEOUT_MS = 1800;
  let firebaseLoader = null;

  function withTimeout(promise, timeoutMs) {
    let timeoutId = null;
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = window.setTimeout(() => reject(new Error('timeout')), timeoutMs);
    });

    return Promise.race([promise, timeoutPromise]).finally(() => {
      if (timeoutId) window.clearTimeout(timeoutId);
    });
  }

  function loadFirebaseModules() {
    if (!firebaseLoader) {
      firebaseLoader = Promise.all([
        import('https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js'),
      ]);
    }

    return firebaseLoader;
  }

  const DEFAULT_PROJECTS = [
    {
      id: 'portfolio-website',
      title: 'Developer Portfolio Website',
      description: 'Responsive personal portfolio with animated sections, contact form integration, and category-based project showcase.',
      image: 'assets/images/image.png',
      category: 'python',
      techStack: ['JavaScript', 'CSS', 'Firebase', 'Node'],
      links: {
        visit: 'https://alshan.vercel.app',
      },
    },
    {
      id: 'kamkhoj-a-household-helper',
      title: 'KamKhoj - A Household Helper',
      description: 'A smart household helper application designed to assist with daily tasks and provide convenient solutions for modern homes.',
      image: 'assets/images/image copy.png',
      category: 'mern',
      techStack: ['JavaScript', 'React', 'Firebase'],
      links: {
        visit: 'https://kamkhoj.vercel.app/',
      },
    },
    {
      id: 'smart-chat-assistant',
      title: 'Not uploaded yet',
      description: 'Project details will be uploaded soon.',
      image: 'assets/images/soon.webp',
      category: 'python',
      techStack: ['Python', 'NLP', 'FastAPI'],
      links: {
        visit: '',
      },
    },
    {
      id: 'modern-cpp-bank-system',
      title: 'Not uploaded yet',
      description: 'Project details will be uploaded soon.',
      image: 'assets/images/soon.webp',
      category: 'cpp',
      techStack: ['C++', 'OOP', 'STL'],
      links: {
        visit: '',
      },
    },
    {
      id: 'face-attendance-system',
      title: 'Not uploaded yet',
      description: 'Project details will be uploaded soon.',
      image: 'assets/images/soon.webp',
      category: 'python',
      techStack: ['Python', 'OpenCV', 'ML'],
      links: {
        visit: '',
      },
    },
    {
      id: 'algorithm-visualizer-cpp',
      title: 'Not uploaded yet',
      description: 'Project details will be uploaded soon.',
      image: 'assets/images/soon.webp',
      category: 'cpp',
      techStack: ['C++', 'SFML', 'Data Structures'],
      links: {
        visit: '',
      },
    },
  ];

  const TAG_COLORS = {
    Python: { bg: 'rgba(79,142,247,0.12)', color: '#4f8ef7', border: 'rgba(79,142,247,0.3)' },
    JavaScript: { bg: 'rgba(247,223,30,0.12)', color: '#f7df1e', border: 'rgba(247,223,30,0.32)' },
    React: { bg: 'rgba(97,218,251,0.12)', color: '#61dafb', border: 'rgba(97,218,251,0.32)' },
    Node: { bg: 'rgba(104,160,99,0.12)', color: '#68a063', border: 'rgba(104,160,99,0.32)' },
    CSS: { bg: 'rgba(38,77,228,0.12)', color: '#264de4', border: 'rgba(38,77,228,0.32)' },
    'C++': { bg: 'rgba(155,89,245,0.12)', color: '#9b59f5', border: 'rgba(155,89,245,0.3)' },
    ML: { bg: 'rgba(0,212,255,0.10)', color: '#00d4ff', border: 'rgba(0,212,255,0.3)' },
    PyTorch: { bg: 'rgba(238,76,44,0.10)', color: '#ee4c2c', border: 'rgba(238,76,44,0.25)' },
    HuggingFace: { bg: 'rgba(255,197,0,0.10)', color: '#ffc500', border: 'rgba(255,197,0,0.25)' },
    FastAPI: { bg: 'rgba(5,193,137,0.10)', color: '#05c189', border: 'rgba(5,193,137,0.25)' },
    Firebase: { bg: 'rgba(255,167,38,0.10)', color: '#ffa726', border: 'rgba(255,167,38,0.3)' },
    TypeScript: { bg: 'rgba(49,120,198,0.12)', color: '#3178c6', border: 'rgba(49,120,198,0.3)' },
    OpenCV: { bg: 'rgba(67,160,71,0.12)', color: '#43a047', border: 'rgba(67,160,71,0.3)' },
    OOP: { bg: 'rgba(255,112,67,0.12)', color: '#ff7043', border: 'rgba(255,112,67,0.3)' },
    STL: { bg: 'rgba(126,87,194,0.12)', color: '#7e57c2', border: 'rgba(126,87,194,0.3)' },
    SFML: { bg: 'rgba(38,198,218,0.12)', color: '#26c6da', border: 'rgba(38,198,218,0.3)' },
    'Data Structures': { bg: 'rgba(102,187,106,0.12)', color: '#66bb6a', border: 'rgba(102,187,106,0.3)' },
    NLP: { bg: 'rgba(0,212,255,0.10)', color: '#00d4ff', border: 'rgba(0,212,255,0.3)' },
    CNN: { bg: 'rgba(79,142,247,0.12)', color: '#4f8ef7', border: 'rgba(79,142,247,0.3)' },
    DEFAULT: { bg: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)', border: 'rgba(255,255,255,0.12)' },
  };

  function toSafeText(value) {
    return String(value || '').trim();
  }

  function getTagStyle(tag) {
    return TAG_COLORS[tag] || TAG_COLORS.DEFAULT;
  }

  async function getDbContext() {
    const config = window.FIREBASE_CONFIG || null;
    if (!config || !config.apiKey || !config.projectId || !config.appId) {
      return null;
    }

    const [appModule, firestoreModule] = await withTimeout(
      loadFirebaseModules(),
      FIREBASE_LOAD_TIMEOUT_MS
    );

    const app = appModule.getApps().length ? appModule.getApp() : appModule.initializeApp(config);

    return {
      db: firestoreModule.getFirestore(app),
      firestoreModule,
    };
  }

  function normalizeProject(slot, override) {
    const fallback = DEFAULT_PROJECTS[slot - 1];
    const safe = override || {};

    return {
      id: toSafeText(safe.id) || fallback.id,
      title: toSafeText(safe.title) || fallback.title,
      description: toSafeText(safe.description) || fallback.description,
      image: toSafeText(safe.image) || fallback.image,
      category: toSafeText(safe.category) || fallback.category,
      techStack: Array.isArray(safe.techStack) && safe.techStack.length
        ? safe.techStack.map((tag) => toSafeText(tag)).filter(Boolean)
        : fallback.techStack,
      links: {
        visit: toSafeText(safe.links && safe.links.visit ? safe.links.visit : safe.visit || fallback.links.visit),
      },
    };
  }

  function normalizeCustomProject(docId, value) {
    const safe = value || {};

    return {
      id: toSafeText(safe.id) || toSafeText(docId) || `project-${Date.now()}`,
      title: toSafeText(safe.title) || 'Not uploaded yet',
      description: toSafeText(safe.description) || 'Project details will be uploaded soon.',
      image: toSafeText(safe.image) || 'assets/images/soon.webp',
      category: toSafeText(safe.category) || 'python',
      techStack: Array.isArray(safe.techStack) && safe.techStack.length
        ? safe.techStack.map((tag) => toSafeText(tag)).filter(Boolean)
        : ['JavaScript'],
      links: {
        visit: toSafeText(safe.links && safe.links.visit ? safe.links.visit : safe.visit || ''),
      },
    };
  }

  async function loadProjects() {
    const context = await getDbContext();
    if (!context) return DEFAULT_PROJECTS;

    try {
      const { db, firestoreModule } = context;
      const snapshot = await withTimeout(
        firestoreModule.getDocs(firestoreModule.collection(db, 'portfolioProjects')),
        FIREBASE_LOAD_TIMEOUT_MS
      );
      const bySlot = {};
      const customProjects = [];

      snapshot.forEach((projectDoc) => {
        const data = projectDoc.data() || {};
        const slot = Number(data.slot || String(projectDoc.id).replace('slot-', ''));

        if (Number.isFinite(slot) && slot >= 1 && slot <= DEFAULT_PROJECTS.length) {
          bySlot[slot] = data;
          return;
        }

        customProjects.push(normalizeCustomProject(projectDoc.id, data));
      });

      const merged = [];
      for (let slot = 1; slot <= DEFAULT_PROJECTS.length; slot += 1) {
        merged.push(normalizeProject(slot, bySlot[slot]));
      }

      const seenIds = new Set(merged.map((project) => project.id));
      const dedupedCustoms = customProjects.filter((project) => {
        if (seenIds.has(project.id)) return false;
        seenIds.add(project.id);
        return true;
      });

      return [...merged, ...dedupedCustoms];
    } catch (error) {
      console.error('Could not load managed projects, using defaults:', error);
      return DEFAULT_PROJECTS;
    }
  }

  function buildProjectCard(project) {
    const {
      id,
      title,
      description,
      image,
      category,
      techStack = [],
      links = {},
    } = project;

    const visitUrl = (links.visit || '').trim();
    const placeholder = `project-${id}`;
    const normalizedTitle = title.toLowerCase();
    const normalizedDescription = description.toLowerCase();
    const isUpcomingProject =
      !visitUrl && (
        normalizedTitle.includes('not uploaded')
        || normalizedDescription.includes('uploaded soon')
      );

    const tagHTML = techStack
      .map((t) => {
        const s = getTagStyle(t);
        return `<span class="glass-badge" style="background:${s.bg};color:${s.color};border-color:${s.border}">${t}</span>`;
      })
      .join('');

    const demoBtn = visitUrl
      ? `<a href="${visitUrl}" target="_blank" rel="noopener noreferrer" class="btn btn--primary btn--sm" aria-label="Live Demo for ${title}">
           <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
           Live Demo
         </a>`
      : `<span class="btn btn--ghost btn--sm btn--disabled" aria-disabled="true">${isUpcomingProject ? 'Coming Soon' : 'Link Unavailable'}</span>`;

    const card = document.createElement('article');
    card.className = 'project-card reveal is-visible';
    card.dataset.category = category;
    card.dataset.tech = techStack.map((t) => t.toLowerCase()).join(',');
    card.setAttribute('role', 'article');

    card.innerHTML = `
      <div class="project-card__image">
        <img
          src="${image}"
          alt="${title} project screenshot"
          data-placeholder="${placeholder}"
          class="portfolio-image"
          loading="lazy"
        >
        <div class="project-card__image-overlay" aria-hidden="true">
          ${demoBtn}
        </div>
      </div>
      <div class="project-card__body">
        <div class="project-card__tags">${tagHTML}</div>
        <h3 class="project-card__title">${title}</h3>
        <p class="project-card__desc">${description}</p>
        <div class="project-card__footer">
          ${demoBtn}
        </div>
      </div>
    `;

    return card;
  }

  function initFilter(grid) {
    const filterBtns = document.querySelectorAll('.filter-btn');
    if (!filterBtns.length) return;

    filterBtns.forEach((btn) => {
      if (btn.dataset.filterBound === '1') return;
      btn.dataset.filterBound = '1';

      btn.addEventListener('click', () => {
        const closePopup = typeof grid.__closeProjectPopup === 'function' ? grid.__closeProjectPopup : null;
        if (closePopup) closePopup();

        const category = btn.dataset.filter;

        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        const cards = grid.querySelectorAll('.project-card');
        cards.forEach((card) => {
          const cardTech = (card.dataset.tech || '').split(',').map((t) => t.trim());
          const show = category === 'all' || card.dataset.category === category || cardTech.includes(category);
          card.classList.toggle('is-hidden', !show);
        });
      });
    });
  }

  function initProjectPopup(grid) {
    if (grid.__projectPopupInitialized) {
      return typeof grid.__closeProjectPopup === 'function'
        ? grid.__closeProjectPopup
        : () => {};
    }

    grid.__projectPopupInitialized = true;

    const POPUP_ANIM_MS = 300;

    const backdrop = document.createElement('div');
    backdrop.className = 'project-popup-backdrop';

    const modal = document.createElement('div');
    modal.className = 'project-popup-modal';

    document.body.appendChild(backdrop);
    document.body.appendChild(modal);

    let activeCard = null;
    let isOpen = false;
    let isClosing = false;

    function cleanup() {
      if (activeCard) {
        activeCard.classList.remove('project-card--selected');
      }

      modal.innerHTML = '';
      modal.classList.remove('is-visible', 'is-entering', 'is-closing');
      backdrop.classList.remove('is-visible');
      grid.classList.remove('project-grid--popup-active');
      document.body.classList.remove('project-popup-open');

      activeCard = null;
      isOpen = false;
      isClosing = false;
    }

    function closePopup() {
      if (!isOpen || isClosing) return;
      isClosing = true;

      modal.classList.add('is-closing');
      backdrop.classList.remove('is-visible');

      window.setTimeout(cleanup, POPUP_ANIM_MS);
    }

    function openPopup(card) {
      if (isClosing) return;

      if (isOpen && activeCard === card) {
        closePopup();
        return;
      }

      if (isOpen) {
        cleanup();
      }

      activeCard = card;
      activeCard.classList.add('project-card--selected');

      const popupCard = card.cloneNode(true);
      popupCard.classList.remove('reveal', 'is-hidden', 'project-card--selected');
      popupCard.classList.add('project-card--popup');

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'project-popup-close';
      closeBtn.setAttribute('aria-label', 'Close project preview');
      closeBtn.innerHTML = '&times;';
      popupCard.appendChild(closeBtn);

      modal.innerHTML = '';
      modal.appendChild(popupCard);

      document.body.classList.add('project-popup-open');
      grid.classList.add('project-grid--popup-active');

      modal.classList.add('is-visible', 'is-entering');
      backdrop.classList.add('is-visible');

      popupCard.getBoundingClientRect();

      requestAnimationFrame(() => {
        modal.classList.remove('is-entering');
      });

      isOpen = true;
    }

    grid.addEventListener('click', (event) => {
      const actionTarget = event.target.closest('a, button');
      if (actionTarget) return;

      const card = event.target.closest('.project-card');
      if (!card || !grid.contains(card)) return;

      openPopup(card);
    });

    backdrop.addEventListener('click', closePopup);

    modal.addEventListener('click', (event) => {
      const closeBtn = event.target.closest('.project-popup-close');
      if (closeBtn) {
        closePopup();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closePopup();
      }
    });

    return closePopup;
  }

  function renderGrid(grid, projects) {
    const closePopup = typeof grid.__closeProjectPopup === 'function'
      ? grid.__closeProjectPopup
      : null;
    if (closePopup) closePopup();

    const fragment = document.createDocumentFragment();
    projects.forEach((project) => {
      fragment.appendChild(buildProjectCard(project));
    });

    grid.innerHTML = '';
    grid.appendChild(fragment);
  }

  async function renderProjects() {
    const grid = document.getElementById('projects-grid');
    if (!grid) return;

    // Paint immediately for better perceived performance.
    renderGrid(grid, DEFAULT_PROJECTS);
    grid.__closeProjectPopup = initProjectPopup(grid);
    initFilter(grid);

    try {
      const projects = await loadProjects();
      renderGrid(grid, projects);
    } catch (error) {
      console.error('Using default projects because managed projects failed:', error);
    }
  }

  document.addEventListener('DOMContentLoaded', renderProjects);
})();