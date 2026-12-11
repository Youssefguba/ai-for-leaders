import { useEffect, useState } from 'react'
import { T } from './data/content.js'
import Nav from './components/Nav.jsx'
import Hero from './components/Hero.jsx'
import VideoIntro from './components/VideoIntro.jsx'
import WhoFor from './components/WhoFor.jsx'
import ForYou from './components/ForYou.jsx'
import Learn from './components/Learn.jsx'
import After from './components/After.jsx'
import About from './components/About.jsx'
import StickyCta from './components/StickyCta.jsx'
import Details from './components/Details.jsx'
import Results from './components/Results.jsx'
import Apply from './components/Apply.jsx'
import Faq from './components/Faq.jsx'
import Footer from './components/Footer.jsx'
import ApplyPage from './components/ApplyPage.jsx'
import RefundPage from './components/RefundPage.jsx'

const APPLY_URL = '/apply'
const PATH = window.location.pathname.replace(/\/+$/, '')
const isApplyPage = () => PATH === '/apply'
const isRefundPage = () => PATH === '/refund'

const THEME_KEY = 'theme-choice'
// Arabic is the default; a language is only remembered after the visitor picks one.
const LANG_KEY = 'lang-choice'

function load(key, allowed, fallback) {
  try {
    const v = localStorage.getItem(key)
    return allowed.includes(v) ? v : fallback
  } catch {
    return fallback
  }
}

export default function App() {
  const [lang, setLang] = useState(() => load(LANG_KEY, ['en', 'ar'], 'ar'))
  // Light is the default; a theme is only remembered after the visitor picks one.
  const [choice, setChoice] = useState(() => load(THEME_KEY, ['dark', 'light'], null))
  const theme = choice ?? 'light'
  const t = T[lang]
  const onApply = isApplyPage()
  const onRefund = isRefundPage()

  useEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const toggleLang = () =>
    setLang((l) => {
      const next = l === 'ar' ? 'en' : 'ar'
      try {
        localStorage.setItem(LANG_KEY, next)
        localStorage.removeItem('lang')
      } catch {
        /* storage unavailable */
      }
      return next
    })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setChoice(next)
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      /* storage unavailable */
    }
  }

  return (
    <>
      <Nav
        t={t}
        theme={theme}
        onToggleLang={toggleLang}
        onToggleTheme={toggleTheme}
        home={onApply || onRefund ? '/' : ''}
      />
      {onApply ? (
        <main>
          <ApplyPage t={t} lang={lang} />
        </main>
      ) : onRefund ? (
        <main>
          <RefundPage t={t} lang={lang} />
        </main>
      ) : (
      <main>
        <Hero t={t} />
        <VideoIntro t={t} />
        <WhoFor t={t} />
        <ForYou t={t} />
        <Learn t={t} />
        <After t={t} />
        <About t={t} />
        <Results t={t} />
        <Details t={t} href={APPLY_URL} />
        <Faq t={t} />
        <Apply t={t} href={APPLY_URL} />
        <StickyCta t={t} href={APPLY_URL} />
      </main>
      )}
      <Footer t={t} />
    </>
  )
}
