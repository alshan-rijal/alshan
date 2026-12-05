import {
  initializeApp,
  getApp,
  getApps,
} from 'https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js';
import {
  getFirestore,
  collection,
  onSnapshot,
  deleteDoc,
  doc,
  setDoc,
  serverTimestamp,
  getDoc,
} from 'https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from 'https://www.gstatic.com/firebasejs/10.12.4/firebase-storage.js';

(function () {
  'use strict';

  const ADMIN_ID = 'admin';
  const ADMIN_PASSWORD = 'Alshan@2064';
  const AUTH_KEY = 'manage_admin_authenticated';
  const LOCAL_PROJECTS_KEY = 'manage_local_projects_v1';

  const DEFAULT_PROJECTS = [
    {
      id: 'portfolio-website',
      title: 'Developer Portfolio Website',
      description: 'Responsive personal portfolio with animated sections, contact form integration, and category-based project showcase.',
      image: 'assets/images/image.png',
      category: 'python',
      techStack: ['JavaScript', 'CSS', 'Firebase', 'Node'],
      links: { visit: 'https://alshan.vercel.app' },
    },
    {
      id: 'kamkhoj-a-household-helper',
      title: 'KamKhoj - A Household Helper',
      description: 'A smart household helper application designed to assist with daily tasks and provide convenient solutions for modern homes.',
      image: 'assets/images/image copy.png',
      category: 'mern',
      techStack: ['JavaScript', 'React', 'Firebase'],
      links: { visit: 'https://kamkhoj.vercel.app/' },
    },
    {
      id: 'slot-3',
      title: 'Not uploaded yet',
      description: 'Project details will be uploaded soon.',
      image: 'assets/images/soon.webp',
      category: 'python',
      techStack: ['Python', 'NLP', 'FastAPI'],
      links: { visit: '' },
    },
    {
      id: 'slot-4',
      title: 'Not uploaded yet',
      description: 'Project details will be uploaded soon.',
      image: 'assets/images/soon.webp',
      category: 'cpp',
      techStack: ['C++', 'OOP', 'STL'],
      links: { visit: '' },
    },
    {
      id: 'slot-5',
      title: 'Not uploaded yet',
      description: 'Project details will be uploaded soon.',
      image: 'assets/images/soon.webp',
      category: 'python',
      techStack: ['Python', 'OpenCV', 'ML'],
      links: { visit: '' },
    },
    {
      id: 'slot-6',
      title: 'Not uploaded yet',
      description: 'Project details will be uploaded soon.',
      image: 'assets/images/soon.webp',
      category: 'cpp',
      techStack: ['C++', 'SFML', 'Data Structures'],
      links: { visit: '' },
    },
  ];

  const requiredConfigKeys = ['apiKey', 'projectId', 'appId'];
  const config = window.FIREBASE_CONFIG || null;

  const missingConfigKeys = !config
    ? requiredConfigKeys
    : requiredConfigKeys.filter(
        (key) => typeof config[key] !== 'string' || config[key].trim().length === 0
      );

  const hasConfig = missingConfigKeys.length === 0;

  const statusEl = document.getElementById('panel-status');
  const authPanel = document.getElementById('admin-auth-panel');
  const dashboard = document.getElementById('admin-dashboard');
  const authForm = document.getElementById('admin-login-form');
  const authStatus = document.getElementById('auth-status');
  const adminIdInput = document.getElementById('admin-id');
  const adminPasswordInput = document.getElementById('admin-password');
  const logoutBtn = document.getElementById('logout-admin');

  const tabs = document.querySelectorAll('.manage-tab');
  const sections = document.querySelectorAll('.manage-section');

  const listEl = document.getElementById('messages-list');
  const emptyEl = document.getElementById('messages-empty');
  const totalEl = document.getElementById('stat-total');
  const todayEl = document.getElementById('stat-today');
  const searchEl = document.getElementById('message-search');
  const refreshBtn = document.getElementById('refresh-messages');
  const exportBtn = document.getElementById('export-json');

  const confirmOverlay = document.getElementById('delete-confirm-overlay');
  const confirmDeleteBtn = document.getElementById('confirm-delete');
  const confirmCancelBtn = document.getElementById('confirm-cancel');

  const projectForm = document.getElementById('project-form');
  const projectSlotEl = document.getElementById('project-slot');
  const addProjectBtn = document.getElementById('add-project');
  const deleteProjectBtn = document.getElementById('delete-project');
  const projectTitleEl = document.getElementById('project-title');
  const projectDescEl = document.getElementById('project-description');
  const projectImageEl = document.getElementById('project-image');
  const projectImageFileEl = document.getElementById('project-image-file');
  const uploadProjectImageBtn = document.getElementById('upload-project-image');
  const projectPreviewImageEl = document.getElementById('project-preview-image');
  const projectCategoryEl = document.getElementById('project-category');
  const projectTechEl = document.getElementById('project-tech');
  const projectTechPreviewEl = document.getElementById('project-tech-preview');
  const projectVisitEl = document.getElementById('project-visit');
  const projectResetBtn = document.getElementById('reset-project');
  const projectStatusEl = document.getElementById('project-status');
  const projectsListEl = document.getElementById('projects-list');

  const aboutForm = document.getElementById('about-form');
  const aboutImageUrlEl = document.getElementById('about-image-url');
  const aboutImageFileEl = document.getElementById('about-image-file');
  const uploadAboutImageBtn = document.getElementById('upload-about-image');
  const aboutStatusEl = document.getElementById('about-status');
  const aboutPreviewEl = document.getElementById('about-preview-image');

  let allMessages = [];
  let projectsById = {};
  let db = null;
  let storage = null;
  let hasStarted = false;
  let pendingDeleteId = null;
  let pendingResolver = null;
  let previouslyFocusedElement = null;

  const toFriendlyError = (error, fallbackText) => {
    const code = toSafeText(error && error.code).toLowerCase();
    if (code === 'permission-denied') {
      return `${fallbackText} You can still manage locally in this browser.`;
    }
    return fallbackText;
  };

  const toSafeText = (value) => String(value || '').trim();

  const DEFAULT_SLOT_COUNT = DEFAULT_PROJECTS.length;

  const escapeHtml = (value) =>
    String(value || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');

  const setStatus = (text) => {
    if (statusEl) statusEl.textContent = text;
  };

  const setAuthStatus = (text) => {
    if (authStatus) authStatus.textContent = text;
  };

  const setProjectStatus = (text) => {
    if (projectStatusEl) projectStatusEl.textContent = text;
  };

  const setAboutStatus = (text) => {
    if (aboutStatusEl) aboutStatusEl.textContent = text;
  };

  const loadLocalProjects = () => {
    try {
      const raw = localStorage.getItem(LOCAL_PROJECTS_KEY);
      if (!raw) return {};

      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {};
      }

      return parsed;
    } catch (_) {
      return {};
    }
  };

  const saveLocalProjects = () => {
    try {
      localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(projectsById));
    } catch (_) {
      // Ignore storage write errors to avoid blocking admin actions.
    }
  };

  const showDashboard = () => {
    if (authPanel) authPanel.hidden = true;
    if (dashboard) dashboard.hidden = false;
  };

  const showLogin = () => {
    if (authPanel) authPanel.hidden = false;
    if (dashboard) dashboard.hidden = true;
  };

  const isAuthenticated = () => sessionStorage.getItem(AUTH_KEY) === '1';

  const getAppDb = () => {
    if (!hasConfig) return null;
    const app = getApps().length ? getApp() : initializeApp(config);
    return getFirestore(app);
  };

  const getAppStorage = () => {
    if (!hasConfig) return null;
    const app = getApps().length ? getApp() : initializeApp(config);
    return getStorage(app);
  };

  const sanitizeFileName = (name) =>
    String(name || 'upload')
      .replace(/[^a-zA-Z0-9.-_]/g, '-')
      .replace(/-+/g, '-')
      .toLowerCase();

  const parseTechStackInput = (value) =>
    toSafeText(value)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

  const renderTechPreview = (items) => {
    if (!projectTechPreviewEl) return;

    const tags = Array.isArray(items) ? items : [];

    if (!tags.length) {
      projectTechPreviewEl.innerHTML = '<span class="stack-badge">No tags yet</span>';
      return;
    }

    projectTechPreviewEl.innerHTML = tags
      .map(
        (tag, index) =>
          `<span class="tech-chip">${escapeHtml(tag)}<button type="button" class="js-remove-tech" data-index="${index}" aria-label="Remove ${escapeHtml(tag)}">&times;</button></span>`
      )
      .join('');
  };

  const syncProjectPreviewImage = () => {
    if (!projectPreviewImageEl || !projectImageEl) return;
    const src = toSafeText(projectImageEl.value) || 'assets/images/soon.webp';
    projectPreviewImageEl.src = src;
  };

  const uploadImageToStorage = async (file, folder) => {
    if (!storage) {
      throw new Error('storage-not-configured');
    }

    const projectId = toSafeText(projectSlotEl ? projectSlotEl.value : 'slot-1') || 'slot-1';
    const fileName = sanitizeFileName(file.name);
    const safeProjectId = sanitizeFileName(projectId);
    const storagePath = `portfolio/${folder}/${safeProjectId}-${Date.now()}-${fileName}`;
    const storageRef = ref(storage, storagePath);

    await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
    return getDownloadURL(storageRef);
  };

  const toDateOrNull = (value) => {
    if (!value) return null;
    const date = value.toDate ? value.toDate() : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const formatDate = (createdAt) => {
    const date = toDateOrNull(createdAt);
    if (!date) return 'Unknown time';
    return date.toLocaleString();
  };

  const getTodayCount = (items) => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start);
    end.setDate(start.getDate() + 1);

    return items.filter((item) => {
      const date = toDateOrNull(item.createdAt || item.timestamp);
      if (!date) return false;
      return date >= start && date < end;
    }).length;
  };

  const closeConfirmDialog = (confirmed) => {
    if (!confirmOverlay) return;

    confirmOverlay.classList.remove('is-open');
    confirmOverlay.hidden = true;

    if (pendingResolver) {
      pendingResolver(Boolean(confirmed));
      pendingResolver = null;
    }

    const toFocus = previouslyFocusedElement;
    previouslyFocusedElement = null;
    if (toFocus && typeof toFocus.focus === 'function') {
      toFocus.focus();
    }
  };

  const openConfirmDialog = (messageId) => {
    if (!confirmOverlay || !confirmDeleteBtn || !confirmCancelBtn) {
      return Promise.resolve(window.confirm('Delete this message permanently?'));
    }

    pendingDeleteId = messageId;
    previouslyFocusedElement = document.activeElement;
    confirmOverlay.hidden = false;

    window.requestAnimationFrame(() => {
      confirmOverlay.classList.add('is-open');
      confirmCancelBtn.focus();
    });

    return new Promise((resolve) => {
      pendingResolver = resolve;
    });
  };

  const wireConfirmDialog = () => {
    if (!confirmOverlay || !confirmDeleteBtn || !confirmCancelBtn) return;

    confirmCancelBtn.addEventListener('click', () => {
      pendingDeleteId = null;
      closeConfirmDialog(false);
    });

    confirmDeleteBtn.addEventListener('click', () => {
      closeConfirmDialog(true);
    });

    confirmOverlay.addEventListener('click', (event) => {
      if (event.target === confirmOverlay) {
        pendingDeleteId = null;
        closeConfirmDialog(false);
      }
    });

    window.addEventListener('keydown', (event) => {
      if (!confirmOverlay.classList.contains('is-open')) return;
      if (event.key === 'Escape') {
        pendingDeleteId = null;
        closeConfirmDialog(false);
      }
    });
  };

  const cardTemplate = (message) => {
    const subject = escapeHtml(toSafeText(message.subject) || 'No subject');
    const safeName = escapeHtml(toSafeText(message.name) || 'No name');
    const safeEmail = escapeHtml(toSafeText(message.email) || 'No email');
    const safeBody = escapeHtml(toSafeText(message.message) || 'No message content');

    return `
      <article class="msg-card" data-id="${message.id}">
        <div class="msg-head">
          <div>
            <h3>${safeName}</h3>
            <p><a href="mailto:${safeEmail}">${safeEmail}</a></p>
          </div>
          <div class="msg-actions">
            <button type="button" class="btn btn--ghost btn--sm js-copy-email" data-email="${safeEmail}">Copy Email</button>
            <button type="button" class="btn btn--ghost btn--danger-soft btn--sm js-delete" data-id="${message.id}">Delete</button>
          </div>
        </div>
        <p class="msg-subject"><strong>Subject:</strong> ${subject}</p>
        <p class="msg-date"><strong>Received:</strong> ${formatDate(message.createdAt || message.timestamp)}</p>
        <pre class="msg-body">${safeBody}</pre>
      </article>
    `;
  };

  const renderMessages = (items) => {
    if (!listEl || !emptyEl) return;

    const queryText = toSafeText(searchEl ? searchEl.value : '').toLowerCase();
    const filtered = !queryText
      ? items
      : items.filter((m) => {
          const haystack = `${toSafeText(m.name)} ${toSafeText(m.email)} ${toSafeText(m.subject)} ${toSafeText(m.message)}`.toLowerCase();
          return haystack.includes(queryText);
        });

    const sortedItems = [...items].sort((a, b) => {
      const aDate = toDateOrNull(a.createdAt || a.timestamp);
      const bDate = toDateOrNull(b.createdAt || b.timestamp);
      return (bDate ? bDate.getTime() : 0) - (aDate ? aDate.getTime() : 0);
    });

    if (totalEl) totalEl.textContent = String(items.length);
    if (todayEl) todayEl.textContent = String(getTodayCount(items));

    if (!filtered.length) {
      listEl.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    const sortedFiltered = sortedItems.filter((m) => filtered.some((f) => f.id === m.id));
    listEl.innerHTML = sortedFiltered.map(cardTemplate).join('');
  };

  const attachMessageActions = () => {
    if (!listEl || !db) return;

    listEl.addEventListener('click', async (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;

      if (target.classList.contains('js-copy-email')) {
        const email = target.getAttribute('data-email') || '';
        if (!email) return;
        try {
          await navigator.clipboard.writeText(email);
          setStatus(`Copied ${email}`);
        } catch (_) {
          setStatus('Could not copy email.');
        }
      }

      if (target.classList.contains('js-delete')) {
        const id = target.getAttribute('data-id');
        if (!id) return;

        const ok = await openConfirmDialog(id);
        if (id !== pendingDeleteId) return;
        pendingDeleteId = null;
        if (!ok) return;

        try {
          await deleteDoc(doc(db, 'contactMessages', id));
          setStatus('Message deleted.');
        } catch (error) {
          console.error('Delete failed:', error);
          setStatus('Could not delete message. Check Firestore rules.');
        }
      }
    });
  };

  const wireExport = () => {
    if (!exportBtn) return;

    exportBtn.addEventListener('click', () => {
      const payload = allMessages.map((m) => ({
        id: m.id,
        name: toSafeText(m.name),
        email: toSafeText(m.email),
        subject: toSafeText(m.subject),
        message: toSafeText(m.message),
        createdAt: m.createdAt && m.createdAt.toDate ? m.createdAt.toDate().toISOString() : null,
      }));

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `contact-messages-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus('Exported messages as JSON.');
    });
  };

  const isDefaultProjectId = (projectId) => /^slot-([1-9]\d*)$/.test(projectId || '');

  const getDefaultProjectForSlot = (slot) => {
    const index = Math.max(1, Math.min(DEFAULT_SLOT_COUNT, Number(slot || 1))) - 1;
    return DEFAULT_PROJECTS[index];
  };

  const createNewProjectTemplate = (projectId) => ({
    slot: null,
    id: projectId,
    title: 'Not uploaded yet',
    description: 'Project details will be uploaded soon.',
    image: 'assets/images/soon.webp',
    category: 'python',
    techStack: ['JavaScript'],
    links: { visit: '' },
  });

  const normalizeProject = (projectId, value) => {
    const parsedSlot = Number(String(projectId || '').replace('slot-', ''));
    const hasDefault = isDefaultProjectId(projectId) && Number.isFinite(parsedSlot) && parsedSlot >= 1 && parsedSlot <= DEFAULT_SLOT_COUNT;
    const fallback = hasDefault ? getDefaultProjectForSlot(parsedSlot) : createNewProjectTemplate(projectId);
    const safe = value || {};

    return {
      slot: hasDefault ? parsedSlot : null,
      id: toSafeText(safe.id) || fallback.id || projectId,
      title: toSafeText(safe.title) || fallback.title,
      description: toSafeText(safe.description) || fallback.description,
      image: toSafeText(safe.image) || fallback.image,
      category: toSafeText(safe.category) || fallback.category,
      techStack: Array.isArray(safe.techStack) ? safe.techStack.map((t) => toSafeText(t)).filter(Boolean) : fallback.techStack,
      links: {
        visit: toSafeText(safe.links && safe.links.visit ? safe.links.visit : safe.visit || fallback.links.visit),
      },
    };
  };

  const getProjectLabel = (projectId, project) => {
    if (isDefaultProjectId(projectId)) {
      const slot = Number(String(projectId).replace('slot-', ''));
      return `Project ${slot}${project && project.title ? ` - ${project.title}` : ''}`;
    }

    return project && project.title ? project.title : projectId;
  };

  const projectCardTemplate = (project) => {
    const tags = project.techStack.map((tag) => `<span class="stack-badge">${escapeHtml(tag)}</span>`).join('');
    const heading = project.slot ? `Project ${project.slot}: ${escapeHtml(project.title)}` : `Custom: ${escapeHtml(project.title)}`;
    const projectDocId = project.slot ? `slot-${project.slot}` : project.id;
    const canDelete = !isDefaultProjectId(projectDocId);
    const actionButton = canDelete
      ? `<button type="button" class="btn btn--danger-soft btn--sm js-delete-project-card" data-id="${escapeHtml(projectDocId)}">Delete</button>`
      : `<button type="button" class="btn btn--ghost btn--sm js-reset-project-card" data-id="${escapeHtml(projectDocId)}">Reset Default</button>`;

    return `
      <article class="project-item">
        <div class="msg-head">
        <h3>${heading}</h3>
          <div class="msg-actions">
            <button type="button" class="btn btn--ghost btn--sm js-edit-project-card" data-id="${escapeHtml(projectDocId)}">Edit</button>
            ${actionButton}
          </div>
        </div>
        <p class="project-meta">Category: ${escapeHtml(project.category.toUpperCase())}</p>
        <p class="project-meta">Image: ${escapeHtml(project.image)}</p>
        <p class="project-meta">Visit: ${escapeHtml(project.links.visit || 'Not set')}</p>
        <p>${escapeHtml(project.description)}</p>
        <div class="stack-badges">${tags || '<span class="stack-badge">No tech tags</span>'}</div>
      </article>
    `;
  };

  const getSortedProjectIds = () => {
    const ids = Object.keys(projectsById);
    return ids.sort((a, b) => {
      const aDefault = isDefaultProjectId(a);
      const bDefault = isDefaultProjectId(b);
      if (aDefault && bDefault) {
        return Number(a.replace('slot-', '')) - Number(b.replace('slot-', ''));
      }
      if (aDefault) return -1;
      if (bDefault) return 1;
      return a.localeCompare(b);
    });
  };

  const ensureDefaultProjectsExist = () => {
    for (let slot = 1; slot <= DEFAULT_SLOT_COUNT; slot += 1) {
      const projectId = `slot-${slot}`;
      if (!projectsById[projectId]) {
        projectsById[projectId] = {};
      }
    }
  };

  const renderProjectSelector = () => {
    if (!projectSlotEl) return;

    const previous = toSafeText(projectSlotEl.value);
    const ids = getSortedProjectIds();

    projectSlotEl.innerHTML = ids
      .map((projectId) => {
        const normalized = normalizeProject(projectId, projectsById[projectId]);
        return `<option value="${escapeHtml(projectId)}">${escapeHtml(getProjectLabel(projectId, normalized))}</option>`;
      })
      .join('');

    if (!ids.length) return;

    const next = ids.includes(previous) ? previous : ids[0];
    projectSlotEl.value = next;

    if (deleteProjectBtn) {
      deleteProjectBtn.disabled = isDefaultProjectId(next);
    }
  };

  const renderProjectsList = () => {
    if (!projectsListEl) return;

    const normalized = getSortedProjectIds().map((projectId) => normalizeProject(projectId, projectsById[projectId]));

    projectsListEl.innerHTML = normalized.map(projectCardTemplate).join('');
  };

  const fillProjectForm = (projectId) => {
    const project = normalizeProject(projectId, projectsById[projectId]);

    if (projectTitleEl) projectTitleEl.value = project.title;
    if (projectDescEl) projectDescEl.value = project.description;
    if (projectImageEl) projectImageEl.value = project.image;
    if (projectCategoryEl) projectCategoryEl.value = project.category;
    if (projectTechEl) projectTechEl.value = project.techStack.join(', ');
    if (projectVisitEl) projectVisitEl.value = project.links.visit;
    syncProjectPreviewImage();
    renderTechPreview(project.techStack);

    if (deleteProjectBtn) {
      deleteProjectBtn.disabled = isDefaultProjectId(projectId);
    }
  };

  const wireTabs = () => {
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-target');
        if (!target) return;

        tabs.forEach((btn) => {
          btn.classList.remove('is-active');
          btn.setAttribute('aria-selected', 'false');
        });
        sections.forEach((section) => section.classList.remove('is-active'));

        tab.classList.add('is-active');
        tab.setAttribute('aria-selected', 'true');

        const sectionEl = document.getElementById(target);
        if (sectionEl) sectionEl.classList.add('is-active');
      });
    });
  };

  const wireProjectEditor = () => {
    if (!projectSlotEl || !projectForm) return;

    if (projectImageEl) {
      projectImageEl.addEventListener('input', () => {
        syncProjectPreviewImage();
      });
    }

    if (projectTechEl) {
      projectTechEl.addEventListener('input', () => {
        renderTechPreview(parseTechStackInput(projectTechEl.value));
      });
    }

    if (projectTechPreviewEl) {
      projectTechPreviewEl.addEventListener('click', (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement) || !target.classList.contains('js-remove-tech')) return;

        const index = Number(target.getAttribute('data-index'));
        const tags = parseTechStackInput(projectTechEl ? projectTechEl.value : '');
        if (!Number.isInteger(index) || index < 0 || index >= tags.length) return;

        tags.splice(index, 1);
        if (projectTechEl) projectTechEl.value = tags.join(', ');
        renderTechPreview(tags);
      });
    }

    document.querySelectorAll('.js-tech-quick').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tech = toSafeText(btn.getAttribute('data-tech'));
        if (!tech || !projectTechEl) return;

        const tags = parseTechStackInput(projectTechEl.value);
        if (!tags.some((item) => item.toLowerCase() === tech.toLowerCase())) {
          tags.push(tech);
        }

        projectTechEl.value = tags.join(', ');
        renderTechPreview(tags);
      });
    });

    if (uploadProjectImageBtn && projectImageFileEl) {
      uploadProjectImageBtn.addEventListener('click', async () => {
        const file = projectImageFileEl.files && projectImageFileEl.files[0];
        if (!file) {
          setProjectStatus('Please choose a local image first.');
          return;
        }

        if (!file.type.startsWith('image/')) {
          setProjectStatus('Only image files are allowed.');
          return;
        }

        setProjectStatus('Uploading project image...');

        try {
          const url = await uploadImageToStorage(file, 'projects');
          if (projectImageEl) projectImageEl.value = url;
          syncProjectPreviewImage();
          setProjectStatus('Project image uploaded. Save project to apply it.');
        } catch (error) {
          console.error('Project image upload failed:', error);
          setProjectStatus(toFriendlyError(error, 'Could not upload project image to cloud.'));
        }
      });
    }

    projectSlotEl.addEventListener('change', () => {
      fillProjectForm(toSafeText(projectSlotEl.value));
      setProjectStatus('Loaded project data.');
    });

    if (addProjectBtn) {
      addProjectBtn.addEventListener('click', () => {
        const newId = `project-${Date.now()}`;
        projectsById[newId] = createNewProjectTemplate(newId);
        saveLocalProjects();
        renderProjectSelector();
        if (projectSlotEl) projectSlotEl.value = newId;
        fillProjectForm(newId);
        renderProjectsList();
        setProjectStatus('New project created. Fill details and click Save Project.');
      });
    }

    if (deleteProjectBtn) {
      deleteProjectBtn.addEventListener('click', async () => {
        const projectId = toSafeText(projectSlotEl.value);
        if (!projectId || isDefaultProjectId(projectId)) {
          setProjectStatus('Default projects cannot be deleted. Use Reset Default instead.');
          return;
        }

        if (!window.confirm('Delete this custom project? This action cannot be undone.')) {
          return;
        }

        if (!db) {
          delete projectsById[projectId];
          saveLocalProjects();
          renderProjectSelector();
          fillProjectForm(toSafeText(projectSlotEl.value));
          renderProjectsList();
          setProjectStatus('Custom project removed locally.');
          return;
        }

        try {
          await deleteDoc(doc(db, 'portfolioProjects', projectId));
          delete projectsById[projectId];
          ensureDefaultProjectsExist();
          saveLocalProjects();
          renderProjectSelector();
          fillProjectForm(toSafeText(projectSlotEl.value));
          renderProjectsList();
          setProjectStatus('Custom project deleted.');
        } catch (error) {
          console.error('Project delete failed:', error);
          setProjectStatus(toFriendlyError(error, 'Could not delete project from cloud.'));
        }
      });
    }

    if (projectsListEl) {
      projectsListEl.addEventListener('click', async (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;

        const editBtn = target.closest('.js-edit-project-card');
        if (editBtn instanceof HTMLElement) {
          const projectId = toSafeText(editBtn.getAttribute('data-id'));
          if (!projectId) return;

          if (projectSlotEl) projectSlotEl.value = projectId;
          fillProjectForm(projectId);
          setProjectStatus(`Editing ${projectId}.`);
          projectTitleEl && projectTitleEl.focus();
          return;
        }

        const deleteBtn = target.closest('.js-delete-project-card');
        if (deleteBtn instanceof HTMLElement) {
          const projectId = toSafeText(deleteBtn.getAttribute('data-id'));
          if (!projectId || isDefaultProjectId(projectId)) return;

          if (!window.confirm('Delete this custom project? This action cannot be undone.')) {
            return;
          }

          if (!db) {
            delete projectsById[projectId];
            ensureDefaultProjectsExist();
            saveLocalProjects();
            renderProjectSelector();
            fillProjectForm(toSafeText(projectSlotEl ? projectSlotEl.value : 'slot-1'));
            renderProjectsList();
            setProjectStatus('Custom project removed locally.');
            return;
          }

          try {
            await deleteDoc(doc(db, 'portfolioProjects', projectId));
            delete projectsById[projectId];
            ensureDefaultProjectsExist();
            saveLocalProjects();
            renderProjectSelector();
            fillProjectForm(toSafeText(projectSlotEl ? projectSlotEl.value : 'slot-1'));
            renderProjectsList();
            setProjectStatus('Custom project deleted.');
          } catch (error) {
            console.error('Project delete failed:', error);
            setProjectStatus(toFriendlyError(error, 'Could not delete project from cloud.'));
          }
          return;
        }

        const resetBtn = target.closest('.js-reset-project-card');
        if (resetBtn instanceof HTMLElement && projectResetBtn) {
          const projectId = toSafeText(resetBtn.getAttribute('data-id'));
          if (!projectId || !isDefaultProjectId(projectId)) return;

          if (projectSlotEl) projectSlotEl.value = projectId;
          projectResetBtn.click();
        }
      });
    }

    projectForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const projectId = toSafeText(projectSlotEl.value);
      const title = toSafeText(projectTitleEl ? projectTitleEl.value : '');
      const description = toSafeText(projectDescEl ? projectDescEl.value : '');
      const image = toSafeText(projectImageEl ? projectImageEl.value : '');
      const category = toSafeText(projectCategoryEl ? projectCategoryEl.value : '');
      const techStack = parseTechStackInput(projectTechEl ? projectTechEl.value : '');
      const visit = toSafeText(projectVisitEl ? projectVisitEl.value : '');

      if (!title || !description || !image || !category) {
        setProjectStatus('Please fill title, description, image, and category.');
        return;
      }

      if (!db) {
        projectsById[projectId] = {
          ...projectsById[projectId],
          id: projectId,
          title,
          description,
          image,
          category,
          techStack,
          links: { visit },
        };

        saveLocalProjects();
        renderProjectSelector();
        if (projectSlotEl) projectSlotEl.value = projectId;
        renderProjectsList();
        setProjectStatus('Saved locally, but Firebase is not connected.');
        return;
      }

      const slot = isDefaultProjectId(projectId) ? Number(projectId.replace('slot-', '')) : null;
      const fallback = slot ? getDefaultProjectForSlot(slot) : null;

      try {
        await setDoc(doc(db, 'portfolioProjects', projectId), {
          ...(slot ? { slot } : {}),
          id: fallback ? fallback.id : projectId,
          title,
          description,
          image,
          category,
          techStack,
          links: { visit },
          updatedAt: serverTimestamp(),
        }, { merge: true });

        projectsById[projectId] = {
          ...(projectsById[projectId] || {}),
          ...(slot ? { slot } : {}),
          id: fallback ? fallback.id : projectId,
          title,
          description,
          image,
          category,
          techStack,
          links: { visit },
        };

        saveLocalProjects();
        renderProjectSelector();
        if (projectSlotEl) projectSlotEl.value = projectId;
        renderProjectsList();

        setProjectStatus('Project saved.');
        setStatus(`Project ${projectId} updated.`);
      } catch (error) {
        console.error('Project save failed:', error);
        projectsById[projectId] = {
          ...(projectsById[projectId] || {}),
          ...(slot ? { slot } : {}),
          id: fallback ? fallback.id : projectId,
          title,
          description,
          image,
          category,
          techStack,
          links: { visit },
        };
        saveLocalProjects();
        renderProjectSelector();
        if (projectSlotEl) projectSlotEl.value = projectId;
        renderProjectsList();
        setProjectStatus(toFriendlyError(error, 'Cloud save blocked. Changes were saved locally in this browser.'));
      }
    });

    if (projectResetBtn) {
      projectResetBtn.addEventListener('click', async () => {
        const projectId = toSafeText(projectSlotEl.value);

        if (!isDefaultProjectId(projectId)) {
          setProjectStatus('Reset is only for default projects. Use Delete Project for custom ones.');
          return;
        }

        if (!db) {
          delete projectsById[projectId];
          ensureDefaultProjectsExist();
          saveLocalProjects();
          fillProjectForm(projectId);
          renderProjectSelector();
          if (projectSlotEl) projectSlotEl.value = projectId;
          renderProjectsList();
          setProjectStatus('Default project reset locally.');
          return;
        }

        try {
          await deleteDoc(doc(db, 'portfolioProjects', projectId));
          delete projectsById[projectId];
          ensureDefaultProjectsExist();
          saveLocalProjects();
          renderProjectSelector();
          if (projectSlotEl) projectSlotEl.value = projectId;
          fillProjectForm(projectId);
          renderProjectsList();
          setProjectStatus('Default project reset.');
          setStatus(`${projectId} reset.`);
        } catch (error) {
          console.error('Project reset failed:', error);
          delete projectsById[projectId];
          ensureDefaultProjectsExist();
          saveLocalProjects();
          renderProjectSelector();
          if (projectSlotEl) projectSlotEl.value = projectId;
          fillProjectForm(projectId);
          renderProjectsList();
          setProjectStatus(toFriendlyError(error, 'Cloud reset blocked. Default was restored locally.'));
        }
      });
    }

    ensureDefaultProjectsExist();
    renderProjectSelector();
    fillProjectForm(toSafeText(projectSlotEl.value));
    renderProjectsList();
  };

  const wireAboutEditor = () => {
    if (!aboutForm || !aboutImageUrlEl || !db) return;

    aboutImageUrlEl.addEventListener('input', () => {
      if (aboutPreviewEl) aboutPreviewEl.src = aboutImageUrlEl.value.trim() || 'assets/images/photo.jpeg';
    });

    if (uploadAboutImageBtn && aboutImageFileEl) {
      uploadAboutImageBtn.addEventListener('click', async () => {
        const file = aboutImageFileEl.files && aboutImageFileEl.files[0];
        if (!file) {
          setAboutStatus('Please choose a local image first.');
          return;
        }

        if (!file.type.startsWith('image/')) {
          setAboutStatus('Only image files are allowed.');
          return;
        }

        setAboutStatus('Uploading About image...');

        try {
          const fileName = sanitizeFileName(file.name);
          const storageRef = ref(storage, `portfolio/about/about-${Date.now()}-${fileName}`);
          await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
          const url = await getDownloadURL(storageRef);

          aboutImageUrlEl.value = url;
          if (aboutPreviewEl) aboutPreviewEl.src = url;
          setAboutStatus('About image uploaded. Save About image to apply it.');
        } catch (error) {
          console.error('About image upload failed:', error);
          setAboutStatus(toFriendlyError(error, 'Could not upload About image to cloud.'));
        }
      });
    }

    aboutForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const aboutImage = toSafeText(aboutImageUrlEl.value);

      if (!aboutImage) {
        setAboutStatus('Please provide a valid image path or URL.');
        return;
      }

      try {
        await setDoc(doc(db, 'siteSettings', 'about'), {
          aboutImage,
          updatedAt: serverTimestamp(),
        }, { merge: true });

        setAboutStatus('About image saved.');
        setStatus('About section image updated.');
      } catch (error) {
        console.error('About image save failed:', error);
        setAboutStatus(toFriendlyError(error, 'Could not save About image to cloud.'));
      }
    });
  };

  const startMessages = () => {
    if (!db) return;

    const messagesRef = collection(db, 'contactMessages');
    onSnapshot(
      messagesRef,
      (snapshot) => {
        allMessages = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        renderMessages(allMessages);
      },
      (error) => {
        console.error('Messages snapshot error:', error);
        setStatus(`Failed to load messages: ${error.code || 'unknown error'}`);
      }
    );
  };

  const startProjects = () => {
    projectsById = loadLocalProjects();
    ensureDefaultProjectsExist();
    renderProjectSelector();
    fillProjectForm(toSafeText(projectSlotEl ? projectSlotEl.value : 'slot-1'));
    renderProjectsList();

    if (!db) return;

    const projectsRef = collection(db, 'portfolioProjects');
    onSnapshot(
      projectsRef,
      (snapshot) => {
        const map = {};
        snapshot.docs.forEach((projectDoc) => {
          const data = projectDoc.data() || {};
          map[String(projectDoc.id)] = data;
        });

        projectsById = map;
        ensureDefaultProjectsExist();
        saveLocalProjects();
        renderProjectSelector();
        fillProjectForm(toSafeText(projectSlotEl ? projectSlotEl.value : 'slot-1'));
        renderProjectsList();
      },
      (error) => {
        console.error('Projects snapshot error:', error);
        setProjectStatus(toFriendlyError(error, 'Cloud projects are unavailable right now.'));

        ensureDefaultProjectsExist();
        renderProjectSelector();
        fillProjectForm(toSafeText(projectSlotEl ? projectSlotEl.value : 'slot-1'));
        renderProjectsList();
      }
    );
  };

  const startAbout = async () => {
    if (!db || !aboutImageUrlEl) return;

    try {
      const aboutSnap = await getDoc(doc(db, 'siteSettings', 'about'));
      const data = aboutSnap.exists() ? aboutSnap.data() : {};
      const image = toSafeText(data.aboutImage) || 'assets/images/photo.jpeg';
      aboutImageUrlEl.value = image;
      if (aboutPreviewEl) aboutPreviewEl.src = image;
    } catch (error) {
      console.error('About load failed:', error);
      setAboutStatus(toFriendlyError(error, 'Could not load About image from cloud.'));
    }
  };

  const startDashboard = () => {
    if (hasStarted) return;
    hasStarted = true;

    if (!hasConfig) {
      setStatus(`Firebase config missing: ${missingConfigKeys.join(', ')}.`);
      return;
    }

    db = getAppDb();
    storage = getAppStorage();
    wireTabs();
    wireConfirmDialog();
    attachMessageActions();
    wireExport();
    wireProjectEditor();
    wireAboutEditor();

    if (searchEl) {
      searchEl.addEventListener('input', () => renderMessages(allMessages));
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        renderMessages(allMessages);
        setStatus('Messages refreshed.');
      });
    }

    startMessages();
    startProjects();
    startAbout();

    setStatus('Manage dashboard connected.');
  };

  if (authForm) {
    authForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const idValue = String(adminIdInput ? adminIdInput.value : '').trim();
      const passwordValue = String(adminPasswordInput ? adminPasswordInput.value : '');

      if (idValue === ADMIN_ID && passwordValue === ADMIN_PASSWORD) {
        sessionStorage.setItem(AUTH_KEY, '1');
        setAuthStatus('Login successful.');
        showDashboard();
        startDashboard();
      } else {
        setAuthStatus('Invalid admin ID or password.');
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem(AUTH_KEY);
      showLogin();
      setAuthStatus('You have been logged out.');
      if (adminPasswordInput) adminPasswordInput.value = '';
      if (adminIdInput) adminIdInput.focus();
    });
  }

  if (isAuthenticated()) {
    showDashboard();
    startDashboard();
  } else {
    showLogin();
    if (adminIdInput) adminIdInput.focus();
  }
})();