import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import {
  Settings2,
  Sparkles,
  Moon,
  Sun,
  Monitor,
  Check,
  Layers,
  AppWindow,
  Square,
  HardDriveDownload,
  FolderOpen,
  Bell,
  BellRing,
  Power,
  FlaskConical,
  ShieldCheck,
  PanelBottom,
  LogOut,
  Minimize2,
  HardDrive,
  Trash2,
  RefreshCw,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Gauge,
  RotateCcw,
  X,
  Image,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useTheme,
  ACCENT_PALETTES,
  DEFAULT_STORE_BANNER_URL,
} from '../context/ThemeContext';
import { useStore } from '../context/StoreContext';
import { Footer } from '../components/Footer';
import { GitHubTokenCard } from '../components/GitHubTokenCard';
import { formatBytes, formatTurkishDate } from '../utils/semver';
import type {
  AccentColor,
  InstallMode,
  KoruProfileManifest,
  StoreApp,
  ThemeMode,
  UIStyle,
} from '../types';
import type { DesktopWindowCloseBehavior } from '../types/electron';

export type SettingsTab =
  | 'general'
  | 'install'
  | 'notifications'
  | 'system'
  | 'appearance'
  | 'advanced';

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string; icon: ReactNode; description: string }> = [
  {
    id: 'general',
    label: 'Genel',
    icon: <Settings2 className="w-3.5 h-3.5" />,
    description:
      'Kurulum motorunu, arka plan güncellemelerini ve temel çalışma tercihlerini yönetin.',
  },
  {
    id: 'install',
    label: 'Kurulum',
    icon: <HardDriveDownload className="w-3.5 h-3.5" />,
    description: 'İndirme önbelleği, hız limiti ve yükleyici temizliği gibi kurulum davranışları.',
  },
  {
    id: 'notifications',
    label: 'Bildirimler',
    icon: <Bell className="w-3.5 h-3.5" />,
    description: 'Sistem bildirimlerini ve uygulama içi uyarıları özelleştirin.',
  },
  {
    id: 'system',
    label: 'Sistem',
    icon: <Power className="w-3.5 h-3.5" />,
    description: 'Otomatik başlatma, sistem tepsisi ve pencere kapatma davranışı.',
  },
  {
    id: 'appearance',
    label: 'Görünüm',
    icon: <Sparkles className="w-3.5 h-3.5" />,
    description: 'Tasarım dili, renk teması ve aksan rengi tercihleri.',
  },
  {
    id: 'advanced',
    label: 'Gelişmiş',
    icon: <Layers className="w-3.5 h-3.5" />,
    description: 'GitHub erişimi, profil yedekleme ve gelişmiş araçlar.',
  },
];

function SettingsSection({
  icon,
  title,
  description,
  actions,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="p-6 rounded-3xl bg-card border border-subtle space-y-4 transition-colors hover:border-hover"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-modal border border-subtle flex items-center justify-center shrink-0 accent-text">
            {icon}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-primary">{title}</h2>
            <p className="text-xs text-muted">{description}</p>
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
      {children}
    </motion.div>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      whileTap={{ scale: 0.94 }}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
        disabled ? 'opacity-60 cursor-wait' : 'cursor-pointer'
      } ${checked ? 'bg-accent border-accent' : 'bg-card border-subtle'}`}
    >
      <motion.span
        animate={{ x: checked ? 20 : 4 }}
        transition={{ type: 'spring', stiffness: 620, damping: 34 }}
        className="inline-block h-4 w-4 rounded-full bg-white shadow-sm"
      />
    </motion.button>
  );
}

export function SettingsView({
  requestedTab,
  onRequestTab,
}: {
  requestedTab?: SettingsTab;
  onRequestTab?: (tab: SettingsTab) => void;
} = {}) {
  const {
    activeTheme,
    resolvedTheme,
    setTheme,
    activeAccent,
    setAccent,
    activeUIStyle,
    setUIStyle,
    storeBannerUrl,
    setStoreBannerUrl,
  } = useTheme();
  const {
    platformInfo,
    installMode,
    setInstallMode,
    officialSource,
    githubTokenConfigured,
    githubTokenStatusLoaded,
    notificationPermission,
    desktopNotificationsEnabled,
    inAppNotificationsEnabled,
    autostartEnabled,
    autostartSupported,
    autostartUpdating,
    autostartInTray,
    showTrayIcon,
    closeBehavior,
    autoCleanInstallers,
    backgroundUpdatesEnabled,
    stagedUpdates,
    stagingAppIds,
    downloadsCache,
    isLoadingCache,
    setDesktopNotificationsEnabled,
    setInAppNotificationsEnabled,
    setBackgroundUpdatesEnabled,
    requestNotificationPermission,
    sendTestNotification,
    toggleAutostart,
    setAutostartInTray,
    setShowTrayIcon,
    setCloseBehavior,
    setAutoCleanInstallers,
    downloadSpeedLimitBps,
    customInstallDir,
    askDownloadDirOnInstall,
    setDownloadSpeedLimit,
    setCustomInstallDir,
    chooseCustomInstallDir,
    setAskDownloadDirOnInstall,
    refreshDownloadsCache,
    clearDownloadsCache,
    applyStagedUpdate,
    discardStagedUpdate,
    exportStoreProfile,
    importStoreProfile,
    restoreProfileApps,
  } = useStore();

  const [internalTab, setInternalTab] = useState<SettingsTab>('general');
  const activeTab = requestedTab ?? internalTab;
  const setActiveTab = (tab: SettingsTab) => {
    setInternalTab(tab);
    onRequestTab?.(tab);
  };
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importedProfile, setImportedProfile] = useState<{
    manifest: KoruProfileManifest;
    missingApps: StoreApp[];
  } | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [restoringProfile, setRestoringProfile] = useState(false);
  const [bannerUrlDraft, setBannerUrlDraft] = useState(storeBannerUrl);
  const [bannerUrlError, setBannerUrlError] = useState<string | null>(null);

  const saveBannerUrl = (url: string) => {
    const normalizedUrl = url.trim();
    if (normalizedUrl) {
      try {
        const parsedUrl = new URL(normalizedUrl);
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          throw new Error('URL http:// veya https:// ile başlamalı.');
        }
      } catch {
        setBannerUrlError('Geçerli bir http:// veya https:// görsel bağlantısı girin.');
        return;
      }
    }

    if (!setStoreBannerUrl(normalizedUrl)) {
      setBannerUrlError('Geçerli bir http:// veya https:// görsel bağlantısı girin.');
      return;
    }
    setBannerUrlDraft(normalizedUrl);
    setBannerUrlError(null);
  };

  const handleClearCache = async () => {
    setClearingCache(true);
    setCacheNotice(null);
    try {
      const res = await clearDownloadsCache();
      if (res.deletedCount > 0) {
        setCacheNotice(`${res.deletedCount} önbellek dosyası silindi (${formatBytes(res.freedBytes)} alan açıldı).`);
      } else {
        setCacheNotice('Silinecek önbellek dosyası bulunamadı.');
      }
    } finally {
      setClearingCache(false);
    }
  };

  const handleExportProfile = () => {
    setProfileError(null);
    setProfileNotice(null);
    const manifest = exportStoreProfile();
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'koru-profilim.koruprofile.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setProfileNotice(
      `Profil dışa aktarıldı (${manifest.installedApps.length} kurulu uygulama, ${Object.keys(manifest.appChannels).length} kanal tercihi).`
    );
  };

  const handleImportProfileFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProfileError(null);
    setProfileNotice(null);
    try {
      const text = await file.text();
      const result = importStoreProfile(text);
      setImportedProfile(result);
      setProfileNotice(
        `Profil tercihleri uygulandı. ${
          result.missingApps.length > 0
            ? `${result.missingApps.length} eksik uygulama kurulum için hazır.`
            : 'Listedeki tüm uygulamalar zaten kurulu.'
        }`
      );
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Profil dosyası okunamadı.');
      setImportedProfile(null);
    }
  };

  const handleRestoreMissingApps = async () => {
    if (!importedProfile || importedProfile.missingApps.length === 0) return;
    setRestoringProfile(true);
    setProfileError(null);
    try {
      const count = await restoreProfileApps(importedProfile.missingApps.map((a) => a.id));
      setProfileNotice(`${count} uygulama eşzamanlı indirme kuyruğuna eklendi.`);
      setImportedProfile((prev) => (prev ? { ...prev, missingApps: [] } : null));
    } finally {
      setRestoringProfile(false);
    }
  };

  const permissionLabel =
    notificationPermission === 'granted'
      ? 'İzin Verildi'
      : notificationPermission === 'denied'
      ? 'Tarayıcı / Sistem Tarafından Engellendi'
      : notificationPermission === 'unsupported'
      ? 'Bu Ortamda Desteklenmiyor'
      : 'İzin Bekleniyor';

  const stagedEntries = Object.values(stagedUpdates);
  const activeTabMeta = SETTINGS_TABS.find((tab) => tab.id === activeTab) || SETTINGS_TABS[0];

  return (
    <div className="w-full flex flex-col justify-between min-h-full gap-6">
      <div className="w-full space-y-5">
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl border accent-border accent-subtle p-2.5 accent-text">
              <Settings2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-primary">Ayarlar</h1>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={activeTabMeta.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="mt-1 text-xs text-muted max-w-2xl"
                >
                  {activeTabMeta.description}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Ayar Kategorileri"
            className="koza-nav-capsule flex items-center gap-1 p-1.5 rounded-full bg-island border border-subtle shadow-sm overflow-x-auto no-scrollbar max-w-full"
          >
            {SETTINGS_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-colors duration-200 select-none whitespace-nowrap shrink-0 cursor-pointer outline-none ${
                    isActive ? 'text-white font-bold' : 'text-secondary hover:text-primary hover:bg-card-hover/40'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="settingsTabIndicator"
                      className="absolute inset-0 rounded-full shadow-sm nav-indicator"
                      style={{ backgroundColor: 'var(--accent)' }}
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {tab.icon}
                    <span>{tab.label}</span>
                  </span>
                </motion.button>
              );
            })}
          </div>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
        {activeTab === 'general' && (
          <>
            <SettingsSection
              icon={<HardDriveDownload className="w-6 h-6" />}
              title="Koru Kurulum Motoru"
              description={`Paket: ${platformInfo.packageId} · Katalog: ${officialSource.value}`}
              actions={
                platformInfo.isDesktop ? (
                  <button
                    type="button"
                    onClick={() => void window.anticStoreDesktop?.openDownloadsFolder()}
                    className="px-4 py-2 rounded-full bg-inner border border-subtle hover:bg-card-hover text-xs font-semibold text-primary flex items-center gap-1.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5 accent-text" />
                    <span>İndirilen Paketleri Aç</span>
                  </button>
                ) : undefined
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: 'interactive' as InstallMode,
                    title: 'Standart Kurulum Sihirbazı',
                    desc: 'Kurulum ve kaldırma işlemlerinde uygulamanın kendi kurulum penceresi açılır.',
                  },
                  {
                    id: 'silent' as InstallMode,
                    title: 'Sessiz Arka Plan Kurulumu (/S)',
                    desc: 'Destekleyen NSIS/MSI paketlerini masaüstü uygulamasında sessiz parametrelerle kurar.',
                  },
                ].map((mode) => {
                  const selected = installMode === mode.id;
                  return (
                    <motion.button
                      key={mode.id}
                      type="button"
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.985 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      onClick={() => setInstallMode(mode.id)}
                      style={selected ? { borderColor: 'var(--accent)' } : undefined}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'accent-subtle shadow-sm'
                          : 'border-subtle bg-inner/60 hover:bg-card-hover'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-xs text-primary">{mode.title}</span>
                        <AnimatePresence>
                          {selected && (
                            <motion.span
                              initial={{ scale: 0.3, opacity: 0, rotate: -30 }}
                              animate={{ scale: 1, opacity: 1, rotate: 0 }}
                              exit={{ scale: 0.3, opacity: 0 }}
                              transition={{ type: 'spring', stiffness: 520, damping: 26 }}
                              className="flex items-center justify-center"
                            >
                              <Check className="w-4 h-4 accent-text" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <p className="text-[11px] text-muted leading-relaxed">{mode.desc}</p>
                    </motion.button>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-inner/60 border border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 accent-text shrink-0" />
                    <span className="text-xs font-bold text-primary">Varsayılan Kurulum Dizini</span>
                  </div>
                  <p
                    title={customInstallDir || 'Sistem Varsayılanı'}
                    className="text-[11px] font-mono text-secondary truncate"
                  >
                    {customInstallDir || 'Sistem Varsayılanı (Uygulama Yükleyicisi)'}
                  </p>
                  <p className="text-[10px] text-muted leading-relaxed">
                    Özel bir klasör seçildiğinde kurulum paketlerine her uygulama için alt klasör yönlendirilir (NSIS: /D=, MSI: INSTALLDIR=).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {platformInfo.isDesktop && (
                    <button
                      type="button"
                      onClick={() => void chooseCustomInstallDir()}
                      className="px-3.5 py-2 rounded-full bg-card border border-subtle hover:bg-card-hover text-xs font-semibold text-primary inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5 accent-text" />
                      <span>Klasör Seç</span>
                    </button>
                  )}
                  {customInstallDir && (
                    <button
                      type="button"
                      onClick={() => void setCustomInstallDir('')}
                      className="px-3.5 py-2 rounded-full bg-card border border-subtle hover:bg-card-hover text-xs font-semibold text-secondary hover:text-primary inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Varsayılana Sıfırla</span>
                    </button>
                  )}
                </div>
              </div>
            </SettingsSection>

            <SettingsSection
              icon={<RefreshCw className="w-6 h-6" />}
              title="Sessiz Arka Plan Güncellemesi"
              description="GitHub Releases üzerinden yeni sürüm yakalandığında paket arka planda indirilir."
              actions={
                <ToggleSwitch
                  checked={backgroundUpdatesEnabled}
                  label="Sessiz arka plan güncellemesi"
                  onChange={() => void setBackgroundUpdatesEnabled(!backgroundUpdatesEnabled)}
                />
              }
            >
              <p className="text-[11px] text-muted leading-relaxed">
                Güncelleme indirildiğinde hiçbir şey otomatik olarak kurulmaz. Kurulu uygulamada yalnızca{' '}
                <span className="font-semibold text-primary">“Yeniden Başlat ve Uygula”</span> düğmesi gösterilir;
                uygulama kapatılır, güncelleme kurulur ve yeniden açılır.
              </p>

              {stagedEntries.length === 0 ? (
                <div className="p-3.5 rounded-2xl bg-inner/60 border border-subtle text-[11px] text-muted">
                  {stagingAppIds.length > 0
                    ? `${stagingAppIds.length} güncelleme arka planda indiriliyor...`
                    : 'Hazırlanmış güncelleme yok. Yeni sürüm bulunduğunda burada listelenir.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {stagedEntries.map((staged) => (
                    <div
                      key={staged.appId}
                      className="p-3.5 rounded-2xl bg-inner/60 border border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-primary block truncate">{staged.name}</span>
                        <span className="text-[11px] font-mono text-muted tabular-nums block">
                          v{staged.version} · {formatBytes(staged.size)}
                          {staged.sha256Verified ? ' · SHA-256 doğrulandı' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void applyStagedUpdate(staged.appId)}
                          className="px-3.5 py-1.5 rounded-full text-[11px] font-bold btn-primary-koza hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Yeniden Başlat ve Uygula</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void discardStagedUpdate(staged.appId)}
                          title="İndirilen güncellemeyi sil"
                          className="p-1.5 rounded-full bg-card border border-subtle hover:bg-card-hover text-secondary hover:text-red-400 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SettingsSection>
          </>
        )}

        {activeTab === 'install' && (
          <SettingsSection
            icon={<HardDrive className="w-6 h-6" />}
            title="İndirme Önbelleği ve Depolama"
            description="İndirilen kurulum dosyalarının disk kullanımını inceleyin ve önbelleği yönetin."
            actions={
              <>
                <button
                  type="button"
                  disabled={isLoadingCache || !platformInfo.isDesktop}
                  onClick={() => void refreshDownloadsCache()}
                  className="px-3.5 py-2 rounded-full bg-inner border border-subtle hover:bg-card-hover text-xs font-semibold text-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCache ? 'animate-spin' : ''}`} />
                  <span>Yenile</span>
                </button>
                <button
                  type="button"
                  disabled={clearingCache || !platformInfo.isDesktop || !downloadsCache || downloadsCache.fileCount === 0}
                  onClick={() => void handleClearCache()}
                  className="px-4 py-2 rounded-full border border-red-500/35 bg-red-500/10 hover:bg-red-500/20 text-xs font-bold text-red-400 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{clearingCache ? 'Temizleniyor...' : 'Önbelleği Temizle'}</span>
                </button>
              </>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-inner/60 border border-subtle">
                <span className="text-[11px] text-muted block">Önbellekteki Dosya</span>
                <span className="text-sm font-bold font-mono tabular-nums text-primary mt-0.5 block">
                  {platformInfo.isDesktop ? `${downloadsCache?.fileCount ?? 0} dosya` : 'Masaüstü modunda'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-inner/60 border border-subtle">
                <span className="text-[11px] text-muted block">Toplam Disk Kullanımı</span>
                <span className="text-sm font-bold font-mono tabular-nums text-primary mt-0.5 block">
                  {platformInfo.isDesktop ? formatBytes(downloadsCache?.totalBytes ?? 0) : '—'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-inner/60 border border-subtle min-w-0">
                <span className="text-[11px] text-muted block">İndirme Klasörü</span>
                <span
                  title={downloadsCache?.downloadsDir || platformInfo.downloadsDir || ''}
                  className="text-[11px] font-mono text-secondary mt-1 block truncate"
                >
                  {downloadsCache?.downloadsDir || platformInfo.downloadsDir || 'Tarayıcı İndirmeleri'}
                </span>
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-inner/60 border border-subtle cursor-pointer">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 accent-text shrink-0" />
                  <span className="text-xs font-semibold text-primary">Her İndirmede Sor</span>
                </div>
                <span className="text-[11px] text-muted block leading-relaxed">
                  Yeni uygulama indirirken kurulum paketinin nereye kaydedileceğini seçmenizi ister. Güncellemeler ve otomatik güncellemeler bundan etkilenmez; özel klasöre indirilen dosyalar otomatik silinmez.
                </span>
              </div>
              <ToggleSwitch
                checked={askDownloadDirOnInstall}
                label="Her indirmede nereye indirileceğini sor"
                onChange={() => void setAskDownloadDirOnInstall(!askDownloadDirOnInstall)}
              />
            </label>

            <AnimatePresence>
              {cacheNotice && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{cacheNotice}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="p-4 rounded-2xl bg-inner/60 border border-subtle space-y-3">
              <div className="flex items-start gap-2.5">
                <Gauge className="w-4 h-4 accent-text shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-primary block">İndirme Hız Limiti</span>
                  <span className="text-[11px] text-muted block leading-relaxed">
                    Diğer ağ trafiğinizi etkilememek için Koru indirmelerine anlık bant genişliği sınırı koyabilirsiniz.
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: 'Sınırsız', bps: 0 },
                  { label: '2 MB/sn', bps: 2 * 1024 * 1024 },
                  { label: '5 MB/sn', bps: 5 * 1024 * 1024 },
                  { label: '10 MB/sn', bps: 10 * 1024 * 1024 },
                  { label: '25 MB/sn', bps: 25 * 1024 * 1024 },
                ].map((preset) => {
                  const selected = downloadSpeedLimitBps === preset.bps;
                  return (
                    <motion.button
                      key={preset.bps}
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ type: 'spring', stiffness: 480, damping: 30 }}
                      onClick={() => void setDownloadSpeedLimit(preset.bps)}
                      style={selected ? { borderColor: 'var(--accent)' } : undefined}
                      className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                        selected
                          ? 'accent-subtle accent-text font-bold shadow-sm'
                          : 'border-subtle bg-card hover:bg-card-hover text-secondary hover:text-primary'
                      }`}
                    >
                      {preset.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-inner/60 border border-subtle cursor-pointer">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-primary block">
                  Kurulum Sonrası Yükleyiciyi Otomatik Sil
                </span>
                <span className="text-[11px] text-muted block leading-relaxed">
                  Başarılı kurulum veya güncellemeden sonra indirilen setup dosyasını otomatik kaldırarak disk alanı tasarrufu sağlar.
                </span>
              </div>
              <ToggleSwitch
                checked={autoCleanInstallers}
                label="Kurulum sonrası yükleyiciyi otomatik sil"
                onChange={() => void setAutoCleanInstallers(!autoCleanInstallers)}
              />
            </label>
          </SettingsSection>
        )}

        {activeTab === 'notifications' && (
          <SettingsSection
            icon={<ShieldCheck className="w-6 h-6" />}
            title="Bildirim İzinleri"
            description="Sistem bildirim durumunu ve uygulama içi uyarıları yönetin."
            actions={
              <button
                type="button"
                onClick={() => void sendTestNotification()}
                className="px-4 py-2 rounded-full bg-inner border border-subtle hover:bg-card-hover hover:border-hover text-xs font-semibold text-primary inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                title="Geçici bildirim testi"
              >
                <FlaskConical className="w-3.5 h-3.5 accent-text" />
                <span>Test Bildirimi Gönder</span>
              </button>
            }
          >
            <div className="p-4 rounded-2xl bg-inner/60 border border-subtle space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <BellRing className="w-4 h-4 accent-text shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-primary">Sistem Durumu</h3>
                    <p className="text-[11px] text-muted mt-0.5">
                      Bildirim izni:{' '}
                      <span
                        className={`font-semibold ${
                          notificationPermission === 'granted'
                            ? 'text-emerald-400'
                            : notificationPermission === 'denied'
                            ? 'text-red-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {permissionLabel}
                      </span>
                    </p>
                  </div>
                </div>

                {notificationPermission === 'default' && (
                  <button
                    type="button"
                    onClick={() => void requestNotificationPermission()}
                    className="px-3 py-1.5 rounded-full text-[11px] font-bold btn-primary-koza hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    İzin İste
                  </button>
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-subtle">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-primary block">
                      Masaüstü Sistem Bildirimleri
                    </span>
                    <span className="text-[11px] text-muted block">
                      Yeni sürüm ve kurulum tamamlandığında işletim sistemi bildirimi göster.
                    </span>
                  </div>
                  <ToggleSwitch
                    checked={desktopNotificationsEnabled}
                    label="Masaüstü sistem bildirimleri"
                    onChange={() => {
                      if (!desktopNotificationsEnabled && notificationPermission === 'default') {
                        void requestNotificationPermission();
                      } else {
                        setDesktopNotificationsEnabled(!desktopNotificationsEnabled);
                      }
                    }}
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer pt-2 border-t border-subtle/60">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-primary block">
                      Uygulama İçi Toast Uyarıları
                    </span>
                    <span className="text-[11px] text-muted block">
                      Ekranın sol alt köşesinde anlık bildirim kartları göster.
                    </span>
                  </div>
                  <ToggleSwitch
                    checked={inAppNotificationsEnabled}
                    label="Uygulama içi toast uyarıları"
                    onChange={() => setInAppNotificationsEnabled(!inAppNotificationsEnabled)}
                  />
                </label>
              </div>
            </div>
          </SettingsSection>
        )}

        {activeTab === 'system' && (
          <>
            <SettingsSection
              icon={<Power className="w-6 h-6" />}
              title="Otomatik Başlatma"
              description="Koru bilgisayarınız açıldığında otomatik olarak başlayabilir."
              actions={
                <ToggleSwitch
                  checked={autostartEnabled}
                  label="Sistem açılışında otomatik başlat"
                  disabled={autostartUpdating}
                  onChange={() => void toggleAutostart(!autostartEnabled)}
                />
              }
            >
              <p className="text-[11px] text-secondary leading-relaxed">
                Etkinleştirildiğinde Koru bilgisayarınız açıldığında otomatik olarak başlar ve takip ettiğiniz uygulamalar için güncellemeleri kontrol eder.
              </p>

              <label className="flex items-center justify-between gap-3 cursor-pointer pt-3 border-t border-subtle/60">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-primary block">
                    Sistem Tepsisinde Başlat
                  </span>
                  <span className="text-[11px] text-muted block leading-relaxed">
                    Otomatik başlangıçta pencere doğrudan açılmaz; arka planda sistem tepsisinde başlatılır.
                  </span>
                </div>
                <ToggleSwitch
                  checked={autostartInTray}
                  label="Otomatik başlangıçta sistem tepsisinde başlat"
                  onChange={() => void setAutostartInTray(!autostartInTray)}
                />
              </label>

              <div className="pt-3 border-t border-subtle/60 flex items-center gap-2 text-[11px] text-muted">
                <Bell className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {platformInfo.isDesktop
                    ? autostartSupported
                      ? 'İşletim sistemi oturum açma kaydı ile doğrudan senkronize edilir.'
                      : 'Bu masaüstü platformunda sistem başlangıç kaydı desteklenmiyor.'
                    : 'Web önizleme modunda tercihiniz kaydedilir; masaüstü uygulamasında sistem açılışına uygulanır.'}
                </span>
              </div>
            </SettingsSection>

            <SettingsSection
              icon={<PanelBottom className="w-6 h-6" />}
              title="Sistem Tepsisi ve Kapatma"
              description="Pencere kapatma davranışı ve tepsi simgesi görünürlüğü."
              actions={
                <ToggleSwitch
                  checked={showTrayIcon}
                  label="Sistem tepsisini göster"
                  onChange={() => void setShowTrayIcon(!showTrayIcon)}
                />
              }
            >
              <p className="text-[11px] text-muted leading-relaxed">
                Koru simgesini görev çubuğunun bildirim alanında gösterir; arka planda güncelleme denetimi ve bildirim gönderimini sürdürmenizi sağlar.
              </p>

              <div className="pt-3 border-t border-subtle space-y-2.5">
                <div>
                  <h4 className="text-xs font-bold text-primary">Uygulamayı Kapatırken</h4>
                  <p className="text-[11px] text-muted mt-0.5">
                    Pencere kapatma butonuna basıldığında Koru&apos;nun nasıl davranacağını seçin.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'tray' as DesktopWindowCloseBehavior,
                      title: 'Sistem tepsisinde çalışmaya devam et',
                      desc: 'Pencere gizlenir, Koru arka planda güncellemeleri denetleyip bildirim göndermeyi sürdürür.',
                      icon: <Minimize2 className="w-3.5 h-3.5 accent-text shrink-0" />,
                    },
                    {
                      id: 'exit' as DesktopWindowCloseBehavior,
                      title: 'Uygulamadan çık',
                      desc: 'Kapat butonuna basıldığında arka plan süreci dahil Koru tamamen kapatılır.',
                      icon: <LogOut className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
                    },
                  ].map((option) => {
                    const selected = closeBehavior === option.id;
                    return (
                      <motion.button
                        key={option.id}
                        type="button"
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.985 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        onClick={() => void setCloseBehavior(option.id)}
                        style={selected ? { borderColor: 'var(--accent)' } : undefined}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'accent-subtle shadow-sm'
                            : 'border-subtle bg-card/60 hover:bg-card-hover'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-xs text-primary flex items-center gap-1.5">
                            {option.icon}
                            <span>{option.title}</span>
                          </span>
                          <AnimatePresence>
                            {selected && (
                              <motion.span
                                initial={{ scale: 0.3, opacity: 0, rotate: -30 }}
                                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                                exit={{ scale: 0.3, opacity: 0 }}
                                transition={{ type: 'spring', stiffness: 520, damping: 26 }}
                                className="flex items-center justify-center"
                              >
                                <Check className="w-4 h-4 accent-text shrink-0" />
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </div>
                        <p className="text-[11px] text-muted leading-relaxed">{option.desc}</p>
                      </motion.button>
                    );
                  })}
                </div>

                {closeBehavior === 'tray' && !showTrayIcon && (
                  <p className="text-[11px] text-muted leading-relaxed">
                    Tepsi simgesi normalde gizli olsa da pencereyi arka plana küçülttüğünüzde erişebilmeniz için sistem tepsisi simgesi otomatik olarak görünür.
                  </p>
                )}
              </div>
            </SettingsSection>
          </>
        )}

        {activeTab === 'appearance' && (
          <>
            <SettingsSection
              icon={<Layers className="w-6 h-6" />}
              title="Tasarım Dili"
              description="Gama mimarisi veya Windows tasarım standartlarına göre pencere ve ada düzenini özelleştirin."
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'gama',
                    name: 'Gama (Varsayılan)',
                    desc: 'Antic Valley Gama UI: Yüzen 3 kapsül ada, ultra yumuşak köşeler ve akıcı mimari.',
                    icon: <Layers className="w-4 h-4 accent-text" />,
                  },
                  {
                    id: 'win11',
                    name: 'Windows 11',
                    desc: 'Windows 11 tarzı yumuşatılmış köşeler ve yüzen ada tasarımı.',
                    icon: <AppWindow className="w-4 h-4 text-sky-400" />,
                  },
                  {
                    id: 'win10',
                    name: 'Windows 10',
                    desc: 'Yuvarlatılmış köşeler ve yüzen ada anlayışı yok (Keskin & kenetli yapı).',
                    icon: <Square className="w-4 h-4 text-zinc-400" />,
                  },
                ].map((item) => {
                  const isSelected = activeUIStyle === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.985 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      onClick={() => setUIStyle(item.id as UIStyle)}
                      style={isSelected ? { borderColor: 'var(--accent)' } : undefined}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'accent-subtle shadow-sm'
                          : 'border-subtle bg-inner/60 hover:bg-card-hover'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-xs text-primary flex items-center gap-1.5">
                          {item.icon} {item.name}
                        </span>
                        <AnimatePresence>
                          {isSelected && (
                            <motion.span
                              initial={{ scale: 0.3, opacity: 0, rotate: -30 }}
                              animate={{ scale: 1, opacity: 1, rotate: 0 }}
                              exit={{ scale: 0.3, opacity: 0 }}
                              transition={{ type: 'spring', stiffness: 520, damping: 26 }}
                              className="flex items-center justify-center"
                            >
                              <Check className="w-3.5 h-3.5 accent-text" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <p className="text-[11px] text-muted leading-relaxed">{item.desc}</p>
                    </motion.button>
                  );
                })}
              </div>
            </SettingsSection>

            <SettingsSection
              icon={<Image className="w-6 h-6" />}
              title="Mağaza Animasyonlu Arka Planı"
              description="Mağazanın üst banner'ında hareketli GIF veya WebP görseli kullanın."
            >
              <div className="space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-secondary">Görsel URL'si</span>
                  <input
                    type="url"
                    value={bannerUrlDraft}
                    onChange={(event) => {
                      setBannerUrlDraft(event.target.value);
                      setBannerUrlError(null);
                    }}
                    placeholder="https://ornek.com/animasyon.gif"
                    className="w-full rounded-xl border border-input bg-inner px-3 py-2.5 text-sm text-primary placeholder:text-muted"
                  />
                </label>
                <p className="text-[11px] text-muted">
                  Boş bırakıp kaydederseniz animasyon kapanır. Bağlantı doğrudan bir görsel dosyasına işaret etmelidir.
                </p>
                {bannerUrlError && (
                  <p role="alert" className="text-xs text-red-400">{bannerUrlError}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => saveBannerUrl(bannerUrlDraft)}
                    className="rounded-full btn-primary-koza px-4 py-2 text-xs font-bold hover:opacity-90 cursor-pointer"
                  >
                    Kaydet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBannerUrlDraft(DEFAULT_STORE_BANNER_URL);
                      saveBannerUrl(DEFAULT_STORE_BANNER_URL);
                    }}
                    className="rounded-full border border-subtle bg-inner px-4 py-2 text-xs font-bold text-secondary hover:bg-card-hover cursor-pointer"
                  >
                    Varsayılana dön
                  </button>
                </div>
              </div>
            </SettingsSection>

            <SettingsSection
              icon={<Moon className="w-6 h-6" />}
              title="Renk Teması"
              description="Sistem, Amoled, Koyu veya Açık renk düzenleri arasında geçiş yapın."
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    id: 'system',
                    name: 'Sistem Teması',
                    desc: `İşletim sistemi (${resolvedTheme === 'light' ? 'Açık' : 'Koyu'})`,
                    icon: <Monitor className="w-4 h-4 accent-text" />,
                  },
                  {
                    id: 'amoled',
                    name: 'Amoled (Saf Siyah)',
                    desc: '#000000 Saf siyah arka plan',
                    icon: <Sparkles className="w-4 h-4 accent-text" />,
                  },
                  {
                    id: 'dark',
                    name: 'Koyu Tema (Dark)',
                    desc: '#0c0c0e Koyu füme tonlar',
                    icon: <Moon className="w-4 h-4 text-blue-400" />,
                  },
                  {
                    id: 'light',
                    name: 'Açık Tema (Light)',
                    desc: '#f4f4f5 Ferah ve aydınlık',
                    icon: <Sun className="w-4 h-4 text-amber-500" />,
                  },
                ].map((item) => {
                  const isSelected = activeTheme === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.985 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      onClick={() => setTheme(item.id as ThemeMode)}
                      style={isSelected ? { borderColor: 'var(--accent)' } : undefined}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'accent-subtle shadow-sm'
                          : 'border-subtle bg-inner/60 hover:bg-card-hover'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-xs text-primary flex items-center gap-1.5">
                          {item.icon} {item.name}
                        </span>
                        <AnimatePresence>
                          {isSelected && (
                            <motion.span
                              initial={{ scale: 0.3, opacity: 0, rotate: -30 }}
                              animate={{ scale: 1, opacity: 1, rotate: 0 }}
                              exit={{ scale: 0.3, opacity: 0 }}
                              transition={{ type: 'spring', stiffness: 520, damping: 26 }}
                              className="flex items-center justify-center"
                            >
                              <Check className="w-3.5 h-3.5 accent-text" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <p className="text-[11px] text-muted">{item.desc}</p>
                    </motion.button>
                  );
                })}
              </div>
            </SettingsSection>

            <SettingsSection
              icon={<Sparkles className="w-6 h-6" />}
              title="Aksan Rengi"
              description="Uygulamanın buton, vurgu ve simgelerinde kullanılacak aksan rengini belirleyin."
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
                {(
                  Object.entries(ACCENT_PALETTES) as [
                    AccentColor,
                    (typeof ACCENT_PALETTES)[AccentColor]
                  ][]
                ).map(([key, pal]) => {
                  const isSelected = activeAccent === key;
                  return (
                    <motion.button
                      key={key}
                      type="button"
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                      onClick={() => setAccent(key)}
                      style={isSelected ? { borderColor: 'var(--accent)' } : undefined}
                      className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                        isSelected ? 'bg-inner/80 shadow-sm' : 'border-subtle bg-inner/40 hover:bg-card-hover'
                      }`}
                    >
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white font-bold text-xs"
                        style={{ backgroundColor: pal.accent }}
                      >
                        <AnimatePresence>
                          {isSelected && (
                            <motion.span
                              initial={{ scale: 0.2, opacity: 0, rotate: -40 }}
                              animate={{ scale: 1, opacity: 1, rotate: 0 }}
                              exit={{ scale: 0.2, opacity: 0 }}
                              transition={{ type: 'spring', stiffness: 540, damping: 24 }}
                              className="flex items-center justify-center"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <div className="overflow-hidden">
                        <span className="text-xs font-bold text-primary block truncate">{pal.name}</span>
                        <span className="text-[10px] text-muted font-mono block">{pal.accent}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </SettingsSection>
          </>
        )}

        {activeTab === 'advanced' && (
          <>
            {githubTokenStatusLoaded && githubTokenConfigured && <GitHubTokenCard />}

            <SettingsSection
              icon={<Download className="w-6 h-6" />}
              title="Kurulum Profili Yedekleme"
              description="Kurulu uygulama listesini, sürüm kanallarını ve tercihleri .koruprofile.json olarak aktarın."
              actions={
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,.koruprofile.json"
                    onChange={(e) => void handleImportProfileFile(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={handleExportProfile}
                    className="px-4 py-2 rounded-full btn-primary-koza hover:opacity-90 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Profili Dışa Aktar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-full bg-inner border border-subtle hover:bg-card-hover text-xs font-semibold text-primary inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 accent-text" />
                    <span>Profili İçe Aktar</span>
                  </button>
                </>
              }
            >
              <AnimatePresence>
                {profileError && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{profileError}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {profileNotice && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{profileNotice}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {importedProfile ? (
                <div className="p-4 rounded-2xl bg-inner/70 border border-subtle space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <h3 className="text-xs font-bold text-primary">
                        İçe Aktarılan Profil ({formatTurkishDate(importedProfile.manifest.exportedAt)})
                      </h3>
                      <p className="text-[11px] text-muted font-mono tabular-nums">
                        Kayıtlı: {importedProfile.manifest.installedApps.length} uygulama ·{' '}
                        Takip: {importedProfile.manifest.followedAppIds.length} ·{' '}
                        Oto-Güncelleme: {importedProfile.manifest.autoUpdateAppIds.length}
                      </p>
                    </div>

                    {importedProfile.missingApps.length > 0 && (
                      <button
                        type="button"
                        disabled={restoringProfile}
                        onClick={() => void handleRestoreMissingApps()}
                        className="px-4 py-2 rounded-full btn-primary-koza hover:opacity-90 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        <HardDriveDownload className="w-3.5 h-3.5" />
                        <span>Eksik Uygulamaları Kur ({importedProfile.missingApps.length})</span>
                      </button>
                    )}
                  </div>

                  {importedProfile.missingApps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {importedProfile.missingApps.map((missing) => (
                        <span
                          key={missing.id}
                          className="px-2.5 py-1 rounded-full bg-card border border-subtle text-[11px] font-medium text-secondary"
                        >
                          {missing.name}{' '}
                          <span className="font-mono text-muted">v{missing.latestVersion}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-muted leading-relaxed">
                  Henüz bir profil içe aktarılmadı. Dışa aktardığınız dosyayı seçerek kurulu uygulama listesini
                  ve tercihlerinizi başka bir bilgisayara taşıyabilirsiniz.
                </p>
              )}
            </SettingsSection>
          </>
        )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="w-full flex justify-center">
        <Footer />
      </div>
    </div>
  );
}
