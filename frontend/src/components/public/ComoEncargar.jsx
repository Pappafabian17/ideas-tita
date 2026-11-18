import { useSiteContent } from '../../content/context'

function ComoEncargar() {
  const { ordering: text } = useSiteContent()
  return (
    <section className="w-full px-margin-mobile md:px-margin py-space-xxl bg-surface">
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-xl mx-auto mb-space-xl">
          <span className="inline-block font-label-sm text-label-sm uppercase tracking-widest text-plum-deep bg-[#E1BEE7] px-3.5 py-1 rounded-full border border-lavender-border font-bold">
            {text.eyebrow}
          </span>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-ink-dark mt-space-sm font-serif">
            {text.title}
          </h2>
          <p className="font-body-md text-body-md text-ink-muted mt-space-xs">
            {text.description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter relative">
          {text.steps.map((step, index) => (
            <div
              key={index}
              className="bg-surface-card p-space-lg rounded-2xl shadow-sm hover:shadow-md transition-shadow relative border border-lavender-border"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#E1BEE7] text-plum-deep flex items-center justify-center font-headline-sm text-headline-sm font-serif mb-space-md font-bold shadow-sm border border-lavender-border">
                {index + 1}
              </div>
              <h3 className="font-headline-sm text-headline-sm text-plum-deep font-serif mb-space-xs">{step.title}</h3>
              <p className="font-body-sm text-body-sm text-ink-muted leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>

        {text.guaranteeEnabled && <div className="mt-space-xl p-space-lg rounded-2xl bg-[#E1BEE7]/40 border-2 border-lavender-border flex flex-col md:flex-row items-center justify-between gap-space-md shadow-sm">
          <div className="flex items-center gap-space-md">
            <div className="w-14 h-14 rounded-2xl bg-[#E1BEE7] text-plum-deep flex items-center justify-center flex-shrink-0 shadow-sm border border-lavender-border">
              <span className="material-symbols-outlined text-[28px] text-plum-deep">favorite</span>
            </div>
            <div>
              <h4 className="font-label-lg text-label-lg text-plum-deep font-bold">{text.guaranteeTitle}</h4>
              <p className="font-body-sm text-body-sm text-ink-muted">
                {text.guaranteeDescription}
              </p>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <span className="font-headline-sm text-headline-sm text-plum-deep font-serif italic">{text.guaranteeSignature}</span>
          </div>
        </div>}
      </div>
    </section>
  )
}

export default ComoEncargar
