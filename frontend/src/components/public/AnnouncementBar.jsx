import { useSiteContent } from '../../content/context'
function AnnouncementBar() {
  const { announcement: text } = useSiteContent()
  return (
    <div className="w-full bg-[#E1BEE7] text-plum-deep py-2 px-4 text-center font-label-sm text-label-sm uppercase tracking-widest flex items-center justify-center gap-2 border-b border-lavender-border">
      <span className="material-symbols-outlined text-[16px] text-plum-primary">bakery_dining</span>
      <span>{text.text}</span>
      <span className="hidden sm:inline font-bold">{text.extra}</span>
    </div>
  )
}

export default AnnouncementBar
