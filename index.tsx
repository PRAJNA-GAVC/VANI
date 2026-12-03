import React, { useState, useEffect, useRef, useCallback } from 'react';

const LANG_MAP = {
  'ml-IN': 'ml',
  'hi-IN': 'hi',
  'en-US': 'en',
};

const SHORT_UPPER = {
  'ml-IN': 'ML',
  'hi-IN': 'HI',
  'en-US': 'EN',
};

const ML_TO_EN = {
  'അ': 'a', 'ആ': 'aa', 'ഇ': 'i', 'ഈ': 'ee', 'ഉ': 'u', 'ഊ': 'oo', 'ഋ': 'ri',
  'എ': 'e', 'ഏ': 'ae', 'ഐ': 'ai', 'ഒ': 'o', 'ഓ': 'oo', 'ഔ': 'au',
  'ക': 'ka', 'ഖ': 'kha', 'ഗ': 'ga', 'ഘ': 'gha', 'ങ': 'nga',
  'ച': 'cha', 'ഛ': 'chha', 'ജ': 'ja', 'ഝ': 'jha', 'ഞ': 'nya',
  'ട': 'ta', 'ഠ': 'tha', 'ഡ': 'da', 'ഢ': 'dha', 'ണ': 'na',
  'ത': 'tha', 'ഥ': 'thha', 'ദ': 'da', 'ധ': 'dha', 'ന': 'na',
  'പ': 'pa', 'ഫ': 'pha', 'ബ': 'ba', 'ഭ': 'bha', 'മ': 'ma',
  'യ': 'ya', 'ര': 'ra', 'ല': 'la', 'വ': 'va', 'ശ': 'sha',
  'ഷ': 'sha', 'സ': 'sa', 'ഹ': 'ha', 'ള': 'la', 'ഴ': 'zha', 'റ': 'ra',
  'ാ': 'aa', 'ി': 'i', 'ീ': 'ee', 'ു': 'u', 'ൂ': 'oo', 'ൃ': 'ru',
  'െ': 'e', 'േ': 'ae', 'ൈ': 'ai', 'ൊ': 'o', 'ോ': 'oo', 'ൗ': 'au',
  'ം': 'm', 'ഃ': 'ah', '്': '',
};

const HI_TO_EN = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
  'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
  'क': 'ka', 'ख': 'kha', 'ग': 'ga', 'घ': 'gha', 'ङ': 'nga',
  'च': 'cha', 'छ': 'chha', 'ज': 'ja', 'झ': 'jha', 'ञ': 'nya',
  'ट': 'ta', 'ठ': 'tha', 'ड': 'da', 'ढ': 'dha', 'ण': 'na',
  'त': 'ta', 'थ': 'tha', 'द': 'da', 'ध': 'dha', 'न': 'na',
  'प': 'pa', 'फ': 'pha', 'ब': 'ba', 'भ': 'bha', 'म': 'ma',
  'य': 'ya', 'र': 'ra', 'ल': 'la', 'व': 'va', 'श': 'sha',
  'ष': 'sha', 'स': 'sa', 'ह': 'ha',
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ः': 'ah', '्': '',
};

const VOWEL_SIGNS = new Set([
  'ാ', 'ി', 'ീ', 'ു', 'ൂ', 'ൃ', 'െ', 'േ', 'ൈ', 'ൊ', 'ോ', 'ൗ', '്',
  'ा', 'ि', 'ी', 'ु', 'ू', 'ृ', 'े', 'ै', 'ो', 'ौ',
]);

// Silent WAV data URI used to synchronously unlock iOS Safari audio on tap
const SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function toBrokenEnglish(text, langCode) {
  const cleaned = (text || '').trim();
  if (!cleaned || cleaned === 'Translation will appear here...') return '—';

  let romanized = '';
  if (langCode === 'ml-IN' || langCode === 'hi-IN') {
    const map = langCode === 'ml-IN' ? ML_TO_EN : HI_TO_EN;
    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      const next = cleaned[i + 1];
      if (Object.prototype.hasOwnProperty.call(map, ch)) {
        let token = map[ch];
        if (token.endsWith('a') && next && VOWEL_SIGNS.has(next)) {
          token = token.slice(0, -1);
        }
        romanized += token;
      } else {
        romanized += ch;
      }
    }
  } else {
    romanized = cleaned;
  }

  const words = romanized
    .replace(/[^A-Za-z0-9\s]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return '—';

  return words
    .map((word) => word.toUpperCase().split('').join(' - '))
    .join('    |    ');
}

export default function App() {
  const [sourceLang, setSourceLang] = useState('ml-IN');
  const [targetLang, setTargetLang] = useState('en-US');
  const [inputText, setInputText] = useState('');
  const [translation, setTranslation] = useState('Translation will appear here...');
  const [brokenReading, setBrokenReading] = useState('—');
  const [statusBadge, setStatusBadge] = useState('Ready');
  const [diagnosticMsg, setDiagnosticMsg] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const audioRef = useRef(null);
  const activeControllerRef = useRef(null);
  const liveTranslateTimerRef = useRef(null);
  const finalTranscriptRef = useRef('');
  const recognitionRef = useRef(null);
  const availableVoicesRef = useRef([]);
  const speechSessionIdRef = useRef(0);
  const isListeningRef = useRef(false);

  const sourceLangRef = useRef(sourceLang);
  const targetLangRef = useRef(targetLang);
  const inputTextRef = useRef(inputText);

  useEffect(() => {
    sourceLangRef.current = sourceLang;
  }, [sourceLang]);

  useEffect(() => {
    targetLangRef.current = targetLang;
  }, [targetLang]);

  useEffect(() => {
    inputTextRef.current = inputText;
  }, [inputText]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // Load Google Fonts & glassmorphism theme styles cleanly
  useEffect(() => {
    if (!document.getElementById('vani-google-fonts')) {
      const link = document.createElement('link');
      link.id = 'vani-google-fonts';
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Malayalam:wght@400;500;600;700&family=Oswald:wght@600;700&display=swap';
      document.head.appendChild(link);
    }

    if (!document.getElementById('vani-theme-styles')) {
      const style = document.createElement('style');
      style.id = 'vani-theme-styles';
      style.textContent = `
        :root {
          --vani-ivory: #FFFDF9;
          --vani-gold-deep: #7A520D;
          --vani-gold-primary: #A6751B;
          --vani-gold-antique: #C99A2E;
          --vani-gold-bright: #F3DF9B;
          --vani-espresso: #3B2B10;
          --vani-charcoal: #4A3B22;
          --vani-taupe: #8A744E;
          --vani-glass-surface: rgba(255, 255, 255, 0.78);
          --vani-glass-sand: rgba(253, 248, 236, 0.72);
          --vani-glass-border: rgba(201, 154, 46, 0.34);
          --vani-glass-border-strong: rgba(201, 154, 46, 0.58);
        }

        .vani-backdrop {
          background-color: var(--vani-ivory);
          background-image:
            radial-gradient(circle at 12% 8%, rgba(243, 223, 155, 0.48) 0%, transparent 45%),
            radial-gradient(circle at 88% 14%, rgba(218, 175, 72, 0.28) 0%, transparent 48%),
            radial-gradient(circle at 50% 52%, rgba(255, 255, 255, 0.92) 0%, transparent 65%),
            radial-gradient(circle at 22% 90%, rgba(243, 223, 155, 0.42) 0%, transparent 50%),
            linear-gradient(155deg, #FFFFFF 0%, #FCF8EE 52%, #F6ECDA 100%);
          color: var(--vani-charcoal);
          font-family: 'Inter', 'Noto Sans Malayalam', 'Noto Sans Devanagari', sans-serif;
        }

        .font-display-vani {
          font-family: 'Cinzel', 'Oswald', serif;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.24em;
        }

        .font-heading-royal {
          font-family: 'Oswald', 'Cinzel', sans-serif;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }

        .font-eyebrow-royal {
          font-family: 'Cinzel', serif;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.16em;
        }

        .vani-glass-card {
          background: linear-gradient(145deg, rgba(255, 255, 255, 0.86) 0%, rgba(253, 248, 236, 0.66) 100%);
          backdrop-filter: blur(24px) saturate(160%);
          -webkit-backdrop-filter: blur(24px) saturate(160%);
          border: 1px solid var(--vani-glass-border);
          border-radius: 24px;
          box-shadow:
            0 18px 42px rgba(166, 117, 27, 0.09),
            0 4px 12px rgba(201, 154, 46, 0.07),
            inset 0 1px 0 rgba(255, 255, 255, 0.98),
            inset 0 -1px 0 rgba(201, 154, 46, 0.16);
        }

        .vani-glass-header {
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(253, 248, 236, 0.78) 100%);
          backdrop-filter: blur(22px) saturate(155%);
          -webkit-backdrop-filter: blur(22px) saturate(155%);
          border-bottom: 1px solid rgba(201, 154, 46, 0.35);
          box-shadow: 0 8px 28px rgba(166, 117, 27, 0.07);
        }

        .vani-glass-box {
          background: linear-gradient(145deg, rgba(255, 255, 255, 0.78) 0%, rgba(250, 242, 224, 0.68) 100%);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(201, 154, 46, 0.36);
          border-radius: 18px;
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.95),
            0 4px 16px rgba(166, 117, 27, 0.05);
        }

        .vani-btn-gold {
          background: linear-gradient(135deg, #D9AD42 0%, #B8861E 55%, #9A6B12 100%);
          color: #FFFFFF;
          border: 1px solid rgba(255, 243, 204, 0.7);
          border-radius: 15px;
          text-shadow: 0 1px 2px rgba(92, 58, 6, 0.28);
          box-shadow:
            0 10px 24px rgba(184, 134, 30, 0.28),
            inset 0 1px 0 rgba(255, 250, 232, 0.65);
          transition: transform 0.14s ease, box-shadow 0.2s ease, filter 0.2s ease;
        }

        .vani-btn-gold:hover {
          filter: brightness(1.05);
          box-shadow:
            0 12px 28px rgba(184, 134, 30, 0.36),
            inset 0 1px 0 rgba(255, 252, 240, 0.8);
        }

        .vani-btn-gold:active {
          transform: scale(0.985);
        }

        .vani-btn-glass {
          background: linear-gradient(145deg, rgba(255, 255, 255, 0.9) 0%, rgba(252, 245, 228, 0.78) 100%);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          color: #7A520D;
          border: 1px solid var(--vani-glass-border-strong);
          border-radius: 15px;
          box-shadow:
            0 6px 16px rgba(166, 117, 27, 0.08),
            inset 0 1px 0 rgba(255, 255, 255, 0.98);
          transition: background 0.16s ease, color 0.16s ease, transform 0.14s ease, border-color 0.16s ease, box-shadow 0.16s ease;
        }

        .vani-btn-glass:hover {
          background: linear-gradient(135deg, #FBF2DA 0%, #F3E1B3 100%);
          border-color: #B8861E;
          color: #5C3D06;
          box-shadow: 0 8px 20px rgba(184, 134, 30, 0.16);
        }

        .vani-btn-glass:active {
          transform: scale(0.985);
        }

        .vani-speak-pill {
          background: linear-gradient(135deg, #D9AD42 0%, #B5831C 100%);
          color: #FFFFFF;
          border: 1px solid rgba(255, 244, 210, 0.75);
          border-radius: 9999px;
          text-shadow: 0 1px 2px rgba(92, 58, 6, 0.25);
          box-shadow:
            0 6px 16px rgba(184, 134, 30, 0.24),
            inset 0 1px 0 rgba(255, 252, 240, 0.65);
          transition: all 0.16s ease;
        }

        .vani-speak-pill:hover {
          filter: brightness(1.06);
          box-shadow: 0 8px 20px rgba(184, 134, 30, 0.34);
        }

        .vani-speak-pill.speaking {
          background: linear-gradient(135deg, #FFFFFF 0%, #F7E8C2 100%);
          border-color: #B8861E;
          color: #7A520D;
          text-shadow: none;
          box-shadow: 0 0 0 4px rgba(217, 173, 66, 0.28);
        }

        .vani-glass-control {
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          color: var(--vani-espresso);
          border: 1px solid var(--vani-glass-border-strong);
          border-radius: 15px;
          box-shadow:
            inset 0 1px 2px rgba(166, 117, 27, 0.05),
            0 2px 8px rgba(255, 255, 255, 0.7);
          transition: border-color 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
        }

        .vani-glass-control:focus {
          outline: none;
          background: #FFFFFF;
          border-color: #B8861E;
          box-shadow: 0 0 0 3px rgba(217, 173, 66, 0.26);
        }

        .vani-mic-live {
          background: linear-gradient(135deg, #FFFFFF 0%, #F9ECCB 100%) !important;
          border-color: #B8861E !important;
          color: #7A520D !important;
          text-shadow: none !important;
          box-shadow: 0 0 0 4px rgba(217, 173, 66, 0.32) !important;
        }

        .vani-gold-hairline {
          height: 1.5px;
          background: linear-gradient(90deg, transparent, rgba(201, 154, 46, 0.35) 18%, #D9AD42 50%, rgba(201, 154, 46, 0.35) 82%, transparent);
          border: 0;
        }

        .vani-title-shimmer {
          background: linear-gradient(135deg, #8C6011 0%, #C99A2E 48%, #7A520D 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
      `;
      document.head.appendChild(style);
    }

    const loadVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        availableVoicesRef.current = window.speechSynthesis.getVoices() || [];
      }
    };
    loadVoices();
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.speechSynthesis.onvoiceschanged !== 'undefined'
    ) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (activeControllerRef.current) {
        activeControllerRef.current.abort();
      }
      clearTimeout(liveTranslateTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (_) {}
      }
    };
  }, []);

  const stopAllSpeech = useCallback(() => {
    speechSessionIdRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
    const player = audioRef.current;
    if (player) {
      try {
        player.onended = null;
        player.onerror = null;
        player.pause();
        player.removeAttribute('src');
        player.load();
      } catch (_) {}
    }
    setIsSpeaking(false);
  }, []);

  const fetchNeuralTranslate = async (text, fromShort, toShort, signal) => {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      fromShort
    )}&tl=${encodeURIComponent(toShort)}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) {
      throw new Error('Unexpected translation response');
    }
    const joined = data[0]
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
    if (!joined) throw new Error('Empty translation');
    return joined;
  };

  const fetchMyMemoryFallback = async (text, fromShort, toShort, signal) => {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=${encodeURIComponent(fromShort + '|' + toShort)}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
    const data = await res.json();
    const translated = data && data.responseData && data.responseData.translatedText;
    if (!translated) throw new Error('MyMemory returned empty text');
    return translated.trim();
  };

  const runTranslation = useCallback(async (overrideRaw, overrideSrc, overrideTgt) => {
    const raw = (overrideRaw !== undefined ? overrideRaw : inputTextRef.current).trim();
    const srcCode = overrideSrc || sourceLangRef.current;
    const tgtCode = overrideTgt || targetLangRef.current;

    if (activeControllerRef.current) {
      activeControllerRef.current.abort();
      activeControllerRef.current = null;
    }

    if (!raw) {
      setTranslation('Translation will appear here...');
      setBrokenReading('—');
      if (!isListeningRef.current) setStatusBadge('Ready');
      return;
    }

    if (srcCode === tgtCode) {
      setTranslation(raw);
      setBrokenReading(toBrokenEnglish(raw, tgtCode));
      if (!isListeningRef.current) setStatusBadge('Ready');
      return;
    }

    setDiagnosticMsg('');
    const controller = new AbortController();
    activeControllerRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 5000);

    if (!isListeningRef.current) setStatusBadge('Translating...');

    const fromShort = LANG_MAP[srcCode] || 'en';
    const toShort = LANG_MAP[tgtCode] || 'en';

    try {
      let result = '';
      try {
        result = await fetchNeuralTranslate(raw, fromShort, toShort, controller.signal);
      } catch (primaryErr) {
        if (primaryErr.name === 'AbortError') throw primaryErr;
        result = await fetchMyMemoryFallback(raw, fromShort, toShort, controller.signal);
      }

      if (
        inputTextRef.current.trim() === raw &&
        sourceLangRef.current === srcCode &&
        targetLangRef.current === tgtCode
      ) {
        setTranslation(result);
        setBrokenReading(toBrokenEnglish(result, tgtCode));
        if (!isListeningRef.current) setStatusBadge('Live');
      }
    } catch (err) {
      if (err.name !== 'AbortError' && inputTextRef.current.trim() === raw) {
        if (!isListeningRef.current) setStatusBadge('Error');
        setDiagnosticMsg('Translation error: ' + err.message);
      }
    } finally {
      clearTimeout(timeout);
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
      }
    }
  }, []);

  const scheduleAutoTranslate = useCallback(
    (delayMs = 450, latestText) => {
      clearTimeout(liveTranslateTimerRef.current);
      liveTranslateTimerRef.current = setTimeout(() => {
        const textToCheck = latestText !== undefined ? latestText : inputTextRef.current;
        if (textToCheck.trim()) {
          runTranslation(textToCheck);
        }
      }, delayMs);
    },
    [runTranslation]
  );

  // Internet-streamed TTS player (bypasses Apple's missing Malayalam voice & iOS CORS/autoplay locks)
  const playInternetTtsStream = useCallback(
    (spokenText, shortLang, sessionId) => {
      const player = audioRef.current;
      if (!player) {
        stopAllSpeech();
        return;
      }

      const chunks = spokenText.match(/.{1,140}(?:\s+|$)/g) || [spokenText];
      let chunkIndex = 0;

      const endpointsForChunk = (chunk) => [
        `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(
          shortLang
        )}&q=${encodeURIComponent(chunk)}`,
        `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
          shortLang
        )}&q=${encodeURIComponent(chunk)}`,
      ];

      const playNextChunk = () => {
        if (sessionId !== speechSessionIdRef.current) return;
        if (chunkIndex >= chunks.length) {
          stopAllSpeech();
          return;
        }

        const chunk = chunks[chunkIndex++].trim();
        if (!chunk) {
          playNextChunk();
          return;
        }

        const urls = endpointsForChunk(chunk);
        let endpointIdx = 0;

        const tryEndpoint = () => {
          if (sessionId !== speechSessionIdRef.current) return;
          if (endpointIdx >= urls.length) {
            stopAllSpeech();
            setDiagnosticMsg(
              shortLang === 'ml'
                ? 'Could not stream Malayalam audio right now. Check your internet connection or use the Broken English Reading Guide below.'
                : 'Audio playback could not start on this device. Use the Broken English Reading Guide below to read it.'
            );
            return;
          }

          const targetUrl = urls[endpointIdx++];
          player.onended = () => {
            if (sessionId === speechSessionIdRef.current) {
              playNextChunk();
            }
          };
          player.onerror = () => {
            if (sessionId === speechSessionIdRef.current) {
              tryEndpoint();
            }
          };

          player.src = targetUrl;
          const playPromise = player.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              if (sessionId === speechSessionIdRef.current) {
                tryEndpoint();
              }
            });
          }
        };

        tryEndpoint();
      };

      playNextChunk();
    },
    [stopAllSpeech]
  );

  const handleSpeakTranslatedText = async () => {
    const rawText = translation.trim();
    if (!rawText || rawText === 'Translation will appear here...') {
      setDiagnosticMsg('Nothing to speak yet.');
      return;
    }

    if (isSpeaking) {
      stopAllSpeech();
      return;
    }

    const spokenText = rawText
      .replace(/[?.!।,;:…]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!spokenText) {
      setDiagnosticMsg('No spoken words found to read aloud.');
      return;
    }

    setDiagnosticMsg('');
    const langCode = targetLang;
    const shortLang = (LANG_MAP[langCode] || 'en').toLowerCase();

    stopAllSpeech();
    const sessionId = speechSessionIdRef.current;
    setIsSpeaking(true);

    // Synchronously unlock the persistent <audio> element inside the tap gesture for iPhone/iPad Safari
    if (audioRef.current) {
      try {
        audioRef.current.src = SILENT_WAV;
        const unlockPromise = audioRef.current.play();
        if (unlockPromise && typeof unlockPromise.catch === 'function') {
          unlockPromise.catch(() => {});
        }
      } catch (_) {}
    }

    if (typeof window !== 'undefined' && typeof window.VANI_CUSTOM_TTS === 'function') {
      try {
        const base64Audio = await window.VANI_CUSTOM_TTS(spokenText, langCode, shortLang);
        if (sessionId !== speechSessionIdRef.current) return;
        if (base64Audio && audioRef.current) {
          audioRef.current.onended = () => {
            if (sessionId === speechSessionIdRef.current) stopAllSpeech();
          };
          audioRef.current.onerror = () => {
            if (sessionId === speechSessionIdRef.current) {
              playInternetTtsStream(spokenText, shortLang, sessionId);
            }
          };
          audioRef.current.src = 'data:audio/mp3;base64,' + base64Audio;
          await audioRef.current.play();
          return;
        }
      } catch (_) {}
    }

    // For Malayalam ('ml'), ALWAYS fetch internet audio because iOS lacks native Malayalam TTS
    if (shortLang === 'ml') {
      playInternetTtsStream(spokenText, shortLang, sessionId);
      return;
    }

    // For English/Hindi, try native voices if available, falling back seamlessly to internet TTS
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      availableVoicesRef.current = window.speechSynthesis.getVoices() || [];
      const matchingVoice = availableVoicesRef.current.find(
        (v) => v.lang && v.lang.toLowerCase().startsWith(shortLang)
      );

      if (matchingVoice) {
        const utter = new SpeechSynthesisUtterance(spokenText);
        utter.lang = matchingVoice.lang;
        utter.voice = matchingVoice;
        utter.onend = () => {
          if (sessionId === speechSessionIdRef.current) stopAllSpeech();
        };
        utter.onerror = () => {
          if (sessionId === speechSessionIdRef.current) {
            playInternetTtsStream(spokenText, shortLang, sessionId);
          }
        };
        try {
          window.speechSynthesis.speak(utter);
          return;
        } catch (_) {}
      }
    }

    playInternetTtsStream(spokenText, shortLang, sessionId);
  };

  const startMicWithLang = useCallback(
    (langToUse) => {
      stopAllSpeech();
      setDiagnosticMsg('');
      const SpeechRecognition =
        typeof window !== 'undefined' &&
        (window.SpeechRecognition || window.webkitSpeechRecognition);

      if (!SpeechRecognition) {
        setDiagnosticMsg(
          'Speech recognition is not supported in this browser. Type or paste text to translate automatically.'
        );
        return;
      }

      try {
        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.lang = langToUse;
        recognition.interimResults = true;
        recognition.continuous = true;
        finalTranscriptRef.current = inputTextRef.current.trim()
          ? inputTextRef.current.trim() + ' '
          : '';

        recognition.onstart = () => {
          setIsListening(true);
          isListeningRef.current = true;
          setStatusBadge('Listening (' + (SHORT_UPPER[langToUse] || '') + ')');
        };

        recognition.onresult = (event) => {
          let interim = '';
          let gotFinal = false;
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const chunk = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscriptRef.current += chunk + ' ';
              gotFinal = true;
            } else {
              interim += chunk;
            }
          }
          const combined = (finalTranscriptRef.current + interim).trim();
          setInputText(combined);
          inputTextRef.current = combined;
          scheduleAutoTranslate(gotFinal ? 120 : 550, combined);
        };

        recognition.onerror = (event) => {
          setIsListening(false);
          isListeningRef.current = false;
          setStatusBadge('Ready');
          if (event.error !== 'no-speech' && event.error !== 'aborted') {
            setDiagnosticMsg(
              `Speech recognition error (${event.error}) for ${langToUse}. You can still type or paste text.`
            );
          }
        };

        recognition.onend = () => {
          clearTimeout(liveTranslateTimerRef.current);
          setIsListening(false);
          isListeningRef.current = false;
          setStatusBadge('Ready');
          if (inputTextRef.current.trim()) {
            runTranslation(inputTextRef.current);
          }
        };

        recognition.start();
      } catch (err) {
        setDiagnosticMsg('Could not start mic: ' + err.message);
      }
    },
    [runTranslation, scheduleAutoTranslate, stopAllSpeech]
  );

  const restartMicIfActive = (nextLang) => {
    if (!isListeningRef.current || !recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
      setTimeout(() => {
        startMicWithLang(nextLang);
      }, 140);
    } catch (_) {}
  };

  const handleSwapLanguages = () => {
    stopAllSpeech();
    let nextSrc = targetLang;
    let nextTgt = sourceLang;
    if (sourceLang === targetLang) {
      nextSrc = targetLang;
      nextTgt = sourceLang === 'ml-IN' ? 'hi-IN' : 'ml-IN';
    }
    setSourceLang(nextSrc);
    setTargetLang(nextTgt);
    sourceLangRef.current = nextSrc;
    targetLangRef.current = nextTgt;
    setDiagnosticMsg('');
    restartMicIfActive(nextSrc);
    if (inputTextRef.current.trim()) {
      runTranslation(inputTextRef.current, nextSrc, nextTgt);
    }
  };

  const handleSourceLangChange = (e) => {
    const newSrc = e.target.value;
    let newTgt = targetLang;
    if (newSrc === targetLang) {
      newTgt = newSrc === 'ml-IN' ? 'en-US' : 'ml-IN';
      setTargetLang(newTgt);
      targetLangRef.current = newTgt;
    }
    setSourceLang(newSrc);
    sourceLangRef.current = newSrc;
    setDiagnosticMsg('');
    restartMicIfActive(newSrc);
    if (inputTextRef.current.trim()) {
      runTranslation(inputTextRef.current, newSrc, newTgt);
    }
  };

  const handleTargetLangChange = (e) => {
    const newTgt = e.target.value;
    stopAllSpeech();
    let newSrc = sourceLang;
    if (newTgt === sourceLang) {
      newSrc = newTgt === 'ml-IN' ? 'hi-IN' : 'ml-IN';
      setSourceLang(newSrc);
      sourceLangRef.current = newSrc;
      restartMicIfActive(newSrc);
    }
    setTargetLang(newTgt);
    targetLangRef.current = newTgt;
    setDiagnosticMsg('');
    if (inputTextRef.current.trim()) {
      runTranslation(inputTextRef.current, newSrc, newTgt);
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputText(val);
    inputTextRef.current = val;
    finalTranscriptRef.current = val;
    if (!val.trim()) {
      clearTimeout(liveTranslateTimerRef.current);
      setTranslation('Translation will appear here...');
      setBrokenReading('—');
      if (!isListeningRef.current) setStatusBadge('Ready');
      return;
    }
    scheduleAutoTranslate(500, val);
  };

  const handleClear = () => {
    clearTimeout(liveTranslateTimerRef.current);
    stopAllSpeech();
    finalTranscriptRef.current = '';
    setInputText('');
    inputTextRef.current = '';
    setTranslation('Translation will appear here...');
    setBrokenReading('—');
    setDiagnosticMsg('');
    if (!isListeningRef.current) setStatusBadge('Ready');
  };

  const handleCopyTranslation = () => {
    const text = translation.trim();
    if (!text || text === 'Translation will appear here...') return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setStatusBadge('Copied');
    setTimeout(() => {
      if (!isListeningRef.current) setStatusBadge('Ready');
    }, 1200);
  };

  const handleMicToggle = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
    } else {
      startMicWithLang(sourceLang);
    }
  };

  return (
    <div className="vani-backdrop min-h-dvh flex flex-col justify-between relative overflow-x-clip">
      {/* Persistent Inline Audio Element for iOS Safari Compatibility */}
      <audio ref={audioRef} playsInline preload="none" className="hidden" />

      {/* Luminous Warm Gold & Pearl Ambient Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 -right-20 w-96 h-96 rounded-full blur-3xl opacity-65"
        style={{ background: 'radial-gradient(circle, rgba(243, 223, 155, 0.65), rgba(217, 173, 66, 0.16))' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-6 -left-24 w-80 h-80 rounded-full blur-3xl opacity-55"
        style={{ background: 'radial-gradient(circle, rgba(234, 208, 122, 0.52), rgba(255, 255, 255, 0.1))' }}
      />

      {/* Luminous White & Gold Glass Header */}
      <header className="vani-glass-header sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                background: 'linear-gradient(135deg, #F3DF9B, #B8861E)',
                boxShadow: '0 0 12px rgba(217, 173, 66, 0.75)',
              }}
            />
            <h1 className="font-display-vani vani-title-shimmer text-2xl sm:text-[28px] leading-none">
              VANI
            </h1>
          </div>
          <p className="font-eyebrow-royal text-[11px] sm:text-xs text-[#8A744E]">
            Malayalam · Hindi · English Live Translator
          </p>
        </div>
        <hr className="vani-gold-hairline" />
      </header>

      {/* Main Workspace */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 lg:py-8 space-y-5 sm:space-y-6 flex-1">
        {/* Language Selection & Swap Bar */}
        <section className="vani-glass-card p-4 sm:p-5 lg:p-6">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-3.5 sm:gap-4">
            <div>
              <label htmlFor="sourceLang" className="block font-eyebrow-royal text-xs text-[#7A520D] mb-2">
                Incoming Speech
              </label>
              <select
                id="sourceLang"
                value={sourceLang}
                onChange={handleSourceLangChange}
                className="vani-glass-control w-full px-3.5 py-2.5 font-medium"
              >
                <option value="ml-IN">Malayalam (മലയാളം)</option>
                <option value="hi-IN">Hindi (हिन्दी)</option>
                <option value="en-US">English</option>
              </select>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleSwapLanguages}
                title="Swap languages"
                className="vani-btn-glass w-full md:w-auto px-5 py-2.5 text-sm font-semibold cursor-pointer"
              >
                ⇄ Swap
              </button>
            </div>

            <div>
              <label htmlFor="targetLang" className="block font-eyebrow-royal text-xs text-[#7A520D] mb-2">
                Translated Speech
              </label>
              <select
                id="targetLang"
                value={targetLang}
                onChange={handleTargetLangChange}
                className="vani-glass-control w-full px-3.5 py-2.5 font-medium"
              >
                <option value="en-US">English</option>
                <option value="hi-IN">Hindi (हिन्दी)</option>
                <option value="ml-IN">Malayalam (മലയാളം)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Diagnostic / Status Banner */}
        {diagnosticMsg && (
          <div className="vani-glass-box px-4 py-3 text-sm text-[#5C3D06]">
            {diagnosticMsg}
          </div>
        )}

        {/* Two-Column Translation Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6">
          {/* Incoming Speech Card */}
          <section className="vani-glass-card p-4 sm:p-5 lg:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading-royal text-base sm:text-lg text-[#5C3D06]">
                  Incoming Speech
                </h2>
                <span
                  className="px-3.5 py-1 rounded-full text-xs font-semibold bg-white/85 text-[#8C6011] shadow-sm"
                  style={{ border: '1px solid rgba(201, 154, 46, 0.45)' }}
                >
                  {statusBadge}
                </span>
              </div>

              <textarea
                id="inputText"
                rows={6}
                value={inputText}
                onChange={handleInputChange}
                placeholder="Speak with Live Mic or type/paste text — translates automatically..."
                className="vani-glass-control w-full p-3.5 sm:p-4 text-[15px] leading-relaxed resize-y min-h-[145px] sm:min-h-[165px]"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleMicToggle}
                className={`vani-btn-gold flex-1 py-3 px-4 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                  isListening ? 'vani-mic-live' : ''
                }`}
              >
                <span>🎙️</span>
                <span>{isListening ? 'Listening... Tap to Stop' : 'Start Live Mic'}</span>
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="vani-btn-glass py-3 px-4 text-sm font-semibold cursor-pointer"
              >
                Clear
              </button>
            </div>
          </section>

          {/* Translated Speech Card */}
          <section className="vani-glass-card p-4 sm:p-5 lg:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-heading-royal text-base sm:text-lg text-[#5C3D06]">
                    Translated Speech
                  </h2>
                  <span className="font-eyebrow-royal text-[11px] text-[#9A6B12]">
                    {`${SHORT_UPPER[sourceLang] || 'ML'} → ${SHORT_UPPER[targetLang] || 'EN'}`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSpeakTranslatedText}
                  title="Speak translated text aloud"
                  className={`vani-speak-pill px-4 py-1.5 text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    isSpeaking ? 'speaking' : ''
                  }`}
                >
                  <span>🔊</span>
                  <span>{isSpeaking ? 'Speaking...' : 'Speak'}</span>
                </button>
              </div>

              <div className="vani-glass-box min-h-[115px] p-4 text-base sm:text-lg font-medium text-[#3B2B10] leading-relaxed break-words">
                {translation}
              </div>

              {/* Broken English-Alphabet Reading Guide */}
              <div
                className="rounded-2xl p-3.5 bg-white/80 backdrop-blur-md"
                style={{ border: '1px solid rgba(201, 154, 46, 0.38)' }}
              >
                <div className="font-eyebrow-royal text-[11px] text-[#9A6B12] mb-1">
                  Broken English Reading Guide
                </div>
                <div className="text-sm sm:text-base font-semibold tracking-wider text-[#3B2B10] break-words">
                  {brokenReading}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="button"
                onClick={handleCopyTranslation}
                className="vani-btn-glass py-2.5 px-4 text-sm font-semibold cursor-pointer"
              >
                Copy Translation
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Luminous White & Gold Glass Footer */}
      <footer className="vani-glass-header mt-6">
        <hr className="vani-gold-hairline" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between text-xs text-[#8A744E]">
          <span className="font-display-vani vani-title-shimmer text-xs">VANI</span>
          <span>Live Speech Translator</span>
        </div>
      </footer>
    </div>
  );
}
