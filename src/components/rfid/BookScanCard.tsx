import type React from 'react';

const CATALOGUE_BASE = 'https://catalogue.uiii.ac.id';
const THUMB_PATH = '/lib/minigalnano/createthumb.php?filename=images/docs/';
const PLACEHOLDER = '/assets/images/placeholder.jpg';

// ─── Shared helpers (private to module) ──────────────────────────────────────

function toSrc(imageName: string | null): string {
  return imageName ? `${CATALOGUE_BASE}${THUMB_PATH}${imageName}` : PLACEHOLDER;
}

function handleImgError(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.onerror = null; // prevent infinite loop if placeholder also missing
  e.currentTarget.src = PLACEHOLDER;
}

// ─── Thumbnail untuk kolom tabel ─────────────────────────────────────────────

export function BookCoverThumb({ imageName }: { imageName: string | null }) {
  return (
    <img
      src={toSrc(imageName)}
      alt=""
      onError={handleImgError}
      className="w-10 h-14 object-cover rounded-md border border-gray-100"
    />
  );
}

// ─── Kartu besar untuk gate display ──────────────────────────────────────────

export interface BookScanData {
  title: string;
  imageName: string | null;
}

export function BookScanCard({ data }: { data: BookScanData }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden w-48 shrink-0">
      <div className="aspect-[3/4] bg-gray-100">
        <img
          src={toSrc(data.imageName)}
          alt={data.title}
          onError={handleImgError}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold text-gray-900 line-clamp-3 leading-snug">
          {data.title}
        </p>
      </div>
    </div>
  );
}
