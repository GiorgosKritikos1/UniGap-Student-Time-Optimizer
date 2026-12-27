import React from 'react';
import { places as mockPlaces, crowdLabels } from '../mockData.js';

export function CrowdBadge({ level, waitMinutes, place, placeId, showWait = false }) {
  const resolvedPlace = place ?? (placeId ? mockPlaces.find(p => p.id === placeId) : null);
  const crowd = level ?? resolvedPlace?.crowd;
  const wait = waitMinutes ?? resolvedPlace?.waitMinutes ?? 0;
  if (!crowd) return null;
  return (
    <span className={`crowd-badge crowd-${crowd}`}>
      {crowdLabels[crowd] ?? crowd}
      {showWait && wait > 0 ? ` · +${wait}′ αναμονή` : ''}
    </span>
  );
}

export function CrowdDetails({ place, placeId }) {
  const wait = place?.waitMinutes ?? 0;
  return (
    <p className="muted mt-2">
      Εκτίμηση κίνησης αυτή την ώρα: <CrowdBadge place={place} placeId={placeId} />{' '}
      · Αναμονή: <strong>{wait === 0 ? 'Ελάχιστη (0′)' : `~${wait}′`}</strong>
    </p>
  );
}
