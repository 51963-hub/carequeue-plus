import { Outlet } from 'react-router-dom';
import TopNavbar from './TopNavbar';
import AmbientBackground from './AmbientBackground';
import ShareButton from './ShareButton';
import { useLang } from '../context/LanguageContext';

export default function AppShell() {
  const { t } = useLang();
  return (
    <div className="relative flex min-h-[100dvh] flex-col">
      <AmbientBackground />
      <TopNavbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-10 pt-5 sm:px-5 sm:pt-6">
        <Outlet />
      </main>
      <footer className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 pb-safe pt-2 text-center text-xs text-slate-500 sm:flex-row sm:px-5 sm:text-left">
        <p>{t('common.footer')}</p>
        <ShareButton />
      </footer>
    </div>
  );
}
