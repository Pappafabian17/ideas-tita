import { SiteContentContext } from '../content/context'
import AnnouncementBar from '../components/public/AnnouncementBar'
import Header from '../components/public/Header'
import Hero from '../components/public/Hero'
import Philosophy from '../components/public/Philosophy'
import CategoryCatalog from '../components/public/CategoryCatalog'
import { CategoriesContext } from '../categories/context'
import { useCategoryList } from '../categories/useCategoryList'
import ComoEncargar from '../components/public/ComoEncargar'
import EventosBanner from '../components/public/EventosBanner'
import Footer from '../components/public/Footer'

export default function PublicSiteView({ content, preview = false }) {
  const categoryState = useCategoryList(true)
  function preventNavigation(event) {
    if (preview && event.target.closest?.('a')) {
      event.preventDefault()
      event.stopPropagation()
    }
  }
  return (
    <SiteContentContext.Provider value={content}>
      <CategoriesContext.Provider value={categoryState}>
      <div className="public-site w-full bg-surface font-body-md text-body-md text-on-surface antialiased"
        onClickCapture={preventNavigation}
        onKeyDownCapture={(event) => { if (event.key === 'Enter') preventNavigation(event) }}>
        {content.announcement.enabled && <AnnouncementBar />}
        <Header />
        <main className="w-full bg-surface">
          <div className="flex flex-col w-full">
            <Hero />
            {content.history.enabled && <Philosophy />}
            <CategoryCatalog />
            {content.ordering.enabled && <ComoEncargar />}
            {content.events.enabled && <EventosBanner />}
          </div>
        </main>
        <Footer />
      </div>
      </CategoriesContext.Provider>
    </SiteContentContext.Provider>
  )
}
