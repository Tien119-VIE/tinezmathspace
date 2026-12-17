import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, db, configured, check } from './client';
import { demoCourses, demoLessons } from './data';
import { effectiveLesson, embedUrl, safeUrl, kinds } from '../shared/content.mjs';

import './style.css';
import { MathArt } from './MathArt';
import { categoryLabels, themeFor, themeStyle } from '../shared/catalog.mjs';
import { CourseView } from './CourseView';
import { HeroComposition } from './HeroComposition';
import { CourseArtSvg } from './CourseArtSvg';

const Admin = lazy(() => import('./Admin').then(({ Admin }) => ({ default: Admin })));
const ExamHub = lazy(() => import('./exam/ExamHub').then(({ ExamHub }) => ({ default: ExamHub })));
const MistakeVault = lazy(() => import('./vault/MistakeVault').then(({ MistakeVault }) => ({ default: MistakeVault })));
const MathToolsHub = lazy(() => import('./tools/MathToolsHub').then(({ MathToolsHub }) => ({ default: MathToolsHub })));
import { CommandPalette } from './tools/CommandPalette';
import { SiteFooter } from './SiteFooter';
import { ScheduleView } from './ScheduleView';
import {
  loadScheduleEvents,
  mergeScheduleItems,
  SCHEDULE_UPDATED_EVENT,
} from './scheduleStorage';
import {
  addVaultItem,
  addVaultItemsBatch,
  deleteVaultItemRecord,
  loadVaultItems,
  updateVaultItemRecord,
} from './exam/storage';
import './exam/exam-vault.css';
import './tools/tools.css';

const date = (s) =>
  s
    ? new Date(s).toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Chưa có lịch';

function NavIcon({ id }) {
  switch (id) {
    case 'home':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 9.2 10 3.7l6.5 5.5" />
          <path d="M5.5 8.5v7.2a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V8.5" />
        </svg>
      );
    case 'courses':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 5.2A1.7 1.7 0 0 1 5.2 3.5h4.3a1.5 1.5 0 0 1 1.5 1.5v11.5a1.2 1.2 0 0 0-1.2-1.2H5.2a1.7 1.7 0 0 1-1.7-1.7V5.2Z" />
          <path d="M16.5 5.2a1.7 1.7 0 0 0-1.7-1.7h-3.8A1.5 1.5 0 0 0 9.5 5v11.5a1.2 1.2 0 0 1 1.2-1.2h4.1a1.7 1.7 0 0 0 1.7-1.7V5.2Z" />
        </svg>
      );
    case 'tools':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4.2 15.8 15.8 4.2" />
          <path d="M5.5 5.5a2.5 2.5 0 1 0 3.5 3.5" />
          <path d="M11 14.5h4.8M13.4 12.1v4.8" />
        </svg>
      );
    case 'exams':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="3.2" width="12" height="13.6" rx="2.2" />
          <path d="M7.2 7.5h5.6M7.2 10.6h3.2M11.6 12.6l1.3 1.3 2.6-2.8" />
        </svg>
      );
    case 'vault':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5.2 3.5h9.6a1.4 1.4 0 0 1 1.4 1.4v11.6l-6.2-3.3-6.2 3.3V4.9a1.4 1.4 0 0 1 1.4-1.4Z" />
          <path d="M7.6 7.5h4.8" />
        </svg>
      );
    case 'calendar':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="4.5" width="13" height="12" rx="2.2" />
          <path d="M7 2.8v3M13 2.8v3M3.5 8.5h13" />
        </svg>
      );
    case 'account':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="10" cy="7" r="3" />
          <path d="M4.5 16.2c.9-2.5 3-3.7 5.5-3.7s4.6 1.2 5.5 3.7" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="10" cy="10" r="2.6" />
          <path d="M10 3.2v1.6M10 15.2v1.6M3.2 10h1.6M15.2 10h1.6M5.2 5.2l1.1 1.1M13.7 13.7l1.1 1.1M14.8 5.2l-1.1 1.1M6.3 13.7l-1.1 1.1" />
        </svg>
      );
  }
}

export function App() {
  const [demo, setDemo] = useState(!configured);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(configured);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setBooting(false), 680);
    return () => window.clearTimeout(t);
  }, []);
  const [profile, setProfile] = useState(null);
  const [courses, setCourses] = useState(configured ? [] : demoCourses);
  const [lessons, setLessons] = useState(configured ? [] : demoLessons);
  const [progress, setProgress] = useState({});
  const [page, setPage] = useState(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/tools') ? 'tools' : 'home'
  );
  const [activeTool, setActiveTool] = useState('hub');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [course, setCourse] = useState('toan-11');
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const vaultUserId = demo ? null : session?.user?.id || null;
  const [vaultItems, setVaultItems] = useState(() => loadVaultItems(null));
  const [customSchedules, setCustomSchedules] = useState(() => loadScheduleEvents());

  useEffect(() => {
    setVaultItems(loadVaultItems(vaultUserId));
  }, [vaultUserId]);

  useEffect(() => {
    const syncSchedules = () => setCustomSchedules(loadScheduleEvents());
    window.addEventListener(SCHEDULE_UPDATED_EVENT, syncSchedules);
    window.addEventListener('storage', syncSchedules);
    return () => {
      window.removeEventListener(SCHEDULE_UPDATED_EVENT, syncSchedules);
      window.removeEventListener('storage', syncSchedules);
    };
  }, []);

  // Keep the active tab visible inside the horizontally scrollable mobile tab bar
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const el = document.querySelector('.sidebar-nav .nav.active');
    el?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [page]);

  // UI enhancement states (purely presentation/navigation)
  const [courseFilter, setCourseFilter] = useState('all');
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [showDemoBadge, setShowDemoBadge] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const searchWrapRef = useRef(null);
  const notifWrapRef = useRef(null);
  const requestRef = useRef(0);
  const mainRef = useRef(null);
  const loginHeadingRef = useRef(null);

  async function refresh() {
    if (demo || !session) return;
    const request = ++requestRef.current;
    try {
      const [p, c, l, pr] = await Promise.all([
        db.from('profiles').select('*').eq('id', session.user.id).single(),
        db.from('courses').select('*').order('category'),
        db.from('lessons').select('*').order('position'),
        db.from('progress').select('*'),
      ]);
      if (request !== requestRef.current) return;
      const person = check(p);
      if (!person.active) throw Error('Tài khoản đã bị khóa. Vui lòng liên hệ Tinez.');
      setProfile(person);
      setCourses(check(c));
      setLessons(check(l));
      setProgress(Object.fromEntries(check(pr).map((x) => [x.lesson_id, x])));
    } catch (e) {
      if (request !== requestRef.current) return;
      setError(e.message);
      setCourses([]);
      setLessons([]);
      setProfile(null);
      setProgress({});
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data, error }) => {
      if (error) setError('Không thể khôi phục phiên đăng nhập. Vui lòng đăng nhập lại.');
      setSession(data.session);
      setLoading(false);
    });
    const { data } = db.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (!s) {
        requestRef.current++;
        setProfile(null);
        setProgress({});
        setCourses([]);
        setLessons([]);
        setSelected(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session && !demo) {
      setLoading(true);
      refresh();
    }
    return () => { requestRef.current++; };
  }, [session?.user.id, demo]);

  useEffect(() => {
    setSearchOpen(false);
    setShowNotif(false);
    (mainRef.current || loginHeadingRef.current)?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [page, selected, showLogin]);

  useEffect(() => {
    function handleOutside(e) {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target)) {
        setShowNotif(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    function handleEscape(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setSearchOpen(false);
        return;
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setShowNotif(false);
      }
    }
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  function goToLogin() {
    setError('');
    if (configured) {
      setCourses([]);
      setLessons([]);
      setProgress({});
      setDemo(false);
      setLoading(Boolean(session));
    }
    setShowLogin(true);
  }

  async function signOut() {
    if (session) check(await db.auth.signOut());
    requestRef.current++;
    setSession(null);
    setProfile(null);
    setProgress({});
    setCourses(configured ? [] : demoCourses);
    setLessons(configured ? [] : demoLessons);
    setSelected(null);
    setDemo(!configured);
    setShowLogin(true);
    setPage('home');
  }

  async function run(fn) {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
  }

  function open(l) {
    setSelected(l.id);
    setCourse(l.course_id);
    setPage('lesson');
    setSearchOpen(false);
    setShowNotif(false);
  }

  const all = useMemo(() => lessons.map(effectiveLesson), [lessons]);
  const mergedScheduleItems = useMemo(
    () => mergeScheduleItems(customSchedules, all, courses),
    [customSchedules, all, courses]
  );
  const current = all.find((lesson) => lesson.id === selected);
  const activeCourse = courses.find((item) => item.id === course) || courses[0];
  const courseLessons = all.filter((lesson) => lesson.course_id === activeCourse?.id);
  const completed = Object.values(progress).filter((item) => item.completed).length;

  const upcomingLessons = useMemo(
    () =>
      all
        .filter((x) => x.scheduled_at && new Date(x.scheduled_at) > new Date())
        .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
        .slice(0, 3),
    [all]
  );

  // Featured course & next lesson for Hero CTA and floating progress card
  const featuredCourse =
    courses.find((c) => c.id === courseFilter) || activeCourse || courses[0];
  const featuredLessons = all.filter((l) => l.course_id === featuredCourse?.id);
  const nextLesson =
    featuredLessons.find((l) => !progress[l.id]?.completed) ||
    featuredLessons[0] ||
    all[0];
  const featuredDone = featuredLessons.filter((l) => progress[l.id]?.completed).length;
  const featuredPercent = featuredLessons.length
    ? Math.round((featuredDone * 100) / featuredLessons.length)
    : 0;
  const featuredCourseShort =
    (featuredCourse && categoryLabels[featuredCourse.category]) ||
    featuredCourse?.title ||
    'Toán 11';
  const nextLessonShort = nextLesson
    ? (nextLesson.title.match(/^Buổi\s*\d+/i)?.[0] || 'Buổi 1')
    : 'Buổi 1';

  // Filter courses for the Home Bento grid
  const visibleHomeCourses = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return courses.filter((c) => {
      if (courseFilter !== 'all' && c.id !== courseFilter) return false;
      if (!q) return true;
      const t = themeFor(c.category);
      return (
        c.title.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        t.topics.some((topic) => topic.toLowerCase().includes(q)) ||
        (categoryLabels[c.category] || '').toLowerCase().includes(q)
      );
    });
  }, [courses, courseFilter, globalSearch]);

  // Instant search dropdown results across courses & lessons
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return { matchedCourses: [], matchedLessons: [] };
    const matchedCourses = courses
      .filter((c) => {
        const t = themeFor(c.category);
        return (
          c.title.toLowerCase().includes(q) ||
          (categoryLabels[c.category] || '').toLowerCase().includes(q) ||
          t.topics.some((topic) => topic.toLowerCase().includes(q))
        );
      })
      .slice(0, 4);
    const matchedLessons = all
      .filter((l) => l.title.toLowerCase().includes(q))
      .slice(0, 5);
    return { matchedCourses, matchedLessons };
  }, [courses, all, globalSearch]);

  async function saveProgress(id, change) {
    const request = requestRef.current;
    const next = { ...progress[id], ...change };
    if (!demo && (!session || !profile?.active)) throw Error('Bạn cần đăng nhập lại để lưu tiến độ.');
    if (!demo)
      check(
        await db.from('progress').upsert({
          user_id: session.user.id,
          lesson_id: id,
          completed: Boolean(next.completed),
          note: next.note || '',
        })
      );
    if (request === requestRef.current) setProgress((p) => ({ ...p, [id]: next }));
  }

  function navigateQuick(target) {
    setSelected(null);
    setError('');
    if (target.startsWith('tool:')) {
      const toolId = target.slice(5);
      setActiveTool(toolId);
      setPage('tools');
      if (typeof window !== 'undefined' && window.location.pathname !== '/tools') {
        window.history.replaceState(null, '', '/tools');
      }
    } else if (target.startsWith('tools:')) {
      const toolId = target.slice(6);
      setActiveTool(toolId);
      setPage('tools');
      if (typeof window !== 'undefined' && window.location.pathname !== '/tools') {
        window.history.replaceState(null, '', '/tools');
      }
    } else if (target.startsWith('page:')) {
      setPage(target.slice(5));
      if (typeof window !== 'undefined' && window.location.pathname === '/tools') {
        window.history.replaceState(null, '', '/');
      }
    }
  }

  const pageLabel = {
    home: 'Tổng quan',
    courses: 'Lộ trình & Bài giảng',
    lesson: 'Bài học',
    exams: 'Luyện đề thực chiến',
    vault: 'Sổ tay Công thức & Lỗi sai',
    tools: 'Trung tâm Công cụ Toán',
    calendar: 'Lịch học',
    account: 'Tài khoản',
    admin: 'Quản trị',
  }[page];

  const userName = demo
    ? 'Học sinh trải nghiệm'
    : profile?.display_name || 'Tinez learner';
  const userInitial = (userName.trim()[0] || 'T').toUpperCase();

  if (booting || (loading && !showLogin && !session)) {
    return <MathLoader fullScreen label="Đang khởi tạo không gian toán học…" />;
  }

  if ((!demo || showLogin) && !session)
    return (
      <main className="login">
        <div className="login-art">
          <Brand />
          <span className="eyebrow">KHÔNG GIAN HỌC TOÁN CỦA BẠN</span>
          <h1>
            Hiểu một chút sâu hơn.
            <br />
            <em>Tiến một bước xa hơn.</em>
          </h1>
          <p>Học cùng Tinez, từ những nền tảng đầu tiên đến mục tiêu của riêng bạn.</p>
          <MathArt />
        </div>
        <section className="login-form">
          <h2 ref={loginHeadingRef} tabIndex={-1}>Chào mừng trở lại</h2>
          <p>Đăng nhập bằng email được thầy cấp.</p>
          <p className="notice">Cần đăng nhập để xem bài. Nếu bài đã được cập nhật nhưng chưa xem được, hãy dùng tài khoản đã được cấp quyền khóa học.</p>
          {!configured && <p role="status" className="notice">Bản xem thử này chưa kết nối dịch vụ đăng nhập. Bạn vẫn có thể khám phá giao diện bằng dữ liệu mẫu bên dưới.</p>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(async () => {
                if (!db) throw Error('Bản xem thử chưa kết nối dịch vụ đăng nhập.');
                setLoading(true);
                try {
                  check(
                    await db.auth.signInWithPassword({
                      email: f.get('email'),
                      password: f.get('password'),
                    })
                  );
                  setShowLogin(false);
                  await api('account', { action: 'login' }).catch(() => {
                    setError('Đã đăng nhập, nhưng chưa ghi được nhật ký. Bạn vẫn có thể học; vui lòng báo thầy nếu lỗi tiếp diễn.');
                  });
                } finally {
                  setLoading(false);
                }
              });
            }}
          >
            <Field label="Email" name="email" type="email" autoComplete="username" disabled={!configured} required />
            <Field label="Mật khẩu" name="password" type="password" autoComplete="current-password" disabled={!configured} required />
            <button className="cta-primary" disabled={loading || !configured}>
              {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </button>
          </form>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <p>Quên mật khẩu? Liên hệ thầy để được cấp lại.</p>
          <button
            className="ghost"
            onClick={() => {
              setDemo(true);
              setShowLogin(false);
              setError('');
              setProgress({});
              setPage('home');
              setCourses(demoCourses);
              setLessons(demoLessons);
            }}
          >
            Xem bản minh họa
          </button>
        </section>
      </main>
    );

  const navItems = [
    ['home', 'Tổng quan'],
    ['courses', 'Khóa học của tôi'],
    ['exams', 'Luyện đề'],
    ['vault', 'Sổ tay lỗi sai'],
    ['tools', 'Công cụ Toán'],
    ['calendar', 'Lịch học'],
    ['account', 'Tài khoản'],
    ...(profile?.role === 'admin' ? [['admin', 'Quản trị']] : []),
  ];

  return (
    <div className="shell">
      <a className="skip-link" href="#main-content">Đến nội dung chính</a>
      <aside className="sidebar" aria-label="Điều hướng chính">
        <Brand />
        <nav className="sidebar-nav">
          {navItems.map(([id, label]) => {
            const isActive =
              page === id || (page === 'lesson' && id === 'courses');
            return (
              <button
                key={id}
                type="button"
                className={isActive ? 'nav active' : 'nav'}
                title={label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setPage(id);
                  if (id === 'tools') {
                    setActiveTool('hub');
                    if (typeof window !== 'undefined') window.history.replaceState(null, '', '/tools');
                  } else if (typeof window !== 'undefined' && window.location.pathname === '/tools') {
                    window.history.replaceState(null, '', '/');
                  }
                  setSelected(null);
                  setError('');
                }}
              >
                <span className="nav-icon">
                  <NavIcon id={id} />
                </span>
                <span className="nav-label">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Deep Navy Motivation Mini-Card */}
        <div className="sidebar-quote">
          <div className="quote-top">
            <span className="quote-sigma" aria-hidden="true">Σ</span>
            <span className="quote-formula" aria-hidden="true">
              x² + √x = ½
            </span>
          </div>
          <strong>Mỗi ngày một bước</strong>
          <p>Không cần giỏi ngay, chỉ cần đừng dừng lại.</p>
        </div>

        {/* User Identity + Quick Auth Control */}
        <div className="sidebar-footer">
          <div className="identity-card">
            <span className="avatar" aria-hidden="true">{userInitial}</span>
            <div className="identity-meta">
              <strong>{userName}</strong>
              <small>{demo ? 'Chế độ minh họa' : 'TinezMathSpace'}</small>
            </div>
            {!demo && session && (
              <button type="button" className="identity-action" onClick={() => run(signOut)}>Thoát</button>
            )}
          </div>

        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left"><span className="topbar-mobile-logo" aria-hidden="true">Σ</span><div className="breadcrumb"><span>Học tập</span><span className="breadcrumb-sep" aria-hidden="true">/</span><b>{pageLabel}</b></div></div>
          <div className="topbar-search" ref={searchWrapRef}>
            <svg className="search-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="9" cy="9" r="5.5" /><path d="m13.5 13.5 3.3 3.3" strokeLinecap="round" /></svg>
            <input type="search" aria-label="Tìm khóa học, bài học, chuyên đề" placeholder="Tìm khóa học, bài học, chuyên đề…" value={globalSearch} onFocus={() => setSearchOpen(true)} onChange={e => { setGlobalSearch(e.target.value); setSearchOpen(true); }} />
            <button type="button" className="cmdk-trigger-pill mono-num" title="Tra công thức & Công cụ Toán (Ctrl + K)" onClick={() => setCmdOpen(true)}>Ctrl K</button>
            {searchOpen && globalSearch.trim() && (
              <div className="search-popover" role="region" aria-label="Kết quả tìm kiếm">
                {!!searchResults.matchedCourses.length && <div className="search-group"><small>Khóa học</small>{searchResults.matchedCourses.map(c => <button key={c.id} type="button" onClick={() => { setCourse(c.id); setQuery(''); setPage('courses'); setSearchOpen(false); }}><strong>{c.title}</strong><span>{categoryLabels[c.category] || c.category}</span></button>)}</div>}
                {!!searchResults.matchedLessons.length && <div className="search-group"><small>Bài học</small>{searchResults.matchedLessons.map(l => <button key={l.id} type="button" onClick={() => open(l)}><strong>{l.title}</strong><span>{courses.find(c => c.id === l.course_id)?.title}</span></button>)}</div>}
                {!searchResults.matchedCourses.length && !searchResults.matchedLessons.length && <p className="search-empty">Không tìm thấy khóa học hoặc bài học phù hợp.</p>}
              </div>
            )}
          </div>
          <div className="topbar-right">
            <div className="notif-wrap" ref={notifWrapRef}>
              <button type="button" className="icon-btn" aria-label="Thông báo lịch học" aria-expanded={showNotif} onClick={() => setShowNotif(v => !v)}>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 13.5H5c1-1.1 1.5-2.3 1.5-4.5a3.5 3.5 0 1 1 7 0c0 2.2.5 3.4 1.5 4.5Z" /><path d="M8.5 15.8a1.8 1.8 0 0 0 3 0" /></svg>
                {!!upcomingLessons.length && <span className="notif-dot" aria-hidden="true" />}
              </button>
              {showNotif && <div className="notif-popover" role="region" aria-label="Lịch học sắp tới"><strong>Lịch học sắp tới</strong>{upcomingLessons.length ? <ul>{upcomingLessons.map(l => <li key={l.id}><button type="button" onClick={() => open(l)}><span>{l.title}</span><small>{date(l.scheduled_at)}</small></button></li>)}</ul> : <p>Chưa có lịch học sắp tới. Bạn có thể ôn lại các bài trong khóa học.</p>}</div>}
            </div>
            <div className="topbar-user">
              {demo || !session ? <button type="button" className="cta-primary login-button" onClick={goToLogin}><NavIcon id="account" />{session ? 'Về tài khoản' : 'Đăng nhập'}</button> : <button type="button" className="user-button" onClick={() => setPage('account')} aria-label="Mở tài khoản của bạn"><span className="topbar-avatar" aria-hidden="true">{userInitial}</span><span className="topbar-user-name">{userName}</span></button>}
            </div>
          </div>
        </header>
        <main id="main-content" ref={mainRef} tabIndex={-1} className={`content ${page === 'courses' || page === 'lesson' ? 'course-space' : ''}`} style={themeStyle(activeCourse?.category)}>
          {demo && showDemoBadge && <div className="demo-pill-row"><div className="demo-pill" role="status"><span>Bản minh họa · Dữ liệu mẫu</span><button type="button" className="demo-pill-close" aria-label="Ẩn thông báo bản minh họa" onClick={() => setShowDemoBadge(false)}>×</button></div></div>}
          <AccessNotice demo={demo} onLogin={goToLogin} triggerKey={demo ? 'demo' : session?.user?.id || 'auth'} />
          {error && <div role="alert" className="error"><span>{error}</span><button type="button" className="ghost" onClick={() => setError('')}>Đóng</button>{!demo && session && <button type="button" className="ghost" onClick={() => { setError(''); setLoading(true); refresh(); }}>Thử tải lại</button>}</div>}
          {loading ? <MathLoader label="Đang tải dữ liệu khóa học…" /> : <div className="page-enter" key={page}>
            {page === 'home' && <>
              <section className="hero-bento">
                <div className="hero-copy">
                  <span className="eyebrow">HỌC CÙNG TINEZ · TIẾN BỘ MỖI NGÀY</span>
                  <h1>Một không gian nhỏ.<br /><em>Những bước tiến lớn.</em></h1>
                  <p>Bài giảng, tài liệu &amp; bài tập chuyên sâu — tất cả ở đây.<br />Học vững nền tảng, tự tin chinh phục mục tiêu.</p>
                  <div className="hero-actions"><button type="button" className="cta-primary" onClick={() => nextLesson ? open(nextLesson) : setPage('courses')}><span>{nextLesson ? `Vào học ngay: ${nextLessonShort}` : 'Khám phá khóa học'}</span><span className="cta-arrow" aria-hidden="true">→</span></button><button type="button" className="cta-secondary" onClick={() => setPage('courses')}>Lộ trình học</button></div>
                </div>
                <HeroComposition courseCount={courses.length} lessonCount={all.length} completedCount={completed} featuredCourseLabel={featuredCourseShort} featuredLessonLabel={nextLessonShort} featuredLessonCount={featuredLessons.length} featuredPercent={featuredPercent} />
              </section>
              <nav className="filter-pills" aria-label="Lọc khóa học">
                <button type="button" className={`filter-pill ${courseFilter === 'all' ? 'active' : ''}`} aria-pressed={courseFilter === 'all'} onClick={() => setCourseFilter('all')}>Tất cả</button>
                {courses.map(c => <button type="button" key={c.id} className={`filter-pill ${courseFilter === c.id ? 'active' : ''}`} aria-pressed={courseFilter === c.id} onClick={() => { setCourseFilter(courseFilter === c.id ? 'all' : c.id); setCourse(c.id); }}>{categoryLabels[c.category] || c.title}</button>)}
              </nav>
              <section className="course-grid" aria-label="Danh sách khóa học">
                {visibleHomeCourses.map(c => { const items = all.filter(l => l.course_id === c.id); return <CourseCard key={c.id} course={c} count={items.length} done={items.filter(l => progress[l.id]?.completed).length} onClick={() => { setCourse(c.id); setQuery(''); setPage('courses'); }} />; })}
                {!visibleHomeCourses.length && <Empty text={courses.length ? 'Không tìm thấy khóa học phù hợp với bộ lọc hiện tại.' : 'Bạn chưa được cấp khóa học. Liên hệ thầy để được hỗ trợ.'} />}
              </section>
              <Section title="Sắp tới trong lịch học" sub="Giờ Việt Nam · UTC+7" /><Schedule lessons={upcomingLessons} open={open} />
            </>}
            {page === 'courses' && <><Section title="Khóa học của tôi" sub="Chọn khóa học để tiếp tục hành trình của bạn." /><CourseView courses={courses} activeCourse={activeCourse} lessons={courseLessons} progress={progress} query={query} onQueryChange={setQuery} onCourseChange={id => { setCourse(id); setQuery(''); }} onOpen={open} formatDate={date} renderStatus={status => <Badge status={status} />} /></>}
            {page === 'exams' && (
              <Suspense fallback={<MathLoader label="Đang tải không gian Luyện đề…" />}>
                <ExamHub
                  vaultItems={vaultItems}
                  courses={courses}
                  userId={vaultUserId}
                  isDemo={demo}
                  canCreateExam={!demo && profile?.role === 'admin'}
                  canTakeExam={!demo && Boolean(session)}
                  onRequireLogin={goToLogin}
                  onSaveToVault={(payload) => {
                    const res = addVaultItem(payload, vaultUserId);
                    setVaultItems(res.items);
                    return res;
                  }}
                  onSaveAllWrongToVault={(payloads) => {
                    const res = addVaultItemsBatch(payloads, vaultUserId);
                    setVaultItems(res.items);
                    return res;
                  }}
                  onOpenVault={() => setPage('vault')}
                />
              </Suspense>
            )}
            {page === 'tools' && (
              <Suspense fallback={<MathLoader label="Đang tải Trung tâm Công cụ Toán…" />}>
                <MathToolsHub
                  activeTool={activeTool}
                  onSelectTool={setActiveTool}
                  vaultItems={vaultItems}
                  onOpenCommandPalette={() => setCmdOpen(true)}
                  onSaveToVault={(payload) => {
                    const res = addVaultItem(payload, vaultUserId);
                    setVaultItems(res.items);
                    return res;
                  }}
                />
              </Suspense>
            )}
            {page === 'vault' && (
              <Suspense fallback={<MathLoader label="Đang tải Sổ tay lỗi sai…" />}>
                <MistakeVault
                  items={vaultItems}
                  onAddFormula={(payload) => {
                    const res = addVaultItem(payload, vaultUserId);
                    setVaultItems(res.items);
                    return res;
                  }}
                  onUpdateItem={(id, patch) => {
                    const res = updateVaultItemRecord(id, patch, vaultUserId);
                    setVaultItems(res.items);
                  }}
                  onDeleteItem={(id) => {
                    setVaultItems(deleteVaultItemRecord(id, vaultUserId));
                  }}
                  onGoToExams={() => setPage('exams')}
                />
              </Suspense>
            )}
            {page === 'lesson' && current && <Lesson key={current.id} lesson={current} demo={demo} courseTitle={activeCourse?.title} progress={progress[current.id]} save={change => run(() => saveProgress(current.id, change))} back={() => setPage('courses')} />}
            {page === 'lesson' && !current && <Empty text="Bài học chưa khả dụng. Vui lòng kiểm tra quyền khóa học hoặc liên hệ thầy." />}
            {page === 'calendar' && (
              <>
                <Section
                  title="Lịch học & hạn bài tập"
                  sub="Theo dõi lịch học trực tiếp, lịch thi thử và hạn bài tập theo giờ Việt Nam (UTC+7)."
                />
                <ScheduleView
                  items={mergedScheduleItems}
                  courses={courses}
                  onOpenLesson={open}
                  isAdmin={profile?.role === 'admin'}
                  onGoAdminSchedule={() => setPage('admin')}
                />
              </>
            )}
            {page === 'account' && <section className="panel narrow">
              <h2>Tài khoản của bạn</h2><p>{demo ? 'Bạn đang trải nghiệm dữ liệu mẫu. Tiến độ và ghi chú chỉ lưu trong phiên này.' : session?.user.email}</p>
              <button className="ghost" onClick={() => demo ? goToLogin() : run(signOut)}>{demo ? 'Đăng nhập tài khoản thật' : 'Đăng xuất'}</button>
              {!demo && <PasswordForm run={run} />}
            </section>}
            {page === 'admin' && profile?.role === 'admin' && <Suspense fallback={<MathLoader label="Đang tải Bảng điều khiển Quản trị…" />}><Admin courses={courses} lessons={lessons} refresh={refresh} run={run} /></Suspense>}
          </div>}
          <SiteFooter
            showCta={page === 'home'}
            onNavigate={navigateQuick}
            onOpenCommandPalette={() => setCmdOpen(true)}
          />
        </main>
      </div>
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onNavigate={navigateQuick}
        onSaveToVault={(payload) => {
          const res = addVaultItem(payload, vaultUserId);
          setVaultItems(res.items);
          return res;
        }}
      />
    </div>
  );
}

function MathLoader({ fullScreen = false, label = 'Đang tải dữ liệu…' }) {
  return (
    <div
      className={`tinez-loader ${fullScreen ? 'is-fullscreen' : 'is-inline'}`}
      role="status"
      aria-live="polite"
    >
      {fullScreen && <div className="tinez-loader-grid" aria-hidden="true" />}
      <div className="tinez-loader-stage">
        <div className="tinez-loader-orbit-wrap" aria-hidden="true">
          <svg className="tinez-loader-svg" viewBox="0 0 120 120" fill="none">
            <circle
              className="loader-ring-outer"
              cx="60"
              cy="60"
              r="50"
              stroke="rgba(37, 99, 235, 0.16)"
              strokeWidth="1.5"
              strokeDasharray="5 6"
            />
            <circle
              className="loader-ring-arc"
              cx="60"
              cy="60"
              r="42"
              stroke="url(#tinezLoaderGrad)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="76 190"
            />
            <path
              className="loader-sine-wave"
              d="M 30 62 C 40 42, 50 42, 60 60 C 70 78, 80 78, 90 58"
              stroke="#2563EB"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="tinezLoaderGrad" x1="18" y1="18" x2="102" y2="102" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="50%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.15" />
              </linearGradient>
            </defs>
          </svg>
          <div className="tinez-loader-core">Σ</div>
        </div>

        <div className="tinez-loader-copy">
          <div className="tinez-loader-brand">
            Tinez<span>MathSpace</span>
          </div>
          <p className="tinez-loader-sub mono-num">{label}</p>
          <div className="tinez-loader-bar" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
    </div>
  );
}

function AccessNotice({ demo, onLogin, triggerKey }) {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setVisible(true);
    setClosing(false);
  }, [triggerKey]);

  useEffect(() => {
    if (!visible || closing || paused) return;
    const t = window.setTimeout(() => {
      setClosing(true);
    }, 6000);
    return () => window.clearTimeout(t);
  }, [visible, closing, paused, triggerKey]);

  useEffect(() => {
    if (!closing) return;
    const t = window.setTimeout(() => setVisible(false), 260);
    return () => window.clearTimeout(t);
  }, [closing]);

  if (!visible) return null;

  return (
    <aside
      className={`access-toast ${closing ? 'is-closing' : ''} ${paused ? 'is-paused' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Lưu ý truy cập bài học"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="access-toast-main">
        <span className="access-toast-icon" aria-hidden="true">
          <NavIcon id="account" />
        </span>
        <div className="access-toast-body">
          <strong>
            {demo ? 'Cần đăng nhập để xem bài học thật' : 'Bài đã cập nhật nhưng bạn chưa xem được?'}
          </strong>
          <p>
            {demo
              ? 'Bạn đang xem dữ liệu mẫu. Đăng nhập tài khoản được cấp để mở bài giảng & đề thi.'
              : 'Kiểm tra đúng tài khoản & quyền khóa học. Với video, thử nút “Mở video ở nguồn” hoặc liên hệ thầy.'}
          </p>
          {demo && (
            <button type="button" className="access-toast-action" onClick={onLogin}>
              Đăng nhập ngay →
            </button>
          )}
        </div>
        <button
          type="button"
          className="access-toast-close"
          aria-label="Đóng thông báo"
          onClick={() => setClosing(true)}
        >
          ×
        </button>
      </div>
      <div className="access-toast-timer" aria-hidden="true">
        <span />
      </div>
    </aside>
  );
}

function PasswordForm({ run }) {
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  return <><p>Mật khẩu mới cần ít nhất 6 ký tự.</p><form onSubmit={e => {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    setBusy(true); setSuccess(false);
    run(async () => {
      if (f.get('password') !== f.get('confirm')) throw Error('Hai mật khẩu mới chưa trùng nhau.');
      await api('account', { action: 'password', currentPassword: f.get('currentPassword'), password: f.get('password') });
      form.reset(); setSuccess(true);
    }).finally(() => setBusy(false));
  }}>
    <Field label="Mật khẩu hiện tại" name="currentPassword" type="password" autoComplete="current-password" required />
    <Field label="Mật khẩu mới" name="password" type="password" autoComplete="new-password" minLength={6} required />
    <Field label="Nhập lại mật khẩu mới" name="confirm" type="password" autoComplete="new-password" minLength={6} required />
    <button className="cta-primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Đổi mật khẩu'}</button>
    {success && <p role="status" className="success">Đã đổi mật khẩu.</p>}
  </form></>;
}

function Lesson({ lesson: l, courseTitle, progress, save, back, demo }) {
  const records = l.resources.filter(r => r.kind === 'record');
  const [idx, setIdx] = useState(0);
  const [note, setNote] = useState(progress?.note || '');
  const [azota, setAzota] = useState(false);
  const [saving, setSaving] = useState(false);
  const record = records[idx];
  const embed = record && embedUrl(record.url);
  async function persist(change) { setSaving(true); try { await save(change); } finally { setSaving(false); } }
  return <>
    <button type="button" className="ghost back-btn" onClick={back}>← Về danh sách bài học</button>
    <div className="section-heading lesson-heading"><div><span className="eyebrow">{courseTitle || 'KHÔNG GIAN BÀI HỌC'}</span><h1 className="lesson-title">{l.title}</h1><p>{date(l.scheduled_at)}</p></div><Badge status={l.status} /></div>
    <div className="study-grid"><div>
      <section className="panel"><div className="section-heading"><h2>Video bài giảng</h2><small className="mono-num">{records.length} record</small></div>
        <div className="tabs">{records.map((r,i) => <button key={i} type="button" className={idx === i ? '' : 'ghost'} aria-pressed={idx === i} onClick={() => setIdx(i)}>Record {i + 1}</button>)}</div>
        {embed ? <iframe title="Video bài giảng" src={embed} className="video" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <div className="video placeholder"><span aria-hidden="true">▷</span><h3>{record ? 'Video này cần mở ở nguồn' : 'Video sẽ xuất hiện tại đây'}</h3><p>{record ? 'Dùng liên kết bên dưới để xem.' : demo ? 'Đây là bài minh họa, chưa có video thật. Đăng nhập tài khoản được cấp để xem nội dung khóa học.' : l.status === 'Đã có bài' ? 'Bài đã cập nhật nhưng chưa có liên kết video. Hãy xem tài liệu bên cạnh hoặc liên hệ thầy để kiểm tra.' : 'Thầy sẽ cập nhật record sau buổi học.'}</p></div>}
        {record && <p><Link url={record.url}>Mở video ở nguồn</Link> · Nếu không phát được hoặc nguồn yêu cầu đăng nhập, dùng liên kết này.</p>}
      </section>
      <section className="panel"><h2>Ghi chú từ thầy</h2><p className="pre">{l.notes || 'Chưa có ghi chú.'}</p></section>
      <section className="panel"><h2>Ghi chú của bạn</h2><label className="field">Ý chính, câu hỏi cần hỏi thầy<textarea rows={5} value={note} onChange={e => setNote(e.target.value)} maxLength={20000} /></label>
        {progress?.note === note && <small role="status">Ghi chú đã lưu{demo ? ' trong phiên demo' : ''}.</small>}
        <div className="actions"><button type="button" disabled={saving} onClick={() => persist({ note })}>{saving ? 'Đang lưu…' : 'Lưu ghi chú'}</button><button type="button" className="ghost" disabled={saving} onClick={() => persist({ completed: !progress?.completed, note })}>{progress?.completed ? '✓ Đã hoàn thành · Đánh dấu chưa học' : 'Đánh dấu đã hoàn thành'}</button></div>
      </section>
    </div><aside>
      <section className="panel"><h2>Tài liệu buổi học</h2>{Object.entries(kinds).filter(([k]) => !['record','azota','meet'].includes(k)).map(([k,label]) => <div className="resource-group" key={k}><strong>{label}</strong>{l.resources.filter(r => r.kind === k).map((r,i) => <Link key={i} url={r.url}>{r.label || label}</Link>)}{!l.resources.some(r => r.kind === k) && <small>Chưa cập nhật</small>}</div>)}</section>
      <section className="panel pale"><h2>Bài tập online</h2><p>Hạn nộp: {date(l.due_at)}</p>{l.resources.filter(r => r.kind === 'azota').map((r,i) => <div key={i}><Link url={r.url}>Mở bài tập Azota</Link>{embedUrl(r.url,'azota') && <><button type="button" className="ghost" onClick={() => setAzota(!azota)}>{azota ? 'Đóng' : 'Thử xem trong trang'}</button>{azota && <iframe title={`Azota ${i + 1}`} src={embedUrl(r.url,'azota')} className="azota" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />}</>}</div>)}{!l.resources.some(r => r.kind === 'azota') && <p>Chưa có bài tập Azota.</p>}<small>Nếu Azota không cho phép nhúng, hãy mở bài tập ở tab mới.</small></section>
      <section className="panel"><h2>Lớp học trực tuyến</h2>{l.resources.filter(r => r.kind === 'meet').map((r,i) => <Link key={i} url={r.url}>Vào phòng Google Meet</Link>)}{!l.resources.some(r => r.kind === 'meet') && <p>Chưa có link phòng học.</p>}</section>
    </aside></div>
  </>;
}

export function Field({ label, ...props }) { return <label className="field">{label}<input {...props} /></label>; }
export function Link({ url, children }) { return safeUrl(url) ? <a href={safeUrl(url)} target="_blank" rel="noopener noreferrer">{children}</a> : <span>Liên kết không hợp lệ</span>; }
function Brand() {
  return <div className="brand"><span className="brand-icon"><svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="1" y="1" width="62" height="62" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" /><path d="M20 24 17 15l9 5 6-9 6 9 9-5-3 9-2 5H22z" fill="#EAB308" /><path d="M24 27h16" stroke="#FEF9C3" strokeWidth="2" strokeLinecap="round" /><path d="M32 41c-6-7-13-8-22-6l4 15c7-1 13 0 18 4 5-4 11-5 18-4l4-15c-9-2-16-1-22 6Z" fill="#2563EB" /><path d="M32 48c-5-4-10-6-16-6m16 6c5-4 10-6 16-6" fill="none" stroke="#DBEAFE" strokeWidth="2" strokeLinecap="round" /></svg></span><div>Tinez<span>MathSpace</span><small>KHÔNG GIAN HỌC TOÁN</small></div></div>;
}
function Section({ title, sub }) { return <div className="section-heading"><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div></div>; }
function CourseCard({ course: c, count, done = 0, onClick }) {
  const t = themeFor(c.category);
  const percent = count ? Math.round(done * 100 / count) : 0;
  const parts = c.title.split('·').map(s => s.trim());
  const subLine = parts.slice(1).join(' · ');
  return <button type="button" className={`bento-course-card cat-${c.category}`} style={themeStyle(c.category)} onClick={onClick}>
    <div className="bento-card-header"><div className="bento-card-head-copy"><span className="bento-cat-pill">{t.label}</span><h3><span className="bento-title-prefix">{parts[0] || t.cover}{subLine ? ' ·' : ''}</span>{subLine && <span className="bento-title-sub">{subLine}</span>}</h3></div><div className="bento-card-art"><CourseArtSvg category={c.category} /></div></div>
    <div className="bento-card-body"><div className="bento-topic-tags">{t.topics.map(topic => <span key={topic}>{topic}</span>)}</div><div className="bento-card-footer"><div className="bento-progress"><span className="mini-ring" style={{ '--p': percent + '%' }} aria-hidden="true" /><div className="bento-progress-meta"><div className="mini-bar" aria-hidden="true"><span style={{ width: percent + '%' }} /></div><small className="mono-num">{percent}% hoàn thành · {count} buổi học</small></div></div><span className="bento-enter-btn">Vào khóa học <span aria-hidden="true">→</span></span></div></div>
  </button>;
}
function Badge({ status }) { return <span className={`badge ${status === 'Đã có bài' ? 'ready' : status === 'Đang cập nhật' ? 'pending' : ''}`}>{status}</span>; }
function Empty({ text }) { return <div className="empty">{text}</div>; }
function Schedule({ lessons, open }) { return <div className="schedule">{lessons.map(l => <button key={l.id} type="button" className="schedule-row" onClick={() => open(l)}><span className="calendar-icon" aria-hidden="true"><NavIcon id="calendar" /></span><span><strong>{l.title}</strong><small>Buổi học: {date(l.scheduled_at)}{l.due_at && ` · Hạn bài tập: ${date(l.due_at)}`}</small></span><Badge status={l.status} /></button>)}{!lessons.length && <Empty text="Chưa có lịch học sắp tới. Bạn có thể ôn lại các bài trong khóa học." />}</div>; }

// Reuse the root when Vite reloads this module during local UI development.
const root = import.meta.hot?.data.root || createRoot(document.getElementById('root'));
if (import.meta.hot) import.meta.hot.data.root = root;
root.render(<App />);
import './refresh.css';
import './responsive.css';
