import React from 'react';
import { ArrowLeft, Play, Video, X } from 'lucide-react';
import { TutorialThumb } from '../components/FirstPayArt';
import { getTranslator } from '../i18n/translations';
import { isSafeHttpUrl } from '../router';
import {
  getDirectVideoUrl,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
} from '../utils/youtube';
import type { AppPage, Lang, TutorialItem } from '../types';

interface ListProps {
  lang?: Lang;
  tutorials: TutorialItem[];
  onOpenTutorial: (tutorial: TutorialItem) => void;
  onNavigate: (page: AppPage) => void;
}

export const TutorialsPage: React.FC<ListProps> = ({
  lang = 'en',
  tutorials,
  onOpenTutorial,
  onNavigate,
}) => {
  const t = getTranslator(lang);
  const active = [...tutorials]
    .filter((item) => item.active)
    .sort((a, b) => (a.slot ?? 99) - (b.slot ?? 99) || a.sortOrder - b.sortOrder)
    .slice(0, 3);

  return (
    <div className="animate-fp-enter space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate('dashboard')}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm text-[#0E2419] hover:bg-emerald-50 cursor-pointer"
          aria-label={t('back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-display text-xl font-extrabold text-[#0E2419]">
            {t('navTutorials')}
          </h1>
          <p className="text-xs text-slate-500">{t('tutorialSlotsSub')}</p>
        </div>
      </div>

      {active.length === 0 ? (
        <div className="fp-surface-card p-10 text-center text-sm text-slate-500">
          {t('noVideosYet')}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {active.map((tutorial) => {
            const thumb =
              (tutorial.thumbnailUrl && isSafeHttpUrl(tutorial.thumbnailUrl)
                ? tutorial.thumbnailUrl
                : null) || getYouTubeThumbnailUrl(tutorial.videoUrl);
            const hasVideo = Boolean(
              getYouTubeEmbedUrl(tutorial.videoUrl) || getDirectVideoUrl(tutorial.videoUrl)
            );

            return (
              <button
                key={tutorial.id}
                onClick={() => onOpenTutorial(tutorial)}
                className="fp-surface-card group flex flex-col overflow-hidden text-left transition-transform hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer"
              >
                <div className="relative aspect-video w-full bg-emerald-950/90 overflow-hidden flex items-center justify-center">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={tutorial.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <TutorialThumb category={tutorial.category} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent flex items-center justify-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/95 text-white shadow-lg ring-4 ring-white/25 transition-transform group-hover:scale-110">
                      <Play className="h-5 w-5 fill-white ml-0.5" />
                    </span>
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#0E2419] truncate">
                      {tutorial.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {hasVideo ? t('playVideoBtn') : tutorial.subtitle}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    {t('playVideoBtn')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface ModalProps {
  lang?: Lang;
  tutorial: TutorialItem | null;
  onClose: () => void;
  onNavigate?: (page: AppPage) => void;
}

export const TutorialModal: React.FC<ModalProps> = ({
  lang = 'en',
  tutorial,
  onClose,
}) => {
  const t = getTranslator(lang);
  if (!tutorial) return null;

  const embedUrl = getYouTubeEmbedUrl(tutorial.videoUrl);
  const directVideoUrl = !embedUrl ? getDirectVideoUrl(tutorial.videoUrl) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-fp-enter w-full max-w-3xl overflow-hidden rounded-3xl bg-[#0B1410] shadow-2xl ring-1 ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
          <p className="font-display text-sm sm:text-base font-bold text-white truncate">
            {tutorial.title}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            aria-label={t('close')}
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black flex items-center justify-center">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={tutorial.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : directVideoUrl ? (
            <video
              src={directVideoUrl}
              controls
              autoPlay
              playsInline
              className="h-full w-full object-contain bg-black"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-center px-6 text-emerald-100/80">
              <Video className="h-10 w-10 text-emerald-400/70" />
              <p className="text-sm font-semibold">
                {lang === 'bn'
                  ? 'এই টিউটোরিয়ালের ভিডিও লিংক এখনো যোগ করা হয়নি।'
                  : 'No video link has been added for this tutorial yet.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
