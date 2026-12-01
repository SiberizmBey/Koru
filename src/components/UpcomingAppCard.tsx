import { Bell, BellRing, ChevronRight, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AppIcon } from './AppIcon';
import { formatTurkishDate } from '../utils/semver';
import type { StoreApp } from '../types';

interface UpcomingAppCardProps {
  app: StoreApp;
  onSelect: (app: StoreApp) => void;
}

export function UpcomingAppCard({ app, onSelect }: UpcomingAppCardProps) {
  const { isFollowingApp, toggleFollowApp } = useStore();
  const following = isFollowingApp(app.id);
  const version = app.latestRelease?.version || app.latestVersion;
  const plannedDate = app.releaseDate || app.upcomingUpdateDate;
  const plannedDateLabel = (() => {
    if (!plannedDate) return null;
    const label = formatTurkishDate(plannedDate);
    if (label === '—' || label === plannedDate.trim()) return null;
    return label;
  })();

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(app)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(app);
        }
      }}
      className="group relative flex w-full cursor-pointer flex-col overflow-hidden rounded-3xl border border-subtle bg-card text-left transition-colors hover:border-hover hover:bg-card-hover"
    >
      <div
        aria-hidden="true"
        className="h-[2px] w-full shrink-0 bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-70"
      />

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <AppIcon
            name={app.name}
            iconUrl={app.iconUrl}
            cacheKey={app.syncedAt}
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-subtle bg-inner p-1.5 transition-transform duration-200 group-hover:scale-105"
            imageClassName="h-full w-full object-contain rounded-xl"
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-bold text-primary transition-colors group-hover:accent-text">
              {app.name}
            </h3>
            <p className="mt-0.5 truncate text-[11px] text-muted">
              {app.developer} · {app.category}
            </p>
          </div>
          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:accent-text" />
        </div>

        <p className="line-clamp-2 min-h-[2rem] text-[11px] leading-relaxed text-secondary/90">
          {app.summary}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2 py-0.5 text-[10px] font-bold accent-text">
            <Clock className="h-2.5 w-2.5 shrink-0" />
            <span>Yakında</span>
          </span>
          <span className="rounded-full border border-subtle bg-inner px-2 py-0.5 font-mono text-[10px] tabular-nums text-secondary">
            v{version}
          </span>
          {plannedDateLabel && (
            <span className="rounded-full border border-subtle bg-inner px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted">
              {plannedDateLabel}
            </span>
          )}
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-subtle px-4 py-2.5">
        <span className="min-w-0 truncate text-[10px] text-muted">
          {following ? 'Yayınlanınca haber vereceğiz' : 'Yayınlanınca bildirim al'}
        </span>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            void toggleFollowApp(app);
          }}
          aria-pressed={following}
          className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition-colors ${
            following
              ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] accent-text'
              : 'border-subtle bg-inner text-secondary hover:border-hover hover:text-primary'
          }`}
        >
          {following ? <BellRing className="h-3 w-3" /> : <Bell className="h-3 w-3" />}
          <span>{following ? 'Takipte' : 'Bildirim Aç'}</span>
        </button>
      </div>
    </div>
  );
}
