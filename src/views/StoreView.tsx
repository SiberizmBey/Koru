import { useEffect, useMemo, useState } from 'react';
import {
  Grid,
  List,
  Download,
  RefreshCw,
  ChevronRight,
  Store,
  CheckCircle2,
  X,
  Ban,
  Bell,
  BellRing,
  Briefcase,
  FolderKanban,
  Code2,
  Gamepad2,
  Clock,
  Headphones,
  Pause,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { CatalogAppRow } from '../components/CatalogAppRow';
import { UpcomingAppCard } from '../components/UpcomingAppCard';
import { AppIcon } from '../components/AppIcon';
import { GitHubTokenCard } from '../components/GitHubTokenCard';
import {
  checkInstalledMirrorStatus,
  formatBytes,
  formatDownloadCount,
  formatTurkishDate,
  getReleaseChannelLabel,
  isUpdateAvailable,
  pickPreferredAsset,
} from '../utils/semver';
import { evaluateCompatibility } from '../utils/compatibility';
import type { CatalogDefinition, StoreApp } from '../types';

interface StoreViewProps {
  onSelectApp: (app: StoreApp) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

type StatusFilter = 'all' | 'installed' | 'updates' | 'upcoming';

function getCatalogIcon(catalogId: string, label: string, sizeClass = 'w-4 h-4') {
  const key = `${catalogId} ${label}`.toLowerCase();
  if (/(magaza|mağaza|store|market)/.test(key)) {
    return <Store className={sizeClass} />;
  }
  if (/(ses|sound|audio|music|medya)/.test(key)) {
    return <Headphones className={sizeClass} />;
  }
  if (/(job|iş|erp|crm|kurumsal|enterprise|ofis)/.test(key)) {
    return <Briefcase className={sizeClass} />;
  }
  if (/(dev|code|geliştirici|sdk|cli|api)/.test(key)) {
    return <Code2 className={sizeClass} />;
  }
  if (/(game|oyun|arcade)/.test(key)) {
    return <Gamepad2 className={sizeClass} />;
  }
  return <FolderKanban className={sizeClass} />;
}

export function StoreView({ onSelectApp, searchQuery, onSearchChange }: StoreViewProps) {
  const {
    apps,
    catalogs,
    installedMap,
    tasks,
    isSyncing,
    syncError,
    platformInfo,
    githubTokenConfigured,
    githubTokenStatusLoaded,
    getAppChannel,
    getChannelLatestRelease,
    syncCatalog,
    installApp,
    updateApp,
    launchApp,
    pauseTask,
    resumeTask,
    cancelTask,
    isFollowingApp,
    toggleFollowApp,
    installCatalog,
    stagedUpdates,
    applyStagedUpdate,
  } = useStore();
  const { storeBannerUrl } = useTheme();
  const [bannerBackgroundFailed, setBannerBackgroundFailed] = useState(false);

  useEffect(() => {
    setBannerBackgroundFailed(false);
  }, [storeBannerUrl]);

  const [batchNotice, setBatchNotice] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const showStoreBanner =
    !searchQuery.trim() &&
    statusFilter === 'all' &&
    Boolean(storeBannerUrl) &&
    !bannerBackgroundFailed;

  const hasGitHubRateLimitError = apps.some((app) =>
    /403|rate.?limit/i.test(app.syncError || '')
  ) || /403|rate.?limit/i.test(syncError || '');
  const hasGitHubRepoError = apps.some((app) => /404|not found/i.test(app.syncError || ''));

  const installedCount = useMemo(
    () => apps.filter((a) => Boolean(installedMap[a.id])).length,
    [apps, installedMap]
  );

  const updatableCount = useMemo(
    () =>
      apps.filter((a) => {
        const inst = installedMap[a.id];
        const targetVer = getChannelLatestRelease(a)?.version || a.latestVersion;
        return Boolean(inst && isUpdateAvailable(inst.version, targetVer));
      }).length,
    [apps, installedMap, getChannelLatestRelease]
  );

  const upcomingAppsCount = useMemo(
    () => apps.filter((a) => a.downloadable === false || a.comingSoon).length,
    [apps]
  );

  const filteredApps = useMemo(() => {
    return apps.filter((app) => {
      const installed = installedMap[app.id];
      const targetVer = getChannelLatestRelease(app)?.version || app.latestVersion;
      const hasUpdate = Boolean(installed && isUpdateAvailable(installed.version, targetVer));
      const isComingSoon = app.downloadable === false || Boolean(app.comingSoon);

      if (statusFilter === 'installed' && !installed) return false;
      if (statusFilter === 'updates' && !hasUpdate) return false;
      if (statusFilter === 'upcoming' && !isComingSoon) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          app.name.toLowerCase().includes(q) ||
          app.id.toLowerCase().includes(q) ||
          app.developer.toLowerCase().includes(q) ||
          app.summary.toLowerCase().includes(q) ||
          app.category.toLowerCase().includes(q) ||
          app.catalogLabel.toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [apps, installedMap, statusFilter, searchQuery, getChannelLatestRelease]);

  const groupedSections = useMemo(() => {
    const orderMap = new Map<string, CatalogDefinition>();
    for (const def of catalogs) {
      orderMap.set(def.id, def);
    }

    const buckets = new Map<string, { catalog: CatalogDefinition; apps: StoreApp[] }>();
    for (const app of filteredApps) {
      const existing = buckets.get(app.catalogId);
      if (existing) {
        existing.apps.push(app);
      } else {
        const def = orderMap.get(app.catalogId) || {
          id: app.catalogId,
          label: app.catalogLabel,
        };
        buckets.set(app.catalogId, {
          catalog: def,
          apps: [app],
        });
      }
    }

    return Array.from(buckets.values()).sort(
      (a, b) =>
        (a.catalog.order ?? 99) - (b.catalog.order ?? 99) ||
        a.catalog.label.localeCompare(b.catalog.label, 'tr')
    );
  }, [filteredApps, catalogs]);

  const handleInstallCatalog = async (catalogId: string, label: string) => {
    const queued = await installCatalog(catalogId);
    setBatchNotice(
      queued > 0
        ? `${label}: ${queued} uygulama indirme kuyruğuna eklendi. Kurulumlar sırayla tamamlanacak.`
        : `${label}: kurulacak yeni uygulama bulunamadı.`
    );
  };
  return (
    <div className="space-y-6">
      {showStoreBanner && (
        <section className="store-hero" aria-label="Koru uygulama mağazası">
          <img
            src={storeBannerUrl}
            alt=""
            onError={() => setBannerBackgroundFailed(true)}
            className="store-hero__image"
          />
          <div className="store-hero__scrim" aria-hidden="true" />
          <span className="store-hero__wordmark" aria-hidden="true">
            KORU
          </span>
          <div className="store-hero__eyebrow">
            <span className="store-hero__eyebrow-dot" />
            UYGULAMA MAĞAZASI
          </div>
          <div className="store-hero__identity">
            <div className="store-hero__logo">
              <img
                src={`${import.meta.env.BASE_URL}assets/img/icon.png`}
                alt=""
                className="h-10 w-10 object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="store-hero__title">Koru</h1>
              <p className="store-hero__description">
                Uygulamalarını keşfet, kur ve güncel tut.
              </p>
            </div>
          </div>
          <div className="store-hero__stats" aria-label="Mağaza istatistikleri">
            <div>
              <strong>{apps.length}</strong>
              <span>uygulama</span>
            </div>
            <span className="store-hero__stats-divider" />
            <div>
              <strong>{installedCount}</strong>
              <span>yüklü</span>
            </div>
          </div>
        </section>
      )}

      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {!showStoreBanner && (
          <div className="flex items-start gap-3">
            <div className="rounded-2xl border accent-border accent-subtle p-2.5 accent-text">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-primary">Uygulama Mağazası</h1>
              <p className="mt-1 text-xs text-muted">
                Hesap girişi gerektirmeden uygulamaları keşfedin, kurun, güncelleyin veya kaldırın.
              </p>
            </div>
          </div>
        )}

        {apps.length > 0 && (
          <div
            role="tablist"
            aria-label="Uygulama Durum Filtresi"
            className="koza-nav-capsule flex items-center gap-1 p-1.5 rounded-full bg-island border border-subtle shadow-sm overflow-x-auto no-scrollbar max-w-full"
          >
            {(
              [
                { id: 'all' as StatusFilter, label: 'Tümü', count: apps.length },
                { id: 'installed' as StatusFilter, label: 'Kurulu', count: installedCount },
                {
                  id: 'updates' as StatusFilter,
                  label: 'Güncellemeler',
                  count: updatableCount,
                  highlight: updatableCount > 0,
                },
                ...(upcomingAppsCount > 0
                  ? [
                      {
                        id: 'upcoming' as StatusFilter,
                        label: 'Yakında',
                        count: upcomingAppsCount,
                      },
                    ]
                  : []),
              ] satisfies Array<{
                id: StatusFilter;
                label: string;
                count: number;
                highlight?: boolean;
              }>
            ).map((filterItem) => {
              const isActive = statusFilter === filterItem.id;
              return (
                <button
                  key={filterItem.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setStatusFilter(filterItem.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-colors duration-200 select-none whitespace-nowrap shrink-0 cursor-pointer outline-none ${
                    isActive
                      ? 'text-white font-bold'
                      : 'text-secondary hover:text-primary hover:bg-card-hover/40'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="storeStatusFilterIndicator"
                      className="absolute inset-0 rounded-full shadow-sm nav-indicator"
                      style={{ backgroundColor: 'var(--accent)' }}
                      transition={{
                        type: 'spring',
                        stiffness: 450,
                        damping: 32,
                      }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <span>{filterItem.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border tabular-nums transition-colors ${
                        isActive
                          ? 'bg-black/20 text-white border-white/20'
                          : filterItem.highlight
                          ? 'accent-subtle accent-text accent-border'
                          : 'bg-card text-secondary border-subtle'
                      }`}
                    >
                      {filterItem.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {githubTokenStatusLoaded && !githubTokenConfigured && (
        <GitHubTokenCard
          hasRateLimitError={hasGitHubRateLimitError}
          hasRepoError={hasGitHubRepoError}
        />
      )}
      {githubTokenStatusLoaded &&
        githubTokenConfigured &&
        (hasGitHubRateLimitError || hasGitHubRepoError) && (
          <section
            role="alert"
            className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3"
          >
            <p className="text-xs text-secondary">
              {hasGitHubRateLimitError
                ? 'GitHub sürüm bilgileri alınamadı. Ayarlar’dan anahtar erişimini kontrol edin.'
                : 'Bir GitHub deposuna erişilemiyor. Detay ekranında hatanın hangi depo için olduğunu görebilirsiniz.'}
            </p>
            <button
              type="button"
              onClick={() => void syncCatalog()}
              className="shrink-0 text-xs font-semibold accent-text hover:underline cursor-pointer"
            >
              Yeniden Dene
            </button>
          </section>
        )}

      {batchNotice && (
        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between gap-3">
          <span>{batchNotice}</span>
          <button
            type="button"
            onClick={() => setBatchNotice(null)}
            className="shrink-0 font-semibold hover:underline cursor-pointer"
          >
            Kapat
          </button>
        </div>
      )}

      {/* Görünüm Modu */}
      <div className="flex items-center justify-end gap-2">
        <div className="flex items-center p-1 rounded-full bg-input border border-subtle">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'accent-subtle accent-text' : 'text-muted hover:text-primary'
              }`}
              title="Kart Görünümü"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                viewMode === 'table' ? 'accent-subtle accent-text' : 'text-muted hover:text-primary'
              }`}
              title="Liste Görünümü"
            >
              <List className="w-3.5 h-3.5" />
            </button>
        </div>
      </div>

      {/* Content Area */}
      {isSyncing && apps.length === 0 ? (
        <div className="py-20 text-center text-xs text-muted flex flex-col items-center justify-center gap-2">
          <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <span>Katalog senkronize ediliyor...</span>
        </div>
      ) : syncError && apps.length === 0 ? (
        <div className="p-8 rounded-3xl bg-card border border-subtle text-center max-w-xl mx-auto my-6 space-y-4">
          <p className="text-xs text-red-400">{syncError}</p>
          <button
            type="button"
            onClick={() => void syncCatalog()}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold btn-primary-koza cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Yeniden Dene</span>
          </button>
        </div>
      ) : apps.length === 0 ? (
        <div className="p-8 sm:p-12 rounded-3xl bg-card border border-subtle text-center max-w-xl mx-auto my-6 space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-card border border-subtle accent-text flex items-center justify-center mx-auto">
            <Store className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-primary mb-2">Katalogda Henüz Uygulama Yok</h3>
            <p className="text-xs text-muted leading-relaxed max-w-md mx-auto">
              Resmi katalog güncellendiğinde yayınlanan uygulamalar burada otomatik olarak listelenecektir.
            </p>
          </div>
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="py-16 text-center text-xs text-muted space-y-2">
          <p>Arama veya filtre kriterlerine uygun uygulama bulunamadı.</p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setStatusFilter('all');
            }}
            className="accent-text font-semibold hover:underline cursor-pointer"
          >
            Filtreleri Temizle
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedSections.map((section) => {
            const showSectionHeader = catalogs.length > 1;
            const readyApps =
              statusFilter === 'upcoming'
                ? []
                : section.apps.filter((a) => a.downloadable !== false && !a.comingSoon);
            const upcomingApps = section.apps.filter(
              (a) => a.downloadable === false || Boolean(a.comingSoon)
            );
            const orderedTableApps = [...readyApps, ...upcomingApps];

            const installableCount = readyApps.filter((app) => !installedMap[app.id]).length;
            const sectionHeaderLeft = showSectionHeader ? (
              <div className="flex flex-wrap items-center justify-between gap-3 w-full min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl accent-subtle border accent-border accent-text flex items-center justify-center shrink-0">
                    {getCatalogIcon(section.catalog.id, section.catalog.label, 'w-4 h-4')}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-primary truncate">
                        {section.catalog.label}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-card border border-subtle text-muted tabular-nums">
                        {section.apps.length} uygulama
                      </span>
                    </div>
                    {section.catalog.description && (
                      <p className="text-[11px] text-muted truncate">
                        {section.catalog.description}
                      </p>
                    )}
                  </div>
                </div>

                {platformInfo.isDesktop && installableCount > 0 && statusFilter !== 'upcoming' && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleInstallCatalog(section.catalog.id, section.catalog.label)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-inner border border-subtle hover:bg-card-hover text-[11px] font-bold text-primary cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 accent-text" />
                    <span>Kategoriyi Kur ({installableCount})</span>
                  </button>
                )}
              </div>
            ) : null;

            const shouldAttachHeaderToReadyRow =
              viewMode === 'grid' && readyApps.length > 0 && showSectionHeader;

            return (
              <section key={section.catalog.id} className="space-y-4">
                {showSectionHeader && !shouldAttachHeaderToReadyRow && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-subtle">
                    {sectionHeaderLeft}
                  </div>
                )}

                {viewMode === 'grid' ? (
                  <div className="space-y-5">
                    {readyApps.length > 0 && (
                      <CatalogAppRow
                        apps={readyApps}
                        onSelectApp={onSelectApp}
                        headerLeft={shouldAttachHeaderToReadyRow ? sectionHeaderLeft : undefined}
                        headerClassName={
                          shouldAttachHeaderToReadyRow ? 'pb-2 border-b border-subtle' : ''
                        }
                      />
                    )}

                    {upcomingApps.length > 0 && (
                      <div className="space-y-3">
                        {statusFilter !== 'upcoming' && (
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-subtle">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-xl accent-subtle border accent-border accent-text flex items-center justify-center shrink-0">
                                <Clock className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <h3 className="text-sm font-bold text-primary truncate">
                                    Yakında Yayınlanacaklar
                                  </h3>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-card border border-subtle text-muted tabular-nums">
                                    {upcomingApps.length} uygulama
                                  </span>
                                </div>
                                <p className="text-[11px] text-muted truncate">
                                  Henüz indirmeye açılmadı · bildirim açarak takibe alabilirsiniz
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                          {upcomingApps.map((app) => (
                            <UpcomingAppCard key={app.id} app={app} onSelect={onSelectApp} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-3xl bg-card border border-subtle overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-subtle bg-inner/60 text-muted font-semibold">
                            <th className="py-3 px-4">Uygulama</th>
                            <th className="py-3 px-4">Paket Kimliği</th>
                            <th className="py-3 px-4">Sürüm</th>
                            <th className="py-3 px-4">Boyut</th>
                            <th className="py-3 px-4 text-right">İşlem</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-subtle">
                          {orderedTableApps.map((app) => {
                            const installed = installedMap[app.id];
                            const task = tasks[app.id];
                            const isDownloadable = app.downloadable !== false;
                            const isComingSoon = !isDownloadable || Boolean(app.comingSoon);
                            const following = isFollowingApp(app.id);
                            const channel = getAppChannel(app.id);
                            const effectiveRelease = getChannelLatestRelease(app) || app.latestRelease;
                            const effectiveVersion = effectiveRelease?.version || app.latestVersion;
                            const compatibility = evaluateCompatibility(app, platformInfo, effectiveRelease);
                            const hasUpdate = Boolean(
                              installed && isUpdateAvailable(installed.version, effectiveVersion)
                            );
                            const mirrorStatus = checkInstalledMirrorStatus(
                              installed?.version,
                              app.latestVersion,
                              app.releases,
                              app.syncError,
                              { appId: app.id, matchVersionSuffix: app.matchVersionSuffix }
                            );
                            const isUnofficialVersion = mirrorStatus.isUnofficial;
                            const isDownloadBlocked = !isDownloadable && !task && (!installed || hasUpdate);
                            const staged = stagedUpdates[app.id];
                            const asset = effectiveRelease
                              ? pickPreferredAsset(effectiveRelease.assets, platformInfo.platform, platformInfo.arch)
                              : null;

                            return (
                              <tr
                                key={app.id}
                                onClick={() => onSelectApp(app)}
                                className={`hover:bg-card-hover transition-colors cursor-pointer group ${
                                  isUnofficialVersion
                                    ? 'bg-red-500/[0.08]'
                                    : ''
                                }`}
                              >
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <AppIcon
                                      name={app.name}
                                      iconUrl={app.iconUrl}
                                      cacheKey={app.syncedAt}
                                      grayscale={!isDownloadable}
                                      className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-subtle bg-inner p-1"
                                      imageClassName="h-full w-full object-contain rounded-lg"
                                    />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`font-bold block transition-colors truncate ${
                                            isUnofficialVersion
                                              ? 'text-red-400 group-hover:text-red-300'
                                              : 'text-primary group-hover:accent-text'
                                          }`}
                                        >
                                          {app.name}
                                        </span>
                                        {isUnofficialVersion ? (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 border border-red-500/50 text-red-300 shrink-0">
                                            Resmi Dışı Sürüm
                                          </span>
                                        ) : (
                                          app.new &&
                                          !isComingSoon && (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold badge-koza shrink-0">
                                              Yeni
                                            </span>
                                          )
                                        )}
                                        {isComingSoon && (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold accent-subtle accent-text border accent-border shrink-0">
                                            <Clock className="w-2.5 h-2.5 shrink-0" />
                                            <span>Yakında</span>
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2 text-[11px] text-muted">
                                        <span>
                                          {app.developer} · {app.category}
                                        </span>
                                        <span
                                          className={`inline-flex items-center gap-1 font-semibold ${
                                            compatibility.status === 'compatible'
                                              ? 'text-emerald-400'
                                              : compatibility.status === 'partial'
                                              ? 'text-amber-400'
                                              : 'text-red-400'
                                          }`}
                                        >
                                          · {compatibility.badgeLabel}
                                        </span>
                                      </div>
                                      {isUnofficialVersion && (
                                        <p className="text-[10px] text-red-300 mt-0.5">
                                          Uygulama resmi yansılarda var olmayan bir sürüm içeriyor. Lütfen güncel sürümü doğrudan Koru üzerinden indirip kurun.
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono text-secondary">{app.id}</td>
                                <td className="py-3 px-4 font-mono tabular-nums">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-primary font-semibold">v{effectiveVersion}</span>
                                    {channel === 'beta' && (
                                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-sans font-bold bg-amber-500/15 border border-amber-500/35 text-amber-300">
                                        Beta
                                      </span>
                                    )}
                                    {channel === 'nightly' && (
                                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-sans font-bold bg-violet-500/15 border border-violet-500/35 text-violet-300">
                                        Gecelik
                                      </span>
                                    )}
                                    {channel === 'rc' && (
                                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-sans font-bold bg-sky-500/15 border border-sky-500/35 text-sky-300">
                                        {getReleaseChannelLabel('rc', true)}
                                      </span>
                                    )}
                                  </div>
                                  {installed && (
                                    <span
                                      className={`block text-[10px] ${
                                        isUnofficialVersion ? 'text-red-400 font-semibold' : 'text-emerald-400'
                                      }`}
                                    >
                                      Kurulu: v{installed.version}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums text-muted">
                                  <span>{asset && asset.size > 0 ? formatBytes(asset.size) : '—'}</span>
                                  {typeof app.totalDownloads === 'number' && app.totalDownloads > 0 && (
                                    <span className="block text-[10px] text-secondary mt-0.5">
                                      ↓ {formatDownloadCount(app.totalDownloads)}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    {isComingSoon && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          void toggleFollowApp(app);
                                        }}
                                        className={`px-2.5 py-1.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                                          following
                                            ? 'accent-subtle accent-border accent-text'
                                            : 'bg-inner border-subtle text-primary hover:bg-card-hover'
                                        }`}
                                      >
                                        {following ? (
                                          <BellRing className="w-3 h-3" />
                                        ) : (
                                          <Bell className="w-3 h-3" />
                                        )}
                                        <span>{following ? 'Takipte' : 'Bildirim Aç'}</span>
                                      </button>
                                    )}
                                    {task && (task.phase === 'downloading' || task.phase === 'queued') && (
                                      <button
                                        type="button"
                                        title="Duraklat"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          void pauseTask(app.id);
                                        }}
                                        className="p-1.5 rounded-full bg-inner border border-subtle hover:bg-card-hover text-amber-400 cursor-pointer"
                                      >
                                        <Pause className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    {task && task.phase === 'paused' && (
                                      <button
                                        type="button"
                                        title="İptal Et"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          void cancelTask(app.id);
                                        }}
                                        className="p-1.5 rounded-full bg-inner border border-subtle hover:bg-card-hover text-secondary hover:text-red-400 cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={isDownloadBlocked || (!asset && !installed && !task)}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (task) {
                                          if (task.phase === 'paused') void resumeTask(app.id);
                                          else void cancelTask(app.id);
                                        }
                                        else if (isDownloadBlocked) return;
                                        else if (staged && hasUpdate) void applyStagedUpdate(app.id);
                                        else if (isUnofficialVersion && app.latestRelease)
                                          void installApp(app, { release: app.latestRelease, mode: 'reinstall' });
                                        else if (hasUpdate) void updateApp(app);
                                        else if (installed)
                                          void launchApp(app).then((r) => {
                                            if (!r.launched) onSelectApp(app);
                                          });
                                        else void installApp(app);
                                      }}
                                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                                        isDownloadBlocked
                                          ? 'bg-inner border border-subtle text-muted cursor-not-allowed opacity-60'
                                          : task && task.phase === 'paused'
                                          ? 'btn-primary-koza cursor-pointer'
                                          : isUnofficialVersion
                                          ? 'bg-red-600 hover:bg-red-500 border border-red-400/50 text-white cursor-pointer'
                                          : hasUpdate || !installed
                                          ? 'btn-primary-koza cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                                          : 'bg-inner border border-subtle text-primary cursor-pointer'
                                      }`}
                                    >
                                      {task ? (
                                        task.phase === 'paused' ? (
                                          'Devam Et'
                                        ) : (
                                          `${task.percent}% İptal`
                                        )
                                      ) : isDownloadBlocked ? (
                                        <span className="inline-flex items-center gap-1">
                                          <Ban className="w-3 h-3" />
                                          İndirilemez
                                        </span>
                                      ) : isUnofficialVersion ? (
                                        'Resmi Sürümü Kur'
                                      ) : staged && hasUpdate ? (
                                        'Başlat ve Uygula'
                                      ) : hasUpdate ? (
                                        'Güncelle'
                                      ) : installed ? (
                                        <span className="inline-flex items-center gap-1">
                                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                          Aç
                                        </span>
                                      ) : (
                                        'Yükle'
                                      )}
                                    </button>
                                    <ChevronRight className="w-4 h-4 text-muted group-hover:text-primary" />
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
