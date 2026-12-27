export const formatMoney = value => value == null ? '' : `₹${Number(value).toLocaleString('en-IN')}`

export function haversineKm(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad
  const dLon = (lon2 - lon1) * rad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)))
}

export function formatDistance(km) {
  if (km > 0 && km < 0.1) return '< 100 m'
  return `${km.toFixed(km < 10 ? 1 : 0)} km`
}

export function localDate(value) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export function formatDate(value) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value))
}
