'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { DIRS } from '@bikia/i18n/config';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import {
  getBotListingStatus,
  publishBotListing,
  sendBotMessage,
  sendListingBotMessage,
} from '@/api/bot';
import styles from './BikiaChatBot.module.css';

const HIDE_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password'];

const COPY = {
  en: {
    askButton: 'Ask',
    askAria: 'Open Bikia AI assistant',
    title: 'Bikia AI',
    subtitle: 'Circular Trade Assistant',
    welcome: 'Hi! I am Bikia AI. Ask me about materials, listings, auctions, or company verification.',
    placeholder: 'Ask anything about Bikia...',
    closeLabel: 'Close assistant',
    toggleFoldLabel: 'Toggle foldable dual screen',
    sendLabel: 'Send message',
    selectMedia: 'Add listing media',
    removeMedia: 'Remove selected media',
    uploadRules: '3–10 images (up to 10 MB each) and 1–2 videos (up to 100 MB each).',
    mediaError: 'Choose supported images (JPEG, PNG, WebP) and videos (MP4, MOV, WebM) within the size limits.',
    mediaCountError: 'A listing can include at most 10 images and 2 videos.',
    authRequired: 'Sign in to use the assistant and create listings.',
    requestError: 'The assistant request failed:',
    processing: 'Your listing is still processing. Its status will update here.',
    uncertain: 'The result is not confirmed yet. Retry the same publish button; it is safe to do so.',
    publishFailed: 'The listing was not created. You can retry the same draft or correct it.',
    mediaProcessing: 'Your media is being checked. If this takes longer, send the same message again.',
    retryMedia: 'Retry the same message',
    listingCreated: 'Listing submitted for review.',
    mediaWarning: 'Some videos could not be uploaded.',
    briefTitle: 'Bikia Brief',
    promptsTitle: 'Quick Prompts',
    shortcutsTitle: 'Jump To',
    chips: ['Find scrap metals', 'How do auctions work?', 'Verify my company', 'Create a listing'],
    links: [
      { href: '/listings', label: 'Listings' },
      { href: '/auctions', label: 'Auctions' },
      { href: '/dashboard', label: 'Dashboard' },
      { href: '/dashboard?section=profile', label: 'Profile' },
    ],
  },
  ar: {
    askButton: 'Ask',
    askAria: 'افتح مساعد بيكيا الذكي',
    title: 'بيكيا AI',
    subtitle: 'مساعد التجارة الدائرية',
    welcome: 'أهلاً بك! أنا مساعد بيكيا. اسألني عن المواد المتاحة، الإعلانات، المزادات، أو توثيق شركتك.',
    placeholder: 'اكتب سؤالك عن بيكيا...',
    closeLabel: 'إغلاق المساعد',
    toggleFoldLabel: 'تبديل الشاشة المزدوجة',
    sendLabel: 'إرسال',
    selectMedia: 'إضافة صور وفيديو للإعلان',
    removeMedia: 'إزالة الملف المحدد',
    uploadRules: 'من 3 إلى 10 صور (حتى 10 ميجا للصورة) وفيديو أو اثنان (حتى 100 ميجا لكل فيديو).',
    mediaError: 'اختار صور JPEG أو PNG أو WebP وفيديو MP4 أو MOV أو WebM ضمن حدود الحجم.',
    mediaCountError: 'الحد الأقصى للإعلان 10 صور وفيديوهان.',
    authRequired: 'سجّل الدخول لاستخدام المساعد وإنشاء الإعلانات.',
    requestError: 'تعذر تنفيذ طلب المساعد:',
    processing: 'الإعلان ما زال قيد المعالجة. هنعرض حالته هنا.',
    uncertain: 'لسه ما قدرناش نأكد النتيجة. أعد استخدام زر النشر نفسه؛ إعادة المحاولة آمنة.',
    publishFailed: 'لم يتم إنشاء الإعلان. يمكنك إعادة المحاولة بنفس المسودة أو تعديلها.',
    mediaProcessing: 'جاري فحص الملفات. لو استغرق الأمر وقتاً، أعد إرسال نفس الرسالة.',
    retryMedia: 'إعادة إرسال نفس الرسالة',
    listingCreated: 'تم إرسال الإعلان للمراجعة.',
    mediaWarning: 'تعذر رفع بعض مقاطع الفيديو.',
    briefTitle: 'دليل بيكيا',
    promptsTitle: 'أسئلة سريعة',
    shortcutsTitle: 'انتقل إلى',
    chips: ['ابحث عن خردة معادن', 'إزاي المزادات بتشتغل؟', 'توثيق الشركة', 'إضافة إعلان جديد'],
    links: [
      { href: '/listings', label: 'الإعلانات' },
      { href: '/auctions', label: 'المزادات' },
      { href: '/dashboard', label: 'لوحة التحكم' },
      { href: '/dashboard?section=profile', label: 'الملف الشخصي' },
    ],
  },
};

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VIDEO_TYPES = new Set(['video/mp4', 'video/quicktime', 'video/webm']);
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE = 100 * 1024 * 1024;

function createId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getSessionId() {
  const key = 'bikia_bot_session_id';
  let sessionId = window.localStorage.getItem(key);
  if (!sessionId) {
    sessionId = createId();
    window.localStorage.setItem(key, sessionId);
  }
  return sessionId;
}

function replyText(payload, fallback) {
  const replies = Array.isArray(payload?.replies) ? payload.replies.filter(Boolean) : [];
  return replies.join('\n') || payload?.message || fallback;
}

function RobotBot() {
  return (
    <div className={styles.robot}>
      <div className={styles.robotHead}>
        <i />
        <i />
      </div>
      <div className={styles.robotBody} />
      <div className={styles.robotArms}>
        <i />
        <i />
      </div>
      <div className={styles.robotLegs}>
        <span />
        <span />
      </div>
    </div>
  );
}

export default function BikiaChatBot() {
  const pathname = usePathname();
  const { lang } = usePreferences();
  const locale = lang === 'ar' ? 'ar' : 'en';
  const t = COPY[locale];
  const hidden = HIDE_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));

  const [open, setOpen] = useState(false);
  const [walking, setWalking] = useState(false);
  const [singlePane, setSinglePane] = useState(false);
  const [messages, setMessages] = useState(() => [{ id: 'welcome', from: 'bot', text: COPY.en.welcome }]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [listingMode, setListingMode] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState([]);
  const [mediaPreviews, setMediaPreviews] = useState([]);
  const [mediaError, setMediaError] = useState('');
  const [processingKey, setProcessingKey] = useState(null);
  const [processingButton, setProcessingButton] = useState(null);
  const [pendingMediaId, setPendingMediaId] = useState(null);
  const [pendingMediaText, setPendingMediaText] = useState('');
  const listRef = useRef(null);
  const walkTimer = useRef(null);

  useEffect(() => {
    setSessionId(getSessionId());
    return () => clearTimeout(walkTimer.current);
  }, []);

  useEffect(() => {
    const previews = selectedMedia.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setMediaPreviews(previews);
    return () => previews.forEach(({ url }) => URL.revokeObjectURL(url));
  }, [selectedMedia]);

  const openAssistant = () => {
    if (walking) return;
    setWalking(true);
    walkTimer.current = window.setTimeout(() => {
      setWalking(false);
      setOpen(true);
    }, 1650);
  };

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome' ? [{ id: 'welcome', from: 'bot', text: t.welcome }] : prev,
    );
  }, [t.welcome]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  const sendText = async (raw) => {
    const text = raw.trim();
    if (!text || typing || pendingMediaId) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, from: 'user', text }]);
    setInput('');
    setTyping(true);
    try {
      if (listingMode && selectedMedia.length) {
        await sendListingTurn(text);
      } else {
        const result = await sendBotMessage({
          sessionId: sessionId || getSessionId(),
          text,
        });
        const payload = result?.data || {};
        const inListing = payload.state === 'listing' || payload.intent === 'create_listing';
        if (inListing) setListingMode(true);
        setMessages((prev) => [...prev, {
          id: `b-${Date.now()}`,
          from: 'bot',
          text: replyText(payload, t.requestError),
          buttons: payload.buttons || [],
        }]);
      }
    } catch (error) {
      setMessages((prev) => [...prev, {
        id: `b-${Date.now()}`,
        from: 'bot',
        text: error?.status === 401 || error?.status === 403
          ? t.authRequired
          : `${t.requestError} ${error?.message || ''}`.trim(),
      }]);
    } finally {
      setTyping(false);
    }
  };

  const sendListingTurn = async (text = input.trim()) => {
    if (typing) return;
    const messageId = pendingMediaId || createId();
    setPendingMediaId(messageId);
    setPendingMediaText(text);
    setTyping(true);
    try {
      const result = await sendListingBotMessage({
        sessionId: sessionId || getSessionId(),
        messageId,
        text,
        media: selectedMedia,
      });
      const payload = result?.data || {};
      if (payload.state === 'PROCESSING') {
        setMessages((prev) => [...prev, {
          id: `b-${Date.now()}`,
          from: 'bot',
          text: t.mediaProcessing,
          buttons: [{ action: 'retry_listing_message', label: t.retryMedia }],
        }]);
        return;
      }
      setListingMode(true);
      setMessages((prev) => [...prev, {
        id: `b-${Date.now()}`,
        from: 'bot',
        text: replyText(payload, t.requestError),
        buttons: payload.buttons || [],
      }]);
      setSelectedMedia([]);
      setPendingMediaId(null);
      setPendingMediaText('');
      setInput('');
    } catch (error) {
      const requestRejected = [400, 401, 403, 413, 415].includes(error?.status);
      if (requestRejected) {
        setPendingMediaId(null);
        setPendingMediaText('');
      }
      setMessages((prev) => [...prev, {
        id: `b-${Date.now()}`,
        from: 'bot',
        text: error?.status === 401 || error?.status === 403
          ? t.authRequired
          : `${t.requestError} ${error?.message || t.mediaProcessing}`.trim(),
        buttons: requestRejected ? [] : [{ action: 'retry_listing_message', label: t.retryMedia }],
      }]);
    } finally {
      setTyping(false);
    }
  };

  const sendBotAction = async (button) => {
    if (typing) return;
    setMessages((prev) => [...prev, {
      id: `u-${Date.now()}`,
      from: 'user',
      text: button.label || button.id,
    }]);
    setTyping(true);
    try {
      const result = await sendBotMessage({
        sessionId: sessionId || getSessionId(),
        text: '',
        button: button.id,
      });
      const payload = result?.data || {};
      setMessages((prev) => [...prev, {
        id: `b-${Date.now()}`,
        from: 'bot',
        text: replyText(payload, t.requestError),
        buttons: payload.buttons || [],
      }]);
    } catch (error) {
      setMessages((prev) => [...prev, {
        id: `b-${Date.now()}`,
        from: 'bot',
        text: error?.status === 401 || error?.status === 403
          ? t.authRequired
          : `${t.requestError} ${error?.message || ''}`.trim(),
      }]);
    } finally {
      setTyping(false);
    }
  };

  const handlePublish = async (button) => {
    if (typing || processingKey) return;
    setMessages((prev) => [...prev, {
      id: `u-${Date.now()}`,
      from: 'user',
      text: button.label || t.listingCreated,
    }]);
    setTyping(true);
    const idempotencyKey = button.idempotency_key || button.idempotencyKey;
    try {
      const result = await publishBotListing({
        sessionId: sessionId || getSessionId(),
        draftId: button.draft_id || button.draftId,
        token: button.token,
        idempotencyKey,
      });
      const payload = result?.data || {};
      const state = payload.state || payload.publish_state;
      const message = replyText(
        payload,
        state === 'COMPLETED' ? t.listingCreated : state === 'PROCESSING' ? t.processing : t.publishFailed,
      );
      const warning = payload.warnings?.message ? t.mediaWarning : '';
      setMessages((prev) => [...prev, {
        id: `b-${Date.now()}`,
        from: 'bot',
        text: state === 'COMPLETED'
          ? `${message}${payload.listing_id || payload.listingId ? `\n${payload.listing_id || payload.listingId}` : ''}${warning ? `\n${warning}` : ''}`
          : message,
        buttons: state === 'PROCESSING' || state === 'FAILED' ? [button] : [],
      }]);
      if (state === 'PROCESSING') {
        setProcessingButton(button);
        setProcessingKey(idempotencyKey);
      }
      if (state === 'COMPLETED') {
        setListingMode(false);
        setProcessingButton(null);
      }
    } catch (error) {
      if (error?.status === 401 || error?.status === 403 || error?.status === 400) {
        setMessages((prev) => [...prev, {
          id: `b-${Date.now()}`,
          from: 'bot',
          text: `${t.requestError} ${error?.message || t.publishFailed}`,
          buttons: [button],
        }]);
      } else {
        setMessages((prev) => [...prev, {
          id: `b-${Date.now()}`,
          from: 'bot',
          text: t.processing,
          buttons: [button],
        }]);
        setProcessingButton(button);
        setProcessingKey(idempotencyKey);
      }
    } finally {
      setTyping(false);
    }
  };

  const handleBotButton = (button) => {
    if (button.action === 'retry_listing_message') {
      sendListingTurn(pendingMediaText);
      return;
    }
    if (button.action === 'publish_listing') {
      handlePublish(button);
      return;
    }
    if (button.id) sendBotAction(button);
  };

  const onMediaChange = (event) => {
    const added = Array.from(event.target.files || []);
    event.target.value = '';
    setMediaError('');
    if (!added.length) return;
    if (added.some((file) =>
      (IMAGE_TYPES.has(file.type) && file.size > MAX_IMAGE_SIZE) ||
      (VIDEO_TYPES.has(file.type) && file.size > MAX_VIDEO_SIZE) ||
      (!IMAGE_TYPES.has(file.type) && !VIDEO_TYPES.has(file.type))
    )) {
      setMediaError(t.mediaError);
      return;
    }
    const next = [...selectedMedia, ...added];
    if (next.filter((file) => IMAGE_TYPES.has(file.type)).length > 10 ||
        next.filter((file) => VIDEO_TYPES.has(file.type)).length > 2) {
      setMediaError(t.mediaCountError);
      return;
    }
    setSelectedMedia(next);
  };

  const removeMedia = (index) => {
    setSelectedMedia((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
    setPendingMediaId(null);
    setMediaError('');
  };

  useEffect(() => {
    if (!processingKey) return undefined;
    let active = true;
    const poll = async () => {
      for (let attempt = 1; attempt <= 60 && active; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 3000));
        if (!active) return;
        try {
          const result = await getBotListingStatus(processingKey);
          if (!active) return;
          const status = result?.data?.state;
          if (status === 'COMPLETED') {
            const listingId = result?.data?.listingId;
            setMessages((prev) => [...prev, {
              id: `b-${Date.now()}`,
              from: 'bot',
              text: `${t.listingCreated}${listingId ? `\n${listingId}` : ''}`,
            }]);
            setProcessingButton(null);
            setListingMode(false);
            setProcessingKey(null);
            return;
          }
          if (status === 'FAILED') {
            setMessages((prev) => [...prev, {
              id: `b-${Date.now()}`,
              from: 'bot',
              text: result?.data?.message || t.publishFailed,
              buttons: processingButton ? [{
                action: 'publish_listing',
                label: t.retryMedia,
                draft_id: processingButton.draft_id || processingButton.draftId,
                token: processingButton.token,
                idempotency_key: processingKey,
              }] : [],
            }]);
            setProcessingButton(null);
            setProcessingKey(null);
            return;
          }
          if (status === 'NOT_FOUND' && attempt >= 3) {
            setMessages((prev) => [...prev, {
              id: `b-${Date.now()}`,
              from: 'bot',
              text: t.uncertain,
              buttons: processingButton ? [{
                ...processingButton,
                action: 'publish_listing',
                idempotency_key: processingKey,
                label: t.retryMedia,
              }] : [],
            }]);
            setProcessingButton(null);
            setProcessingKey(null);
            return;
          }
        } catch (error) {
          if (!active) return;
          if (error?.status === 401 || error?.status === 403) {
            setMessages((prev) => [...prev, {
              id: `b-${Date.now()}`,
              from: 'bot',
              text: t.authRequired,
            }]);
            setProcessingButton(null);
            setProcessingKey(null);
            return;
          }
          if (attempt >= 3) {
            setMessages((prev) => [...prev, {
              id: `b-${Date.now()}`,
              from: 'bot',
              text: t.uncertain,
              buttons: processingButton ? [{
                ...processingButton,
                action: 'publish_listing',
                idempotency_key: processingKey,
                label: t.retryMedia,
              }] : [],
            }]);
            setProcessingButton(null);
            setProcessingKey(null);
            return;
          }
        }
      }
      if (active) {
        setMessages((prev) => [...prev, {
          id: `b-${Date.now()}`,
          from: 'bot',
          text: t.uncertain,
          buttons: processingButton ? [{
            ...processingButton,
            action: 'publish_listing',
            idempotency_key: processingKey,
            label: t.retryMedia,
          }] : [],
        }]);
        setProcessingButton(null);
        setProcessingKey(null);
      }
    };
    poll();
    return () => {
      active = false;
    };
  }, [processingKey, processingButton, t]);

  const onSubmit = (event) => {
    event.preventDefault();
    if (input.trim()) {
      sendText(input);
    } else if (listingMode && selectedMedia.length && !typing && !pendingMediaId) {
      setMessages((prev) => [...prev, {
        id: `u-${Date.now()}`,
        from: 'user',
        text: `${selectedMedia.length} ${locale === 'ar' ? 'ملف' : 'files'}`,
      }]);
      sendListingTurn('');
    }
  };

  const mediaInputProps = {
    type: 'file',
    accept: 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm',
    multiple: true,
    onChange: onMediaChange,
    disabled: typing || Boolean(processingKey) || Boolean(pendingMediaId),
  };

  if (hidden) return null;

  return (
    <div className={styles.root} dir={DIRS[locale]} lang={locale}>
      {walking && (
        <div className={styles.robotWalk} aria-hidden="true">
          <RobotBot />
        </div>
      )}
      {!open ? (
        <button type="button" className={styles.askPill} onClick={openAssistant} aria-label={t.askAria}>
          <span className={styles.askDot} aria-hidden />
          <span>{t.askButton}</span>
        </button>
      ) : (
        <div className={styles.foldStage}>
          <section className={`${styles.foldDevice} ${singlePane ? styles.foldDeviceSingle : ''}`} aria-label={t.title}>
            <div className={styles.foldInnerScreen}>
              <div className={styles.foldPaneStart}>
                <header className={styles.phoneHeader}>
                  <span className={styles.phoneCameraDot} aria-hidden />
                  <div className={styles.headInfo}>
                    <span className={styles.headBadge} aria-hidden>
                      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 3l2.2 4.8L19 10l-4.8 2.2L12 17l-2.2-4.8L5 10l4.8-2.2L12 3z" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <div>
                      <h2 className={styles.headTitle}>{t.title}</h2>
                      <p className={styles.headSub}>{t.subtitle}</p>
                    </div>
                  </div>
                  <div className={styles.headControls}>
                    <button type="button" className={styles.iconBtn} onClick={() => setSinglePane((v) => !v)} aria-label={t.toggleFoldLabel} title={t.toggleFoldLabel}>
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <path d="M12 5v14" />
                      </svg>
                    </button>
                    <button type="button" className={styles.iconBtn} onClick={() => setOpen(false)} aria-label={t.closeLabel}>
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </header>

                <div className={styles.messages} ref={listRef}>
                  {messages.map((msg) => (
                    <div key={msg.id} className={msg.from === 'user' ? styles.bubbleUser : styles.bubbleBot}>
                      <div>{msg.text}</div>
                      {msg.buttons?.map((button, index) => {
                        const buttonProps = {
                          type: 'button',
                          className: styles.actionButton,
                          onClick: () => handleBotButton(button),
                          disabled: typing || Boolean(processingKey),
                        };
                        return <button key={`${msg.id}-button-${index}`} {...buttonProps}>{button.label || button.title || t.listingCreated}</button>;
                      })}
                    </div>
                  ))}
                  {processingKey && <div className={styles.bubbleBot}>{t.processing}</div>}
                  {typing && (
                    <div className={styles.bubbleBot}>
                      <span className={styles.typing} aria-label="Typing">
                        <span />
                        <span />
                        <span />
                      </span>
                    </div>
                  )}
                </div>

                <div className={styles.compactChips}>
                  {t.chips.map((chip) => (
                    <button key={chip} type="button" className={styles.compactChip} onClick={() => sendText(chip)}>
                      {chip}
                    </button>
                  ))}
                </div>

                <form className={styles.form} onSubmit={onSubmit}>
                  <input type="text" className={styles.input} value={input} onChange={(event) => setInput(event.target.value)} placeholder={t.placeholder} aria-label={t.placeholder} />
                  <button type="submit" className={styles.sendBtn} disabled={(!input.trim() && !(listingMode && selectedMedia.length)) || typing || Boolean(pendingMediaId)} aria-label={t.sendLabel}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </form>
                {listingMode && (
                  <div className={styles.mediaControls}>
                    <label className={styles.mediaPicker}>
                      {t.selectMedia}
                      <input {...mediaInputProps} />
                    </label>
                    <span className={styles.uploadRules}>{t.uploadRules}</span>
                    {mediaError && <p className={styles.mediaError} role="alert">{mediaError}</p>}
                    {mediaPreviews.length > 0 && (
                      <div className={styles.mediaPreviewList}>
                        {mediaPreviews.map(({ file, url }, index) => {
                          const removeButtonProps = {
                            type: 'button',
                            onClick: () => removeMedia(index),
                            'aria-label': `${t.removeMedia}: ${file.name}`,
                            disabled: typing || Boolean(processingKey) || Boolean(pendingMediaId),
                          };
                          return (
                            <div key={`${file.name}-${index}`} className={styles.mediaPreview}>
                              {IMAGE_TYPES.has(file.type) ? <img src={url} alt={file.name} /> : <video src={url} controls preload="metadata" />}
                              <span title={file.name}>{file.name}</span>
                              <button {...removeButtonProps}>×</button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!singlePane && <div className={styles.foldHinge} aria-hidden />}

              {!singlePane && (
                <aside className={styles.foldPaneEnd} aria-label={t.briefTitle}>
                  <div className={styles.briefHeader}>
                    <h3 className={styles.briefTitle}>{t.briefTitle}</h3>
                  </div>

                  <div className={styles.briefSection}>
                    <span className={styles.briefLabel}>{t.promptsTitle}</span>
                    {t.chips.map((chip) => (
                      <button key={chip} type="button" className={styles.promptCard} onClick={() => sendText(chip)}>
                        <span>{chip}</span>
                        <span className={styles.promptArrow} aria-hidden>
                          {locale === 'ar' ? '←' : '→'}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className={styles.briefSection}>
                    <span className={styles.briefLabel}>{t.shortcutsTitle}</span>
                    <div className={styles.navGrid}>
                      {t.links.map((item) => (
                        <Link key={item.href} href={item.href} className={styles.navTile} onClick={() => setOpen(false)}>
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>

                </aside>
              )}

              {!singlePane && (
                <div className={styles.paneRobot} aria-hidden="true">
                  <RobotBot />
                </div>
              )}
            </div>

            <div className={styles.foldHomeBar} aria-hidden />
          </section>
        </div>
      )}
    </div>
  );
}
