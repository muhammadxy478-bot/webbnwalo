/**
 * ============================================================================
 * LUMIXATECH — INTERACTIVE SCRIPT
 * Clean, well-commented code for:
 *   1. "Website Bnwalo!" voice playback (Custom MP3 + Web Speech API fallback)
 *   2. Running-man intro sequence, mute/replay controls & smooth zoom-fade exit
 *   3. Main website navigation, portfolio filtering, pricing pre-fill & form
 * ============================================================================
 */

/* ----------------------------------------------------------------------------
   EASY CUSTOMIZATION CONFIG — Edit text, timing, voice, or WhatsApp here!
   ---------------------------------------------------------------------------- */
const AGENCY_CONFIG = {
  spokenPhrase: 'Website Bnwalo!',
  // Preferred voice accent order (Hindi, Urdu, Indian English, then English fallbacks)
  preferredLangs: ['hi-IN', 'ur-PK', 'ur-IN', 'en-IN', 'en-GB', 'en-US'],
  speechPitch: 1.24,      // Higher pitch for energetic, friendly delivery (0.5 - 2.0)
  speechRate: 1.04,       // Brisk, confident pace (0.5 - 2.0)
  speechVolume: 1.0,
  sprintDurationMs: 1350, // Must match --sprint-duration in styles.css
  autoExitDelayMs: 2800,  // Time after runner stops before auto-revealing main site
  whatsappNumber: '923001234567', // Replace with your WhatsApp number (no + or spaces)
};

document.addEventListener('DOMContentLoaded', () => {
  // DOM References — Intro Overlay
  const body = document.body;
  const introOverlay = document.getElementById('introOverlay');
  const introStartGate = document.getElementById('introStartGate');
  const startIntroBtn = document.getElementById('startIntroBtn');
  const introStage = document.getElementById('introStage');
  const introExitBar = document.getElementById('introExitBar');
  const autoEnterProgress = document.getElementById('autoEnterProgress');
  const enterSiteBtn = document.getElementById('enterSiteBtn');
  const introSkipTopBtn = document.getElementById('introSkipTopBtn');
  const introMuteBtn = document.getElementById('introMuteBtn');
  const introReplaySoundBtn = document.getElementById('introReplaySoundBtn');
  const customVoiceAudio = document.getElementById('customVoiceAudio');

  // DOM References — Main Website
  const navReplayIntroBtn = document.getElementById('navReplayIntroBtn');
  const footerReplayIntroBtn = document.getElementById('footerReplayIntroBtn');
  const cornerSoundReplayBtn = document.getElementById('cornerSoundReplayBtn');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const portfolioCards = document.querySelectorAll('.portfolio-card');
  const leadForm = document.getElementById('leadForm');
  const formFeedback = document.getElementById('formFeedback');
  const leadService = document.getElementById('leadService');
  const leadMessage = document.getElementById('leadMessage');
  const currentYearEl = document.getElementById('currentYear');

  // State
  let isMuted = false;
  let introStarted = false;
  let introFinished = false;
  let customAudioFailed = false;
  let availableVoices = [];
  let sprintTimer = null;
  let autoExitTimer = null;
  let audioCtx = null;

  if (currentYearEl) {
    currentYearEl.textContent = new Date().getFullYear();
  }

  /* ==========================================================================
     1. VOICE & SOUND EFFECTS ENGINE
     ========================================================================== */

  // Track if the optional custom MP3 file ("website-bnwalo.mp3") fails to load
  if (customVoiceAudio) {
    customVoiceAudio.addEventListener('error', () => {
      customAudioFailed = true;
    });
    const sourceEl = customVoiceAudio.querySelector('source');
    if (sourceEl) {
      sourceEl.addEventListener('error', () => {
        customAudioFailed = true;
      });
    }
  }

  // Load Web Speech API voices (some browsers populate voices asynchronously)
  function loadSpeechVoices() {
    if (!('speechSynthesis' in window)) return;
    availableVoices = window.speechSynthesis.getVoices();
  }

  loadSpeechVoices();
  if ('speechSynthesis' in window && 'onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = loadSpeechVoices;
  }

  // Pick the closest Hindi / Urdu / Indian English voice available on the user's device
  function selectBestVoice() {
    if (!availableVoices.length && 'speechSynthesis' in window) {
      availableVoices = window.speechSynthesis.getVoices();
    }
    if (!availableVoices.length) return null;

    for (const langCode of AGENCY_CONFIG.preferredLangs) {
      const exact = availableVoices.find(
        (v) => v.lang && v.lang.toLowerCase() === langCode.toLowerCase()
      );
      if (exact) return exact;

      const prefix = langCode.split('-')[0].toLowerCase();
      const partial = availableVoices.find(
        (v) => v.lang && v.lang.toLowerCase().startsWith(prefix)
      );
      if (partial) return partial;
    }

    return availableVoices[0] || null;
  }

  // Speak "Website Bnwalo!" using the browser's Web Speech API
  function speakWithWebSpeech() {
    if (isMuted || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(AGENCY_CONFIG.spokenPhrase);
      const chosenVoice = selectBestVoice();

      if (chosenVoice) {
        utterance.voice = chosenVoice;
        utterance.lang = chosenVoice.lang;
      } else {
        utterance.lang = 'hi-IN';
      }

      utterance.pitch = AGENCY_CONFIG.speechPitch;
      utterance.rate = AGENCY_CONFIG.speechRate;
      utterance.volume = AGENCY_CONFIG.speechVolume;

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Web Speech API playback skipped:', err);
    }
  }

  // Play custom MP3 if provided; seamlessly fall back to Web Speech API otherwise
  function playWebsiteBnwaloVoice() {
    if (isMuted) return;

    const canTryCustomAudio =
      customVoiceAudio &&
      !customAudioFailed &&
      customVoiceAudio.networkState !== HTMLMediaElement.NETWORK_NO_SOURCE;

    if (canTryCustomAudio) {
      try {
        customVoiceAudio.currentTime = 0;
        const playPromise = customVoiceAudio.play();

        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            customAudioFailed = true;
            speakWithWebSpeech();
          });
        }
        return;
      } catch {
        customAudioFailed = true;
      }
    }

    speakWithWebSpeech();
  }

  // Stop any currently playing voiceover
  function stopAllAudio() {
    if (customVoiceAudio) {
      try {
        customVoiceAudio.pause();
        customVoiceAudio.currentTime = 0;
      } catch {
        // Ignore media reset errors
      }
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  // Lightweight playful Web Audio API cartoon SFX (whoosh on sprint, pop on stop)
  function playSubtleSfx(type) {
    if (isMuted) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'whoosh') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (type === 'pop') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.12);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.18);
      }
    } catch {
      // Non-critical SFX — safe to ignore if blocked
    }
  }

  // Mute Toggle UI Helper
  function updateMuteUI() {
    if (!introMuteBtn) return;
    introMuteBtn.classList.toggle('is-muted', isMuted);
    introMuteBtn.setAttribute('aria-pressed', String(isMuted));
    const label = introMuteBtn.querySelector('.mute-label');
    if (label) {
      label.textContent = isMuted ? 'Muted' : 'Sound On';
    }
  }

  /* ==========================================================================
     2. INTRO SEQUENCE CONTROLLER
     ========================================================================== */

  function clearIntroTimers() {
    if (sprintTimer) {
      clearTimeout(sprintTimer);
      sprintTimer = null;
    }
    if (autoExitTimer) {
      clearTimeout(autoExitTimer);
      autoExitTimer = null;
    }
  }

  function startAutoExitCountdown() {
    if (!autoEnterProgress) return;

    // Reset and animate the progress bar smoothly over autoExitDelayMs
    autoEnterProgress.style.transition = 'none';
    autoEnterProgress.style.width = '0%';
    // Force layout reflow so CSS transition starts cleanly from 0%
    void autoEnterProgress.offsetWidth;
    autoEnterProgress.style.transition = `width ${AGENCY_CONFIG.autoExitDelayMs}ms linear`;
    autoEnterProgress.style.width = '100%';

    clearTimeout(autoExitTimer);
    autoExitTimer = setTimeout(() => {
      exitIntroToMainSite();
    }, AGENCY_CONFIG.autoExitDelayMs);
  }

  // Launch the running-man sprint + "Website Bnwalo!" voiceover
  function triggerIntroAnimation() {
    if (introStarted) return;
    introStarted = true;
    introFinished = false;
    clearIntroTimers();

    // Hide the Start Gate and reveal the animated running stage
    introStartGate.classList.add('is-dismissed');
    introStage.classList.add('is-active');
    introStage.setAttribute('aria-hidden', 'false');

    // Reset stage classes to cleanly restart pure CSS keyframes
    introStage.classList.remove('is-running', 'is-stopped');
    introExitBar.classList.remove('is-visible');
    void introStage.offsetWidth;

    // Start Sprint Phase + trigger voice immediately on user interaction
    introStage.classList.add('is-running');
    playSubtleSfx('whoosh');
    playWebsiteBnwaloVoice();

    // Transition to center panting/bouncing phase as soon as he arrives
    sprintTimer = setTimeout(() => {
      introStage.classList.remove('is-running');
      introStage.classList.add('is-stopped');
      playSubtleSfx('pop');

      // Show "Enter Website" button and start auto-exit progress bar
      introExitBar.classList.add('is-visible');
      startAutoExitCountdown();
    }, AGENCY_CONFIG.sprintDurationMs);
  }

  // Smoothly zoom & fade out the intro overlay to reveal the main agency site
  function exitIntroToMainSite() {
    if (introFinished) return;
    introFinished = true;
    clearIntroTimers();

    introOverlay.classList.add('is-exiting');
    body.classList.remove('intro-locked');

    setTimeout(() => {
      introOverlay.classList.add('is-hidden');
    }, 650);
  }

  // Replay the full animated intro sequence from anywhere on the site
  function replayFullIntro() {
    clearIntroTimers();
    stopAllAudio();

    introStarted = false;
    introFinished = false;

    introOverlay.classList.remove('is-hidden', 'is-exiting');
    body.classList.add('intro-locked');

    // Go directly into the sprint + voice since user explicitly clicked Replay!
    triggerIntroAnimation();
  }

  // Trigger intro on clicking the glowing button OR tapping anywhere on the Start Gate
  if (startIntroBtn) {
    startIntroBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerIntroAnimation();
    });
  }

  if (introStartGate) {
    introStartGate.addEventListener('click', () => {
      triggerIntroAnimation();
    });
  }

  // Corner Mute Button inside Intro
  if (introMuteBtn) {
    introMuteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      isMuted = !isMuted;
      if (isMuted) stopAllAudio();
      updateMuteUI();
    });
  }

  // Corner Replay Voice Button inside Intro
  if (introReplaySoundBtn) {
    introReplaySoundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isMuted) {
        isMuted = false;
        updateMuteUI();
      }
      if (!introStarted) {
        triggerIntroAnimation();
        return;
      }
      playWebsiteBnwaloVoice();
      // Give the user fresh time after replaying the voice
      if (introStage.classList.contains('is-stopped')) {
        startAutoExitCountdown();
      }
    });
  }

  // Skip / Enter Website Buttons
  if (introSkipTopBtn) {
    introSkipTopBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stopAllAudio();
      exitIntroToMainSite();
    });
  }

  if (enterSiteBtn) {
    enterSiteBtn.addEventListener('click', () => {
      exitIntroToMainSite();
    });
  }

  // Replay Intro & Sound Buttons on Main Website
  if (navReplayIntroBtn) {
    navReplayIntroBtn.addEventListener('click', replayFullIntro);
  }

  if (footerReplayIntroBtn) {
    footerReplayIntroBtn.addEventListener('click', replayFullIntro);
  }

  if (cornerSoundReplayBtn) {
    cornerSoundReplayBtn.addEventListener('click', () => {
      if (isMuted) {
        isMuted = false;
        updateMuteUI();
      }
      playWebsiteBnwaloVoice();
    });
  }

  /* ==========================================================================
     3. MAIN WEBSITE INTERACTIONS (NAV, PORTFOLIO, PRICING, LEAD FORM)
     ========================================================================== */

  // Mobile Menu Toggle
  if (mobileMenuBtn && navLinks) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('is-open');
      mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('is-open');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Portfolio Category Filtering
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.filter;

      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      portfolioCards.forEach((card) => {
        const match = selected === 'all' || card.dataset.category === selected;
        card.classList.toggle('is-filtered-out', !match);
      });
    });
  });

  // Pre-fill Lead Form when clicking a Pricing Package or Portfolio "Request Similar"
  document.querySelectorAll('.plan-select-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const plan = btn.dataset.plan;
      if (leadMessage && plan) {
        leadMessage.value = `Hi LumixaTech! I'm interested in the ${plan} package. Please share next steps.`;
      }
    });
  });

  document.querySelectorAll('.meta-link[data-project]').forEach((link) => {
    link.addEventListener('click', () => {
      const project = link.dataset.project;
      if (leadMessage && project) {
        leadMessage.value = `Hi LumixaTech! I'd love something similar to "${project}" for my business.`;
      }
    });
  });

  // Contact / Lead Form Handling
  if (leadForm && formFeedback) {
    leadForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('leadName').value.trim();
      const contact = document.getElementById('leadContact').value.trim();
      const service = leadService ? leadService.value : 'Web Development';
      const message = leadMessage ? leadMessage.value.trim() : '';

      formFeedback.className = 'form-feedback';

      if (!name || !contact || !message) {
        formFeedback.textContent = 'Please fill in your name, contact info, and project details.';
        formFeedback.classList.add('is-error');
        return;
      }

      const waText = encodeURIComponent(
        `Salam LumixaTech! My name is ${name} (${contact}). Service: ${service}. Details: ${message}`
      );
      const waUrl = `https://wa.me/${AGENCY_CONFIG.whatsappNumber}?text=${waText}`;

      formFeedback.innerHTML =
        `Thanks, <strong>${escapeHtml(name)}</strong>! Your inquiry for <strong>${escapeHtml(service)}</strong> is received. ` +
        `<a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;color:#047857;">Send instantly on WhatsApp &rarr;</a>`;
      formFeedback.classList.add('is-success');

      leadForm.reset();
    });
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Smooth Scroll Reveal Animation for Cards
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal-ready');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
  }
});
