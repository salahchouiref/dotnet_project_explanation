import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { lessons, steps } from '../lessons/index.js';
import { useStored } from '../lib/useStored.js';
import Search from './Search.jsx';

const PAGES = [['/', 'Home'], ['/code', 'All the code'], ['/api', 'The API'], ['/review', 'Review questions']];

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const onKey = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="layout">
      <a className="skip" href="#content" onClick={event => { event.preventDefault(); document.getElementById('content').focus(); }}>Go to the content</a>
      <header className="topbar">
        <button className="menu-button" aria-expanded={menuOpen} aria-controls="menu" onClick={() => setMenuOpen(!menuOpen)}>Menu</button>
        <NavLink className="brand" to="/"><img src="./favicon.svg" alt="" width="26" height="26" />FraudGraph <span>explained</span></NavLink>
        <button className="search-button" onClick={() => setSearchOpen(true)}>Search <kbd>Ctrl K</kbd></button>
        <ThemeButton />
      </header>
      {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} />}
      <Menu open={menuOpen} />
      <main id="content" tabIndex={-1}><Outlet /></main>
      {searchOpen && <Search onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

function ThemeButton() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
    setTheme(next);
  }
  return <button className="theme-button" onClick={toggle}>{theme === 'dark' ? 'Light' : 'Dark'}</button>;
}

function Menu({ open }) {
  const [done] = useStored('done', []);
  return (
    <nav id="menu" className={`menu ${open ? 'open' : ''}`} aria-label="Lessons">
      <ul>{PAGES.map(([to, name]) => <li key={to}><NavLink to={to} end={to === '/'}>{name}</NavLink></li>)}</ul>
      <div className="progress">
        <span>{lessons.filter(l => done.includes(l.id)).length} of {lessons.length} lessons done</span>
        <progress max={lessons.length} value={lessons.filter(l => done.includes(l.id)).length} />
      </div>
      {steps.map(step => (
        <section key={step.name}>
          <h2>{step.name}</h2>
          <ul>
            {step.lessons.map(lesson => (
              <li key={lesson.id}>
                <NavLink to={`/lesson/${lesson.id}`} className={done.includes(lesson.id) ? 'done' : ''}>
                  {lesson.title}{done.includes(lesson.id) && <span className="visually-hidden"> (done)</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}
