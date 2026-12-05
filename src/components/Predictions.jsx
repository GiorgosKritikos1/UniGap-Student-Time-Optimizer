import React from 'react';
import { places, crowdLabels } from '../mockData.js';
export function CrowdBadge({ placeId }) {
  const place = places.find(p => p.id === placeId);
  return place ? <span className={`crowd-badge crowd-${place.crowd}`}>{crowdLabels[place.crowd]}</span> : null;
}
export function CrowdDetails({ placeId }) {
  return <p className="muted mt-2">Ενδεικτικός συνωστισμός: <CrowdBadge placeId={placeId}/> · Σταθερό σενάριο παρουσίασης, χωρίς ζωντανή μέτρηση.</p>;
}
