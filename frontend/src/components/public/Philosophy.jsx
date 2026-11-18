import { useSiteContent } from '../../content/context'

function Philosophy() {
  const { history: text } = useSiteContent()
  return (
    <section className="w-full bg-vanilla-cream py-space-xxl border-y border-lavender-border/70" id="filosofia">
      <div className="max-w-6xl mx-auto px-margin-mobile md:px-margin">
        <div className="text-center max-w-3xl mx-auto mb-space-xl">
          <span className="inline-block font-label-sm text-label-sm uppercase tracking-widest text-plum-deep bg-[#E1BEE7] px-3.5 py-1 rounded-full border border-lavender-border font-bold">
            {text.eyebrow}
          </span>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-ink-dark mt-space-sm font-serif">
            {text.title}
          </h2>
          <p className="font-body-md text-body-md text-ink-muted mt-space-sm leading-relaxed">
            {text.description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
          {text.pillars.map((pillar, index) => (
            <div
              key={index}
              className="bg-surface-card p-space-lg rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col items-center text-center group border border-lavender-border hover:border-[#E1BEE7]"
            >
              <div className="w-16 h-16 rounded-2xl bg-[#E1BEE7]/60 group-hover:bg-[#E1BEE7] transition-colors flex items-center justify-center mb-space-md text-plum-deep border border-lavender-border shadow-inner">
                <span className="material-symbols-outlined text-[30px]">{['cottage', 'local_florist', 'cookie'][index]}</span>
              </div>
              <span className="font-headline-sm text-headline-sm text-plum-deep font-serif mb-space-xs">
                {pillar.title}
              </span>
              <p className="font-body-sm text-body-sm text-ink-muted leading-relaxed">{pillar.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Philosophy
