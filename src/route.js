export const point = ({ lat, lon }) => [lat, lon];

// Never draw a shortcut if a stop is missing from this university's catalogue.
export function campusRoute(campus, places, plan) {
  const stops = plan?.stops?.map(stop => places.find(p => p.id === stop.place_id)) ?? [];
  if (!campus || !stops.length || stops.some(p => !p)) return null;
  const points = [campus, ...stops, campus].map(point);
  if (!points.flat().every(Number.isFinite)) return null;
  const origin = points[0].join(',');
  const query = new URLSearchParams({
    api: '1', origin, destination: origin, travelmode: 'walking',
    waypoints: points.slice(1, -1).map(pair => pair.join(',')).join('|'),
  });
  return { stops, points, url: 'https://www.google.com/maps/dir/?' + query };
}
