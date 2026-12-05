(function () {
  'use strict';

  let firebaseLoader = null;

  function loadFirebaseModules() {
    if (!firebaseLoader) {
      firebaseLoader = Promise.all([
        import('https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js'),
      ]);
    }

    return firebaseLoader;
  }

  async function getDb() {
    const config = window.FIREBASE_CONFIG || null;
    if (!config || !config.apiKey || !config.projectId || !config.appId) {
      return null;
    }

    const [appModule, firestoreModule] = await loadFirebaseModules();
    const app = appModule.getApps().length
      ? appModule.getApp()
      : appModule.initializeApp(config);

    return {
      db: firestoreModule.getFirestore(app),
      firestoreModule,
    };
  }

  function applyAboutImage(url) {
    const aboutImage = document.getElementById('about-image');
    if (!aboutImage) return;

    const safeUrl = String(url || '').trim();
    if (!safeUrl) return;
    aboutImage.src = safeUrl;
  }

  async function initSiteSettings() {
    try {
      const context = await getDb();
      if (!context) return;

      const { db, firestoreModule } = context;
      const aboutDoc = await firestoreModule.getDoc(
        firestoreModule.doc(db, 'siteSettings', 'about')
      );
      if (!aboutDoc.exists()) return;

      const data = aboutDoc.data() || {};
      applyAboutImage(data.aboutImage);
    } catch (error) {
      console.error('Failed to load site settings:', error);
    }
  }

  document.addEventListener('DOMContentLoaded', initSiteSettings);
})();