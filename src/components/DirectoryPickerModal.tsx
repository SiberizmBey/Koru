import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUp,
  Check,
  Folder,
  FolderPlus,
  HardDrive,
  Loader2,
  Home,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { DesktopDirectoryListing } from '../types/electron';

export function DirectoryPickerModal() {
  const { directoryPrompt, resolveDirectoryPrompt } = useStore();
  const [listing, setListing] = useState<DesktopDirectoryListing | null>(null);
  const [currentPath, setCurrentPath] = useState('');
  const [pathInput, setPathInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const newFolderInputRef = useRef<HTMLInputElement | null>(null);

  const bridgeAvailable = Boolean(typeof window !== 'undefined' && window.anticStoreDesktop?.readDirectory);

  const loadDirectory = useCallback(
    async (target?: string) => {
      if (!bridgeAvailable) return;
      setLoading(true);
      setError(null);
      try {
        const result = await window.anticStoreDesktop!.readDirectory(target);
        setListing(result);
        setCurrentPath(result.path);
        setPathInput(result.path);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Klasör okunamadı.');
      } finally {
        setLoading(false);
      }
    },
    [bridgeAvailable]
  );

  useEffect(() => {
    if (!directoryPrompt) {
      setListing(null);
      setError(null);
      setCreating(false);
      setNewFolderName('');
      return;
    }
    if (bridgeAvailable) {
      void loadDirectory(directoryPrompt.initialPath || undefined);
    } else {
      setPathInput(directoryPrompt.initialPath || '');
    }
  }, [directoryPrompt, bridgeAvailable, loadDirectory]);

  useEffect(() => {
    if (!directoryPrompt) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        resolveDirectoryPrompt(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [directoryPrompt, resolveDirectoryPrompt]);

  useEffect(() => {
    if (creating) {
      window.setTimeout(() => newFolderInputRef.current?.focus(), 30);
    }
  }, [creating]);

  const submitPath = () => {
    const trimmed = pathInput.trim();
    if (!trimmed) return;
    void loadDirectory(trimmed);
  };

  const confirmSelection = () => {
    const target = (currentPath || pathInput).trim();
    if (!target) return;
    resolveDirectoryPrompt(target);
  };

  const handleCreateFolder = async () => {
    const name = newFolderName.trim();
    if (!name || !currentPath) return;
    setError(null);
    try {
      const created = await window.anticStoreDesktop?.createDirectory({ parent: currentPath, name });
      setCreating(false);
      setNewFolderName('');
      if (created?.path) {
        await loadDirectory(created.path);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Klasör oluşturulamadı.');
    }
  };

  return (
    <AnimatePresence>
      {directoryPrompt && (
    <motion.div
      key="directory-picker"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={directoryPrompt.title}
      onClick={(event) => {
        if (event.target === event.currentTarget) resolveDirectoryPrompt(null);
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20, filter: 'blur(6px)' }}
        animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, scale: 0.97, y: 12, filter: 'blur(6px)' }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl rounded-3xl bg-modal border border-subtle shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
      >
        <header className="flex items-start justify-between gap-4 p-5 border-b border-subtle">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-inner border border-subtle accent-text flex items-center justify-center shrink-0">
              <Folder className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-primary truncate">{directoryPrompt.title}</h2>
              <p className="text-[11px] text-muted mt-0.5 leading-relaxed">
                {directoryPrompt.description ||
                  (directoryPrompt.mode === 'install'
                    ? 'Uygulamaların kurulacağı klasörü seçin.'
                    : 'Kurulum dosyasının kaydedileceği klasörü seçin.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => resolveDirectoryPrompt(null)}
            aria-label="Kapat"
            className="p-1.5 rounded-full text-muted hover:text-primary hover:bg-card-hover cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-5 space-y-3 overflow-hidden flex-1 flex flex-col min-h-0">
          {listing && (
            <div className="flex flex-wrap items-center gap-1.5">
              {listing.quickAccess.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => void loadDirectory(item.path)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-inner border border-subtle hover:bg-card-hover text-[11px] font-semibold text-secondary hover:text-primary cursor-pointer"
                >
                  <Home className="w-3 h-3 accent-text" />
                  <span>{item.name}</span>
                </button>
              ))}
              {listing.roots.map((root) => (
                <button
                  key={root.path}
                  type="button"
                  onClick={() => void loadDirectory(root.path)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-inner border border-subtle hover:bg-card-hover text-[11px] font-mono font-semibold text-secondary hover:text-primary cursor-pointer"
                >
                  <HardDrive className="w-3 h-3 accent-text" />
                  <span>{root.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!listing?.parent || loading}
              onClick={() => listing?.parent && void loadDirectory(listing.parent)}
              title="Üst klasör"
              className="p-2 rounded-xl bg-inner border border-subtle text-primary disabled:opacity-40 disabled:cursor-not-allowed hover:bg-card-hover cursor-pointer shrink-0"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={pathInput}
              spellCheck={false}
              onChange={(event) => setPathInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  submitPath();
                }
              }}
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-input border border-input focus:border-accent focus:outline-none text-xs font-mono text-primary"
              placeholder="C:\\Program Files\\Koru"
              aria-label="Klasör yolu"
            />
            <button
              type="button"
              onClick={submitPath}
              className="px-3 py-2 rounded-xl bg-inner border border-subtle hover:bg-card-hover text-xs font-semibold text-primary cursor-pointer shrink-0"
            >
              Git
            </button>
          </div>

          <div className="rounded-2xl border border-subtle bg-inner/50 overflow-hidden flex-1 min-h-[160px] flex flex-col">
            <div className="flex-1 overflow-y-auto divide-y divide-subtle/60">
              {loading ? (
                <div className="h-full min-h-[140px] flex items-center justify-center text-xs text-muted gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Klasör okunuyor...</span>
                </div>
              ) : !bridgeAvailable ? (
                <div className="p-4 text-[11px] text-muted leading-relaxed">
                  Klasör tarayıcı yalnızca Koru masaüstü uygulamasında kullanılabilir. Yolu yukarıdaki
                  alana yazıp devam edebilirsiniz.
                </div>
              ) : listing && listing.entries.length > 0 ? (
                listing.entries.map((entry) => (
                  <motion.button
                    key={entry.path}
                    type="button"
                    whileHover={{ x: 3 }}
                    whileTap={{ scale: 0.995 }}
                    onDoubleClick={() => void loadDirectory(entry.path)}
                    onClick={() => void loadDirectory(entry.path)}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left hover:bg-card-hover transition-colors cursor-pointer"
                  >
                    <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs text-primary truncate">{entry.name}</span>
                  </motion.button>
                ))
              ) : (
                <div className="h-full min-h-[140px] flex items-center justify-center text-[11px] text-muted">
                  Bu klasörde alt klasör yok.
                </div>
              )}
            </div>
          </div>

          <AnimatePresence initial={false}>
          {creating && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-2 overflow-hidden"
            >
              <input
                ref={newFolderInputRef}
                type="text"
                value={newFolderName}
                onChange={(event) => setNewFolderName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    void handleCreateFolder();
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    setCreating(false);
                  }
                }}
                placeholder="Yeni klasör adı"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-input border border-input focus:border-accent focus:outline-none text-xs text-primary"
              />
              <button
                type="button"
                onClick={() => void handleCreateFolder()}
                className="px-3 py-2 rounded-xl text-xs font-bold btn-primary-koza cursor-pointer shrink-0"
              >
                Oluştur
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setNewFolderName('');
                }}
                className="px-3 py-2 rounded-xl bg-inner border border-subtle text-xs font-semibold text-secondary hover:text-primary cursor-pointer shrink-0"
              >
                Vazgeç
              </button>
            </motion.div>
          )}
          </AnimatePresence>

          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className="text-[11px] text-red-400 leading-relaxed overflow-hidden"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-t border-subtle bg-card/40">
          <button
            type="button"
            disabled={!bridgeAvailable || !currentPath || creating}
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-inner border border-subtle hover:bg-card-hover text-xs font-semibold text-primary cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FolderPlus className="w-3.5 h-3.5 accent-text" />
            <span>Yeni Klasör</span>
          </button>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => resolveDirectoryPrompt(null)}
              className="px-4 py-2 rounded-full bg-inner border border-subtle hover:bg-card-hover text-xs font-semibold text-secondary hover:text-primary cursor-pointer"
            >
              İptal
            </button>
            <button
              type="button"
              disabled={!(currentPath || pathInput).trim()}
              onClick={confirmSelection}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold btn-primary-koza hover:opacity-90 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Bu Klasörü Seç</span>
            </button>
          </div>
        </footer>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}
