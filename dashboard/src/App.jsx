import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Login from './components/Login'
import AttesaWidget from './components/home/AttesaWidget'
import MeteoWidget from './components/home/MeteoWidget'
import RecensioniWidget from './components/home/RecensioniWidget'
import PrenotazioniWidget from './components/home/PrenotazioniWidget'
import GestisciOrariPanel from './components/panels/GestisciOrariPanel'
import FidelityPanel from './components/panels/FidelityPanel'
import ClientiPanel from './components/panels/ClientiPanel'
import CalendarioPanel from './components/panels/CalendarioPanel'
import AnalyticsPanel from './components/panels/AnalyticsPanel'
import AgendaPanel from './components/panels/AgendaPanel'
import MenuPanel from './components/panels/MenuPanel'
import MediaPanel from './components/panels/MediaPanel'
import FaqPanel from './components/panels/FaqPanel'
import BlogPanel from './components/panels/BlogPanel'
import LocalSeoPanel from './components/panels/LocalSeoPanel'
import RecensioniSitoPanel from './components/panels/RecensioniSitoPanel'
import SocialStudioPanel from './components/panels/SocialStudioPanel'
import DesignPanel from './components/panels/DesignPanel'
import EmailMarketingPanel from './components/panels/EmailMarketingPanel'
import PanoramicaSitoPanel from './components/panels/PanoramicaSitoPanel'
import BuoniRegaloPanel from './components/panels/BuoniRegaloPanel'
import FloatingButton from './components/FloatingButton'
import ModalPrenotazione from './components/ModalPrenotazione'
import styles from './App.module.css'

export default function App() {
  const [view, setView] = useState('home')
  const [authed, setAuthed] = useState(() => !!localStorage.getItem('bb-auth-token'))
  const [modalOpen, setModalOpen] = useState(false)
  const [refreshCalendario, setRefreshCalendario] = useState(0)

  useEffect(() => {
    function onExpired() {
      localStorage.removeItem('bb-auth-token')
      setAuthed(false)
    }
    window.addEventListener('bb-auth-expired', onExpired)
    return () => window.removeEventListener('bb-auth-expired', onExpired)
  }, [])

  if (!authed) return <Login onLogin={() => setAuthed(true)} />

  function handleLogout() {
    localStorage.removeItem('bb-auth-token')
    setAuthed(false)
  }

  function renderContent() {
    switch (view) {
      case 'home': return (
        <div>
          <AttesaWidget />
          <PrenotazioniWidget onNavigate={setView} />
          <MeteoWidget />
          <RecensioniWidget />
        </div>
      )
      case 'calendario': return <CalendarioPanel key={refreshCalendario} />
      case 'gestisci-orari': return <GestisciOrariPanel />
      case 'fidelity':   return <FidelityPanel />
      case 'clienti':    return <ClientiPanel />
      case 'buoni-regalo': return <BuoniRegaloPanel />
      case 'analytics':  return <AnalyticsPanel />
      case 'agenda':     return <AgendaPanel />
      case 'panoramica': return <PanoramicaSitoPanel />
      case 'menu':       return <MenuPanel />
      case 'media':      return <MediaPanel />
      case 'faq':        return <FaqPanel />
      case 'blog':       return <BlogPanel />
      case 'local-seo':  return <LocalSeoPanel />
      case 'recensioni': return <RecensioniSitoPanel />
      case 'social-studio':    return <SocialStudioPanel />
      case 'design':           return <DesignPanel />
      case 'email-marketing':  return <EmailMarketingPanel />
      default: return null
    }
  }

  return (
    <div className={styles.layout}>
      <Sidebar view={view} onNav={setView} onLogout={handleLogout} />
      <div className={styles.main}>
        <main className={`${styles.content} ${view === 'analytics' || view === 'email-marketing' ? styles.contentFullWidth : ''}`}>
          {renderContent()}
        </main>
      </div>

      {view !== 'social-studio' && <FloatingButton onClick={() => setModalOpen(true)} />}

      {modalOpen && (
        <ModalPrenotazione
          onClose={() => setModalOpen(false)}
          onSuccess={() => {
            setModalOpen(false)
            setRefreshCalendario(r => r + 1)
          }}
        />
      )}
    </div>
  )
}
