import { useSiteContent } from '../../content/context'
import { buildWhatsAppUrl } from '../../config/siteConfig'

function EventosBanner() {
  const { events: text, contact } = useSiteContent()
  return (
    <section className="w-full px-margin-mobile md:px-margin pb-space-xxl">
      <div
        className="max-w-7xl mx-auto rounded-3xl text-on-primary p-space-xl md:p-space-xxl relative overflow-hidden shadow-2xl border-2 border-[#E1BEE7]/40"
        style={{ backgroundColor: '#B6529E' }}
      >
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#E1BEE7]/25 blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#E1BEE7]/20 blur-3xl pointer-events-none"></div>
        <div className="relative z-10 max-w-2xl flex flex-col items-start space-y-space-md">
          <span className="px-3.5 py-1.5 rounded-full bg-[#E1BEE7] text-plum-deep font-label-sm text-label-sm uppercase tracking-widest font-bold shadow-md border border-white/20">
            {text.eyebrow}
          </span>
          <h2 className="font-display-lg text-headline-lg md:text-display-lg text-surface-bright font-serif leading-tight">
            {text.title}
          </h2>
          <p className="font-body-md text-body-md text-surface-card/90 leading-relaxed font-normal">
            {text.description}
          </p>
          <div className="pt-space-sm flex flex-wrap gap-space-md items-center w-full sm:w-auto">
            <a
              className="inline-flex items-center justify-center px-space-xl py-3 rounded-xl bg-[#E1BEE7] text-plum-deep font-bold font-label-lg text-label-lg shadow-lg hover:bg-surface-bright hover:shadow-2xl transition-all duration-300 border border-white/20"
              href={buildWhatsAppUrl(contact, contact.eventsMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="material-symbols-outlined mr-2 text-[20px] text-plum-deep">send</span>
              {text.button}
            </a>
            <span className="font-body-sm text-body-sm text-[#E1BEE7] italic">
              {text.responseNote}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default EventosBanner
