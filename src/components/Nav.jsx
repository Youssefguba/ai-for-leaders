import { Moon, Sun } from './Icons.jsx'

export default function Nav({ t, theme, onToggleLang, onToggleTheme, home = '' }) {
  return (
    <header className="nav">
      <div className="nav__inner">
        <a href={`${home}#top`} className="logo">
          <span className="accent">G</span>UBA
        </a>
        <nav className="nav__links" aria-label={t.nav.aria}>
          <a href={`${home}#for-you`}>{t.nav.forYou}</a>
          <a href={`${home}#learn`}>{t.nav.learn}</a>
          <a href={`${home}#about`}>{t.nav.about}</a>
          <a href={`${home}#results`}>{t.nav.results}</a>
        </nav>
        <div className="nav__actions">
          <button type="button" className="icon-btn" onClick={onToggleLang} aria-label={t.langAria}>
            {t.langBtn}
          </button>
          <button type="button" className="icon-btn icon-btn--square" onClick={onToggleTheme} aria-label={t.themeAria}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </button>
          <a className="btn btn--primary btn--sm" href="/apply">
            {t.nav.apply}
          </a>
        </div>
      </div>
    </header>
  )
}
