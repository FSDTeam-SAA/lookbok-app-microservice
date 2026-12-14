import { SiteProvider } from "@/components/public/SiteProvider";
import { TitleBar } from "@/components/public/TitleBar";
import { MusicPlayer } from "@/components/public/MusicPlayer";
import { PublicChrome } from "@/components/public/PublicChrome";
import { ToastProvider } from "@/components/ui/Toast";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider placement="bottom-raised">
      <SiteProvider>
        <div className="mx-auto max-w-[980px] px-3 pb-24 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
          <TitleBar />
          {children}
        </div>
        <MusicPlayer />
        <PublicChrome />
      </SiteProvider>
    </ToastProvider>
  );
}
