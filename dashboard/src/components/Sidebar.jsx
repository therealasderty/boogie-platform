import React, { useState } from 'react'
import styles from './Sidebar.module.css'
import {
  IconHome, IconCalendar, IconFidelity,
  IconClienti, IconLogout, IconMenu, IconClose, IconAnalytics, IconAgenda, IconClock, IconForkKnife, IconImages, IconFaq, IconBlog, IconLocalSeo, IconStar, IconSocialStudio, IconDesign, IconExternalLink, IconMarketing, IconPanoramica, IconGift,
} from '../icons/index.jsx'

const NAV_ITEMS = [
  { id: 'home',       Icon: IconHome,      label: 'Home' },
  { id: 'separator',  section: 'Prenotazioni' },
  { id: 'calendario', Icon: IconCalendar,  label: 'Calendario Prenotazioni' },
  { id: 'gestisci-orari', Icon: IconClock, label: 'Gestisci Orari' },
  { id: 'separator2', section: 'Clienti' },
  { id: 'fidelity',     Icon: IconFidelity,  label: 'Programma Fidelity' },
  { id: 'clienti',      Icon: IconClienti,   label: 'Database Clienti' },
  { id: 'buoni-regalo', Icon: IconGift,      label: 'Buoni Regalo' },
  { id: 'separator3', section: 'Gestione sito' },
  { id: 'panoramica', Icon: IconPanoramica, label: 'Panoramica Sito' },
  { id: 'menu',       Icon: IconForkKnife, label: 'Menu' },
  { id: 'agenda',     Icon: IconAgenda,    label: 'Appuntamenti' },
  { id: 'media',      Icon: IconImages,    label: 'Libreria Media' },
  { id: 'recensioni', Icon: IconStar,      label: 'Recensioni' },
  { id: 'faq',        Icon: IconFaq,       label: 'FAQ' },
  { id: 'blog',       Icon: IconBlog,      label: 'Blog' },
  { id: 'local-seo',  Icon: IconLocalSeo,  label: 'Local SEO' },
  { id: 'separator4', section: 'Statistiche' },
  { id: 'analytics',  Icon: IconAnalytics, label: 'Analytics' },
  { id: 'separator5', section: 'Marketing' },
  { id: 'social-studio',   Icon: IconSocialStudio, label: 'Social Studio' },
  { id: 'design',          Icon: IconDesign,       label: 'Grafiche' },
  { id: 'email-marketing', Icon: IconMarketing,    label: 'Email Marketing' },
  { id: 'separator6', section: 'Tools' },
  { id: 'tool-airtable', Icon: IconExternalLink, label: 'Airtable',  href: 'https://airtable.com/' },
  { id: 'tool-netlify',  Icon: IconExternalLink, label: 'Netlify',   href: 'https://www.netlify.com/' },
  { id: 'tool-brevo',    Icon: IconExternalLink, label: 'Brevo',     href: 'https://app.brevo.com/' },
]

export default function Sidebar({ view, onNav, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  function handleNav(id) { onNav(id); setMobileOpen(false) }

  const navContent = (
    <>
      <button className={styles.logo} onClick={() => handleNav('home')}>
        <img src="/Logo-Gold.svg" alt="Boogie Bistrot" className={styles.logoImg} />
        <div>
          <div className={styles.logoText}>Boogie Bistrot</div>
          <div className={styles.logoSub}>Gestionale</div>
        </div>
      </button>
      <nav className={styles.nav}>
        {NAV_ITEMS.map((item) => {
          if (item.section) return (
            <React.Fragment key={item.id}>
              <div className={styles.divider} />
              <div className={styles.sectionLabel}>{item.section}</div>
            </React.Fragment>
          )
          if (item.href) return (
            <a key={item.id} href={item.href} target="_blank" rel="noreferrer" className={styles.item}>
              <span className={styles.icon}><item.Icon /></span>
              <span className={styles.label}>{item.label}</span>
            </a>
          )
          return (
            <button key={item.id} className={`${styles.item} ${view === item.id ? styles.active : ''}`} onClick={() => handleNav(item.id)}>
              <span className={styles.icon}><item.Icon /></span>
              <span className={styles.label}>{item.label}</span>
            </button>
          )
        })}
      </nav>
      <div className={styles.bottom}>
        <button className={styles.logoutBtn} onClick={onLogout}>
          <IconLogout size={15} />
          Esci
        </button>
      </div>
    </>
  )

  return (
    <>
      <aside className={styles.sidebar}>{navContent}</aside>
      <div className={styles.mobileBar}>
        <button className={styles.mobileLogoRow} onClick={() => handleNav('home')}>
          <img src="/Logo-Gold.svg" alt="" style={{ height: '24px' }} />
          <span className={styles.mobileTitle}>Boogie Bistrot</span>
        </button>
        <button className={styles.hamburger} onClick={() => setMobileOpen(o => !o)}>
          {mobileOpen ? <IconClose size={20} weight="regular" /> : <IconMenu size={20} weight="regular" />}
        </button>
      </div>
      {mobileOpen && (
        <div className={styles.mobileOverlay} onClick={() => setMobileOpen(false)}>
          <div className={styles.mobileMenu} onClick={e => e.stopPropagation()}>
            {navContent}
          </div>
        </div>
      )}
    </>
  )
}