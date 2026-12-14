// Decorative retro window title bar ("my lookbook - Web Explorer").
export function TitleBar() {
  return (
    <header aria-hidden="true" className="rise titlebar flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:gap-3 sm:px-4">
      <span className="font-display text-base text-ink sm:text-lg">†</span>
      <span className="min-w-0 flex-1 truncate font-display text-[13.5px] text-ink drop-shadow min-[400px]:text-[15px] sm:text-lg">
        my lookbook - Web Explorer
      </span>
      <div className="flex shrink-0 gap-1.5">
        <span className="winbtn winbtn-sm">_</span>
        <span className="winbtn winbtn-sm">□</span>
        <span className="winbtn winbtn-sm winbtn-close">×</span>
      </div>
    </header>
  );
}
