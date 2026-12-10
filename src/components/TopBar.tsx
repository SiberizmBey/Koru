import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, Download, Pause, Play, RefreshCw, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { WindowControls } from './WindowControls';
import type { AppTaskPhase } from '../types';

const TASK_PHASE_LABELS: Record<AppTaskPhase, string> = {
  queued: 'Kuyrukta',
  paused: 'Duraklatıldı',
  downloading: 'İndiriliyor',
  verifying: 'Doğrulanıyor',
  installing: 'Kuruluyor',
  updating: 'Güncelleniyor',
  uninstalling: 'Kaldırılıyor',
  reinstalling: 'Yeniden kuruluyor',
};

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function TopBar({ searchQuery, onSearchChange }: TopBarProps) {
  const {
    isSyncing,
    syncCatalog,
    unreadNotificationsCount,
    activeToasts,
    tasks,
    pauseTask,
    resumeTask,
    cancelTask,
  } = useStore();
  const [focused, setFocused] = useState(false);
  const [ping, setPing] = useState(false);
  const signalRef = useRef(unreadNotificationsCount + activeToasts.length);

  // Yeni bildirim: ada büyür, 1.5 sn sonra varsayılan haline döner.
  useEffect(() => {
    const signal = unreadNotificationsCount + activeToasts.length;
    const increased = signal > signalRef.current;
    signalRef.current = signal;
    if (!increased) return undefined;

    setPing(true);
    const timer = window.setTimeout(() => setPing(false), 1500);
    return () => window.clearTimeout(timer);
  }, [unreadNotificationsCount, activeToasts.length]);

  // İndirme başladığında ada genişler ve indirme bitene kadar bu durumda kalır;
  // ilerleme çubuğu arama barının kendisidir.
  const activeTasks = Object.values(tasks);
  const downloadCount = activeTasks.length;
  const isDownloading = downloadCount > 0;
  const progressPercent = isDownloading
    ? Math.max(
        0,
        Math.min(
          100,
          activeTasks.reduce((acc, task) => acc + (Number(task.percent) || 0), 0) / activeTasks.length
        )
      )
    : 0;
  const primaryTask =
    activeTasks.find((task) => task.phase !== 'queued' && task.phase !== 'paused') ?? activeTasks[0];
  const downloadLabel = primaryTask
    ? downloadCount > 1
      ? `${downloadCount} işlem sürüyor`
      : primaryTask.appName || primaryTask.appId
    : '';
  const downloadTitle = primaryTask
    ? `${downloadLabel} · ${TASK_PHASE_LABELS[primaryTask.phase]} (%${Math.round(progressPercent)})`
    : '';

  const targetMaxWidth = isDownloading ? 520 : ping ? 536 : focused ? 448 : 288;
  const targetHeight = isDownloading ? 44 : ping ? 50 : focused ? 44 : 36;

  return (
    <header className="koza-window-drag-region koza-navbar-wrapper sticky top-0 z-30 w-full px-3 pb-2 pt-3 sm:px-6 lg:px-8">
      <div className="koza-navbar-container grid grid-cols-[1fr_auto] items-center gap-3 sm:grid-cols-[1fr_minmax(200px,34rem)_1fr]">
        {/* Sol: ada ortalanması için boşluk */}
        <div aria-hidden="true" className="hidden sm:block" />

        {/* Orta: Dinamik ada arama çubuğu */}
        <div className="flex min-w-0 flex-1 justify-center sm:w-full sm:flex-none">
          <motion.div
            initial={false}
            animate={{ maxWidth: targetMaxWidth, height: targetHeight }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className={`koza-island koza-window-interactive relative mx-auto flex w-full items-center gap-2.5 overflow-hidden rounded-full border bg-island/85 px-3.5 backdrop-blur-xl transition-colors duration-200 ${
              isDownloading || ping || focused ? 'border-[var(--accent-border)]' : 'border-subtle hover:border-hover'
            }`}
          >
            {isDownloading && (
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ type: 'tween', ease: 'easeOut', duration: 0.35 }}
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, var(--accent-subtle), color-mix(in srgb, var(--accent) 34%, transparent))',
                }}
                className="pointer-events-none absolute inset-y-0 left-0 z-0 border-r border-[var(--accent-border)]"
              />
            )}

            <motion.span
              animate={{ rotate: ping && !isDownloading ? [0, -14, 10, 0] : 0 }}
              transition={{ duration: 0.5 }}
              className="relative z-10 flex shrink-0 items-center"
            >
              {isDownloading ? (
                <Download className="h-4 w-4 animate-pulse accent-text" />
              ) : ping ? (
                <Bell className="h-4 w-4 accent-text" />
              ) : (
                <Search className="h-4 w-4 text-muted" />
              )}
            </motion.span>

            {isDownloading && (
              <span
                title={downloadTitle}
                className="relative z-10 max-w-[8.5rem] shrink-0 truncate text-[11px] font-semibold accent-text"
              >
                {downloadLabel}
              </span>
            )}

            <input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  onSearchChange('');
                  event.currentTarget.blur();
                }
              }}
              placeholder="Uygulama, geliştirici veya paket adı ara..."
              aria-label="Uygulama ara"
              className="relative z-10 h-full min-w-0 flex-1 border-0 bg-transparent text-xs text-primary outline-none placeholder:text-muted"
            />

            <AnimatePresence initial={false}>
              {ping && !isDownloading && (
                <motion.span
                  key="ping-badge"
                  initial={{ opacity: 0, scale: 0.7, width: 0 }}
                  animate={{ opacity: 1, scale: 1, width: 'auto' }}
                  exit={{ opacity: 0, scale: 0.7, width: 0 }}
                  transition={{ duration: 0.2 }}
                  className="relative z-10 shrink-0 overflow-hidden whitespace-nowrap rounded-full border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums accent-text"
                >
                  {unreadNotificationsCount > 0 ? unreadNotificationsCount : 'Yeni'}
                </motion.span>
              )}
            </AnimatePresence>

            {isDownloading && (
              <span
                title={downloadTitle}
                className="relative z-10 flex shrink-0 items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums accent-text"
              >
                %{Math.round(progressPercent)}
                {downloadCount > 1 && (
                  <span className="text-[9px] font-semibold opacity-80">+{downloadCount - 1}</span>
                )}
              </span>
            )}

            {isDownloading && primaryTask && (
              <div className="relative z-10 flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    if (primaryTask.phase === 'paused') void resumeTask(primaryTask.appId);
                    else void pauseTask(primaryTask.appId);
                  }}
                  title={primaryTask.phase === 'paused' ? 'Devam Et' : 'Duraklat'}
                  aria-label={primaryTask.phase === 'paused' ? 'Devam Et' : 'Duraklat'}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-card-hover hover:text-primary"
                >
                  {primaryTask.phase === 'paused' ? (
                    <Play className="h-3.5 w-3.5 accent-text" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void cancelTask(primaryTask.appId)}
                  title="İptal Et"
                  aria-label="İptal Et"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-card-hover hover:text-red-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <AnimatePresence initial={false}>
              {searchQuery ? (
                <motion.button
                  key="clear"
                  type="button"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  onClick={() => onSearchChange('')}
                  aria-label="Aramayı temizle"
                  title="Aramayı temizle"
                  className="relative z-10 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-card-hover hover:text-primary"
                >
                  <X className="h-3.5 w-3.5" />
                </motion.button>
              ) : null}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Sağ: Katalog yenileme + pencere kontrolleri */}
        <div className="koza-window-interactive flex shrink-0 items-center justify-end gap-2">
          <motion.button
            type="button"
            onClick={() => void syncCatalog()}
            disabled={isSyncing}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            title="Mağaza Kataloğunu ve Güncellemeleri Yenile"
            aria-label="Kataloğu yenile"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-subtle bg-island/85 backdrop-blur-xl transition-colors hover:border-hover disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 accent-text ${isSyncing ? 'animate-spin' : ''}`}
            />
          </motion.button>

          {window.anticStoreDesktop && (
            <div className="flex h-10 items-center rounded-full border border-subtle bg-island/85 px-1 backdrop-blur-xl">
              <WindowControls />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
