import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ThemeProvider } from './context/ThemeContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar, type NavTab } from './components/Navbar';
import { TopBar } from './components/TopBar';
import { StoreView } from './views/StoreView';
import { InstalledView } from './views/InstalledView';
import { SettingsView, type SettingsTab } from './views/SettingsView';
import { AppDetailView } from './views/AppDetailView';
import { BottomUtilityDock } from './components/BottomUtilityDock';
import { ToastContainer } from './components/ToastContainer';
import { PrerequisitePromptModal } from './components/PrerequisitePromptModal';
import { DirectoryPickerModal } from './components/DirectoryPickerModal';
import { checkInstalledMirrorStatus, isUpdateAvailable } from './utils/semver';
import type { KoruDeepLinkTarget, StoreApp } from './types';

function KoruShell() {
  const [currentTab, setCurrentTab] = useState<NavTab>('store');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<StoreApp | null>(null);
  const [pendingDeepLink, setPendingDeepLink] = useState<KoruDeepLinkTarget | null>(null);
  const { apps, installedMap, getChannelLatestRelease } = useStore();
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bridge = window.anticStoreDesktop;
    if (!bridge) return;

    void bridge.getPendingDeepLink().then((target) => {
      if (target) setPendingDeepLink(target);
    });

    const unsubscribe = bridge.onDeepLink((target) => {
      setPendingDeepLink(target);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!pendingDeepLink) return;
    if (pendingDeepLink.action === 'installed') {
      setSelectedApp(null);
      setCurrentTab('installed');
      setPendingDeepLink(null);
      return;
    }
    if (pendingDeepLink.action === 'settings') {
      setSelectedApp(null);
      setCurrentTab('settings');
      setPendingDeepLink(null);
      return;
    }
    if (pendingDeepLink.action === 'store') {
      setSelectedApp(null);
      setCurrentTab('store');
      setPendingDeepLink(null);
      return;
    }
    if (pendingDeepLink.action === 'app' && pendingDeepLink.appId) {
      if (apps.length === 0) return;
      const targetId = pendingDeepLink.appId.toLowerCase();
      const matched = apps.find((a) => a.id.toLowerCase() === targetId);
      if (matched) {
        setSelectedApp(matched);
        setCurrentTab('store');
      } else {
        setSelectedApp(null);
        setCurrentTab('store');
      }
      setPendingDeepLink(null);
    }
  }, [pendingDeepLink, apps]);

  const currentSelectedApp = selectedApp
    ? apps.find((app) => app.id === selectedApp.id) || selectedApp
    : null;

  const detailInstalled = currentSelectedApp ? installedMap[currentSelectedApp.id] : undefined;
  const detailChannelRelease = currentSelectedApp
    ? getChannelLatestRelease(currentSelectedApp) || currentSelectedApp.latestRelease
    : null;
  const detailEffectiveVersion =
    detailChannelRelease?.version || currentSelectedApp?.latestVersion;
  const detailIsComingSoon = currentSelectedApp
    ? currentSelectedApp.downloadable === false || Boolean(currentSelectedApp.comingSoon)
    : false;
  const detailHasUpdate = Boolean(
    currentSelectedApp &&
      detailInstalled &&
      isUpdateAvailable(detailInstalled.version, detailEffectiveVersion)
  );
  const detailIsNew = Boolean(currentSelectedApp?.new) && !detailIsComingSoon;
  const detailMirrorStatus = currentSelectedApp
    ? checkInstalledMirrorStatus(
        detailInstalled?.version,
        currentSelectedApp.latestVersion,
        currentSelectedApp.releases,
        currentSelectedApp.syncError,
        { appId: currentSelectedApp.id, matchVersionSuffix: currentSelectedApp.matchVersionSuffix }
      )
    : { isUnofficial: false, isAheadOfOfficial: false, isMissingFromMirrors: false };

  const activeSpotlightKind: 'danger' | 'accent' | null = currentSelectedApp
    ? detailMirrorStatus.isUnofficial
      ? 'danger'
      : !detailIsComingSoon && (detailIsNew || detailHasUpdate)
      ? 'accent'
      : null
    : null;

  useEffect(() => {
    if (!activeSpotlightKind) return;
    const handlePointerMove = (e: PointerEvent) => {
      const el = spotlightRef.current;
      if (!el) return;
      el.style.setProperty('--spot-x', `${e.clientX}px`);
      el.style.setProperty('--spot-y', `${e.clientY}px`);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [activeSpotlightKind]);

  const handleSelectTab = (tab: NavTab) => {
    setSelectedApp(null);
    setCurrentTab(tab);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim() && (currentTab !== 'store' || selectedApp)) {
      setSelectedApp(null);
      setCurrentTab('store');
    }
  };

  const handleSelectAppById = (appId: string) => {
    const found = apps.find((app) => app.id === appId);
    if (found) {
      setSelectedApp(found);
      setCurrentTab('store');
    }
  };

  const pageKey = currentSelectedApp ? `detail:${currentSelectedApp.id}` : currentTab;
  const backLabel = currentTab === 'installed' ? 'Yüklü Uygulamalara Dön' : 'Mağazaya Dön';

  return (
    <div className="relative min-h-screen text-primary transition-colors duration-200">
      {activeSpotlightKind && (
        <div
          ref={spotlightRef}
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        >
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              activeSpotlightKind === 'danger'
                ? 'page-danger-spotlight-aura'
                : 'page-update-spotlight-aura'
            }`}
          />
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              activeSpotlightKind === 'danger'
                ? 'page-danger-spotlight-cursor'
                : 'page-update-spotlight-cursor'
            }`}
          />
        </div>
      )}

      <Navbar currentTab={currentTab} onSelectTab={handleSelectTab} />

      <div className="relative z-10 flex min-h-screen flex-col pl-20">
        <TopBar searchQuery={searchQuery} onSearchChange={handleSearchChange} />

        <main className="relative flex-1 w-full mx-auto px-3 sm:px-6 lg:px-8 pb-20 pt-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={pageKey}
              initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {currentSelectedApp ? (
                <AppDetailView
                  app={currentSelectedApp}
                  backLabel={backLabel}
                  onBack={() => setSelectedApp(null)}
                />
              ) : currentTab === 'store' ? (
                <StoreView
                  onSelectApp={setSelectedApp}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                />
              ) : currentTab === 'installed' ? (
                <InstalledView
                  onSelectApp={setSelectedApp}
                  onBrowseStore={() => handleSelectTab('store')}
                />
              ) : (
                <SettingsView requestedTab={settingsTab} onRequestTab={setSettingsTab} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ToastContainer onSelectAppById={handleSelectAppById} />
      <BottomUtilityDock onSelectAppById={handleSelectAppById} />
      <PrerequisitePromptModal />
      <DirectoryPickerModal />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <StoreProvider>
        <KoruShell />
      </StoreProvider>
    </ThemeProvider>
  );
}
