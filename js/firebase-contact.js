/* =========================================
   FIREBASE-CONTACT.JS
   Real contact form submission to Firestore.

   1. Create a Firebase project.
   2. Enable Firestore Database.
   3. In your page, define window.FIREBASE_CONFIG before this script runs.
   ========================================= */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js';
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js';

(function () {
  'use strict';

  const form = document.getElementById('contact-form');
  const toast = document.getElementById('toast');
  const submitButton = form ? form.querySelector('.form-submit') : null;

  if (!form) return;

  const defaultButtonHtml = submitButton ? submitButton.innerHTML : '';

  const showToast = (message) => {
    if (!toast) return;
    const messageEl = toast.querySelector('.toast__message');
    if (messageEl) messageEl.textContent = message;
    toast.classList.add('is-visible');
    setTimeout(() => toast.classList.remove('is-visible'), 4200);
  };

  const injectPopupStyles = () => {
    if (document.getElementById('send-success-popup-styles')) return;

    const style = document.createElement('style');
    style.id = 'send-success-popup-styles';
    style.textContent = `
      #send-success-overlay {
        position: fixed;
        inset: 0;
        background: radial-gradient(circle at 50% 50%, rgba(83, 245, 158, 0.22), rgba(2, 8, 20, 0.64));
        backdrop-filter: blur(6px);
        opacity: 0;
        pointer-events: none;
        transition: opacity 260ms ease;
        z-index: 9998;
      }

      #send-success-overlay.is-visible {
        opacity: 1;
      }

      #send-success-popup {
        position: fixed;
        left: 50%;
        top: 50%;
        width: min(92vw, 520px);
        transform: translate(-50%, -50%) scale(0.82);
        padding: 28px 28px 24px;
        border-radius: 26px;
        border: 1px solid rgba(255, 255, 255, 0.26);
        background: linear-gradient(155deg, rgba(10, 22, 42, 0.94), rgba(8, 30, 26, 0.92));
        box-shadow: 0 24px 80px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(116, 255, 186, 0.14) inset;
        opacity: 0;
        pointer-events: none;
        transition: opacity 300ms ease, transform 360ms cubic-bezier(0.18, 0.84, 0.2, 1);
        z-index: 9999;
      }

      #send-success-popup.is-visible {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }

      #send-success-popup .popup-icon {
        width: 66px;
        height: 66px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        margin: 0 auto 16px;
        color: #d9ffe8;
        background: radial-gradient(circle at 30% 30%, rgba(130, 255, 194, 0.65), rgba(18, 88, 63, 0.95));
        box-shadow: 0 8px 26px rgba(61, 255, 168, 0.4);
        animation: popupPulse 1.35s ease;
      }

      #send-success-popup .popup-title {
        margin: 0;
        font-size: clamp(1.45rem, 3vw, 1.9rem);
        line-height: 1.15;
        text-align: center;
        color: #f8fffb;
        font-weight: 700;
      }

      #send-success-popup .popup-subtitle {
        margin: 10px 0 0;
        text-align: center;
        color: rgba(230, 255, 243, 0.84);
        font-size: clamp(0.92rem, 1.8vw, 1.02rem);
        letter-spacing: 0.01em;
      }

      @keyframes popupPulse {
        0% { transform: scale(0.88); }
        40% { transform: scale(1.08); }
        100% { transform: scale(1); }
      }
    `;

    document.head.appendChild(style);
  };

  const showCenterPopup = (message) => {
    injectPopupStyles();

    let overlay = document.getElementById('send-success-overlay');
    let popup = document.getElementById('send-success-popup');

    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'send-success-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(overlay);
    }

    if (!popup) {
      popup = document.createElement('section');
      popup.id = 'send-success-popup';
      popup.setAttribute('role', 'status');
      popup.setAttribute('aria-live', 'polite');
      popup.setAttribute('aria-atomic', 'true');
      popup.innerHTML = `
        <div class="popup-icon" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
        </div>
        <h3 class="popup-title">Message Sent</h3>
        <p class="popup-subtitle"></p>
      `;
      document.body.appendChild(popup);
    }

    const subtitle = popup.querySelector('.popup-subtitle');
    if (subtitle) subtitle.textContent = message;

    overlay.classList.add('is-visible');
    popup.classList.add('is-visible');

    window.clearTimeout(showCenterPopup._timer);
    showCenterPopup._timer = window.setTimeout(() => {
      popup.classList.remove('is-visible');
      overlay.classList.remove('is-visible');
    }, 2300);
  };

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const setSubmitting = (isSubmitting) => {
    if (!submitButton) return;
    submitButton.disabled = isSubmitting;
    submitButton.textContent = isSubmitting ? 'Sending...' : '';
    if (!isSubmitting) submitButton.innerHTML = defaultButtonHtml;
  };

  const firebaseConfig = window.FIREBASE_CONFIG || null;
  const requiredConfigKeys = ['apiKey', 'projectId', 'appId'];

  const missingConfigKeys = !firebaseConfig
    ? requiredConfigKeys
    : requiredConfigKeys.filter(
        (key) =>
          typeof firebaseConfig[key] !== 'string' ||
          firebaseConfig[key].trim().length === 0
      );

  const hasConfig = missingConfigKeys.length === 0;

  let db = null;

  if (hasConfig) {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
  } else {
    console.warn(
      `Firebase contact form is not configured. Missing keys: ${missingConfigKeys.join(', ')}`
    );
  }

  form.querySelectorAll('.glass-input').forEach((field) => {
    field.addEventListener('input', () => field.classList.remove('is-error'));
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const nameField = form.querySelector('#name');
    const emailField = form.querySelector('#email');
    const subjectField = form.querySelector('#subject');
    const messageField = form.querySelector('#message');
    const trapField = form.querySelector('#website');

    if (!nameField || !emailField || !messageField) {
      showToast('Contact form is missing required fields.');
      return;
    }

    // Honeypot trap: silently accept bot submit and do nothing.
    if (trapField && trapField.value.trim()) {
      form.reset();
      showToast('Message sent successfully.');
      return;
    }

    const name = nameField.value.trim();
    const email = emailField.value.trim();
    const subject = subjectField ? subjectField.value.trim() : '';
    const message = messageField.value.trim();

    let valid = true;

    [nameField, emailField, messageField].forEach((field) => {
      const empty = !field.value.trim();
      field.classList.toggle('is-error', empty);
      if (empty) valid = false;
    });

    if (email && !isValidEmail(email)) {
      emailField.classList.add('is-error');
      valid = false;
    }

    if (!valid) {
      showToast('Please fill in all required fields correctly.');
      return;
    }

    if (!db) {
      showToast(`Firebase config missing: ${missingConfigKeys.join(', ')}`);
      return;
    }

    const lastSubmitAt = Number(localStorage.getItem('contact_last_submit_ms') || 0);
    const now = Date.now();
    if (now - lastSubmitAt < 15000) {
      showToast('Please wait a few seconds before sending another message.');
      return;
    }

    try {
      setSubmitting(true);

      await addDoc(collection(db, 'contactMessages'), {
        name,
        email,
        subject,
        message,
        source: 'portfolio-web',
        createdAt: serverTimestamp(),
      });

      localStorage.setItem('contact_last_submit_ms', String(Date.now()));
      form.reset();
      showCenterPopup('Message sent successfully.');
    } catch (error) {
      console.error('Failed to send contact message:', error);
      const code = error && typeof error.code === 'string' ? error.code : 'unknown';
      let message = 'Send failed. Please try again.';

      if (code === 'permission-denied') {
        message = 'Send blocked by Firestore rules (permission-denied).';
      } else if (code === 'unavailable') {
        message = 'Network issue. Please check your internet and retry.';
      } else if (code === 'not-found') {
        message = 'Firestore database not found. Create Firestore in Firebase Console.';
      } else if (code === 'failed-precondition') {
        message = 'Firestore is not ready. Enable Firestore Database first.';
      } else if (code === 'invalid-argument') {
        message = 'Invalid message data. Please check form values.';
      }

      showToast(`${message} (${code})`);
    } finally {
      setSubmitting(false);
    }
  });
})();
