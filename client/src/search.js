// Demo campus reference points. Owner-entered distances take priority for the named campus.
export const campuses = [
  { name: 'Lovely Professional University', shortName: 'LPU', city: 'Phagwara', latitude: 31.25492, longitude: 75.70462 },
  { name: 'Christ University', city: 'Bengaluru', latitude: 12.9344, longitude: 77.6059 },
  { name: 'Mount Carmel College', city: 'Bengaluru', latitude: 12.9939, longitude: 77.5843 },
  { name: 'Jain University', city: 'Bengaluru', latitude: 12.9187, longitude: 77.5968 },
  { name: 'St Joseph’s University', city: 'Bengaluru', latitude: 12.9623, longitude: 77.5984 }
]

const aliases = new Map([
  ['lpu', 'lovely professional university'], ['lpu university', 'lovely professional university'],
  ['lpu jalandhar', 'lovely professional university'], ['lovely professional university lpu', 'lovely professional university'],
  ['lawgate', 'law gate'], ['meheru', 'maheru'],
  ['mcc', 'mount carmel college'], ['sju', 'st josephs university'],
  ['st joseph university', 'st josephs university'], ['christ college', 'christ university'],
  ['bangalore', 'bengaluru'], ['blr', 'bengaluru']
])

function normalize(value) {
  const text = value.toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim().replace(/\bs g\b/g, 'sg').replace(/\bsaint\b/g, 'st').replace(/\bl p u\b/g, 'lpu')
  return aliases.get(text) || text
}

const knownCampuses = new Map(campuses.map(campus => [normalize(campus.name), campus]))

export function campusForName(name) {
  return knownCampuses.get(normalize(name))
}

export function roomCity(room) {
  return room.city || campusForName(room.college)?.city || ''
}

function searchTerms(text) {
  const normalized = normalize(text)
  const place = normalized.replace(/\b(?:with\s+)?(?:available|vacant|vacancy|vacancies|availability)\b/g, '')
  const words = place
    .trim().replace(/\s+/g, ' ')
    .replace(/^(?:(?:pgs?|rooms?|beds?|hostels?|in|near|around|at|for)\s+)+/, '')
    .replace(/\s+(?:pgs?|rooms|beds)$/, '')
  const citySuffix = words.match(/\s+(?:in )?(bangalore|bengaluru|blr|phagwara|punjab)(?: punjab)?$/)
  const city = citySuffix && normalize(citySuffix[1] === 'punjab' ? 'phagwara' : citySuffix[1])
  const location = citySuffix ? words.slice(0, citySuffix.index) : words
  const query = normalize(location.replace(/\s+(?:in|near|around)\s+/g, ' '))
  return { query, city, wantsVacancy: place !== normalized }
}

function matches(text, query) {
  const value = normalize(text)
  return query.split(' ').every(word => value.includes(word))
}

export function distanceKm(a, b) {
  const rad = Math.PI / 180
  const dy = (a.latitude - b.latitude) * rad
  const dx = (a.longitude - b.longitude) * rad
  const haversine = Math.sin(dy / 2) ** 2
    + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dx / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, haversine)))
}

function campusDistance(room, campus) {
  if (normalize(room.college) === campus.key && Number.isFinite(room.distance)) return room.distance
  if (room.location && campus.location) return distanceKm(room.location, campus.location)
  return Infinity
}

function directory(rooms, field) {
  const entries = new Map()
  // A mapped campus remains a search origin even if all nearby PGs name another college.
  if (field === 'college') {
    for (const { name, city, latitude, longitude } of campuses) {
      const key = normalize(name)
      entries.set(key, { key, name, city, location: { latitude, longitude }, field })
    }
  }
  for (const room of rooms) {
    const name = field === 'city' ? roomCity(room) : room[field]
    if (!name) continue
    const key = normalize(name)
    if (entries.has(key)) continue
    entries.set(key, { key, name, city: roomCity(room), location: null, field })
  }
  return [...entries.values()]
}

function findTarget(entries, query, filters) {
  const original = normalize(filters.search)
  if (!original) return
  const candidates = entries.filter(entry => !filters.field || entry.field === filters.field)
  const byName = candidates.find(entry => entry.key === original)
  if (byName) return byName
  const exact = candidates.find(entry => entry.key === query)
  if (exact) return exact
  const partial = candidates.filter(entry => matches(entry.name, query))
  if (query.length >= 3 && partial.length === 1) return partial[0]
}

function bedCount(rooms) {
  return rooms.reduce((sum, room) => sum + (room.available || 0), 0)
}

export function vacancyText(beds) {
  if (beds == null) return ''
  if (!beds) return 'Full'
  return beds === 1 ? '1 bed available' : beds + ' beds available'
}

export function formatKm(km) {
  if (km > 0 && km < 0.1) return '< 0.1 km'
  return Number(km.toFixed(1)) + ' km'
}

function matchesFilters(room, filters) {
  return (!filters.budget || (room.rent != null && room.rent <= Number(filters.budget)))
    && (!filters.sharing || room.sharing === filters.sharing)
    && (!filters.gender || room.gender === filters.gender)
    && (!filters.meals || room.meals)
}

function sortRooms(rooms, sort, nearby) {
  return rooms.sort((a, b) => {
    if (sort === 'Lowest rent') return (a.rent ?? Infinity) - (b.rent ?? Infinity)
    if (sort === 'Highest rent') return (b.rent ?? -Infinity) - (a.rent ?? -Infinity)
    if (sort === 'Nearest campus') return (a.distance ?? Infinity) - (b.distance ?? Infinity)
    if (sort === 'Most beds') return (b.available ?? -Infinity) - (a.available ?? -Infinity)
    if (nearby) return (a.distance ?? Infinity) - (b.distance ?? Infinity)
    const rank = room => room.available == null ? 1 : room.available > 0 ? 0 : 2
    return rank(a) - rank(b)
  })
}

// Use a view of the room so changing the search origin never changes the owner's listing.
function withinRadius(rooms, origin, campus, radius, includeUnknownDistance = false) {
  const nearby = []
  for (const room of rooms) {
    let distance
    if (campus) distance = campusDistance(room, campus)
    else if (room.location) distance = distanceKm(room.location, origin)
    else continue
    if (!Number.isFinite(distance)) {
      if (includeUnknownDistance && campus && normalize(room.college) === campus.key) {
        nearby.push({ ...room, distance: null, reference: campus.name })
      }
      continue
    }
    if (distance <= radius) nearby.push({ ...room, distance, reference: campus?.name || 'you' })
  }
  return nearby
}

function nearbyColleges(colleges, origin, matchesQuery, radius) {
  const related = []
  for (const college of colleges) {
    let distance = Infinity
    if (origin) {
      if (!college.location) continue
      distance = distanceKm(origin, college.location)
    } else {
      for (const room of matchesQuery) distance = Math.min(distance, campusDistance(room, college))
    }
    if (distance <= radius) related.push({ ...college, distance })
  }
  return related.sort((a, b) => a.distance - b.distance)
}

// Keep places discoverable even if a budget or room filter rules out every bed.
function placeSuggestions({ colleges, areas, eligible, results, query, radius, filters }) {
  const suggestions = []
  const matchingColleges = colleges.filter(c => matches(c.name, query) || matches(c.city, query)
    || campusForName(c.name)?.shortName?.toLowerCase().startsWith(query))
  for (const college of matchingColleges.slice(0, 5)) {
    const local = withinRadius(eligible, null, college, radius, !filters.distance)
    const known = local.filter(room => room.available != null)
    const detail = local.length ? known.length ? vacancyText(bedCount(known)) : '' : 'No matches'
    suggestions.push({ ...college, detail: detail && filters.distance ? detail + ' within ' + radius + ' km' : detail })
  }
  const matchingAreas = filters.origin ? [] : areas.filter(a => matches(a.name, query)).slice(0, 3)
  for (const area of matchingAreas) {
    const local = eligible.filter(room => normalize(room.area) === area.key
      && (!filters.distance || room.distance != null && room.distance <= radius))
    const known = local.filter(room => room.available != null)
    const detail = local.length ? known.length ? vacancyText(bedCount(known)) : '' : 'No matches'
    suggestions.push({ ...area, detail })
  }
  if (query || filters.origin) {
    for (const room of results.slice(0, 5)) {
      suggestions.push({ field: 'name', key: room._id, name: room.name,
        detail: [room.area, vacancyText(room.available)].filter(Boolean).join(' · ') })
    }
  }
  return suggestions
}

export function searchRooms(rooms, filters, sort) {
  const { query, city, wantsVacancy } = searchTerms(filters.search)
  const local = city ? rooms.filter(room => normalize(roomCity(room)) === city) : rooms
  const colleges = directory(local, 'college').filter(c => !city || normalize(c.city) === city)
  const areas = directory(local, 'area')
  const entries = [...colleges, ...directory(local, 'city'), ...areas, ...directory(local, 'name')]
  const target = findTarget(entries, query, filters)
  const campus = target?.field === 'college' ? target : null
  const nearby = Boolean(campus || filters.origin)
  const radius = Number(filters.distance || 3)
  const eligible = local.filter(room => matchesFilters(room, filters))
  let matchesQuery
  let title = 'Rooms & PGs'
  if (nearby) {
    title = campus ? 'Near ' + campus.name : 'Near you'
    matchesQuery = withinRadius(eligible, filters.origin, campus, radius, !filters.distance)
  } else {
    if (target?.field === 'area' || target?.field === 'city') title = 'In ' + target.name
    if (target?.field === 'name') title = target.name
    matchesQuery = eligible.filter(room => {
      if (filters.distance && (room.distance == null || room.distance > radius)) return false
      if (target?.field === 'city') return normalize(roomCity(room)) === target.key
      if (target) return normalize(room[target.field]) === target.key
      if (!query || ['pg', 'pgs', 'room', 'rooms', 'bed', 'beds', 'hostel', 'hostels'].includes(query)) return true
      const cityName = roomCity(room)
      const region = normalize(cityName) === 'phagwara' ? 'Punjab' : ''
      const known = campusForName(room.college)
      return matches([room.name, room.area, known?.name || room.college, known?.shortName, cityName, region].join(' '), query)
    })
  }

  const vacancies = matchesQuery.filter(room => room.available > 0)
  const fullListings = matchesQuery.filter(room => room.available === 0)
  const unknownAvailability = matchesQuery.filter(room => room.available == null).length
  const includeFull = (nearby || query) && !wantsVacancy
  const availability = filters.availability || (includeFull ? 'All listings' : 'Available only')
  let results = matchesQuery
  if (availability === 'Available only') results = vacancies
  if (availability === 'Full only') results = fullListings
  sortRooms(results, sort, nearby)

  const related = !campus && (query || filters.origin)
    ? nearbyColleges(colleges, filters.origin, matchesQuery, radius) : []
  const suggestions = placeSuggestions({
    colleges: filters.origin ? related : colleges, areas, eligible, results, query, radius, filters
  })
  return {
    results, suggestions, related, title, nearby, radius, availability, wantsVacancy, campus,
    total: matchesQuery.length, beds: bedCount(vacancies), open: vacancies.length,
    full: fullListings.length, unknownAvailability
  }
}

export function selectRooms(rooms, page, saved, filters, sort) {
  if (page === 'Explore') return searchRooms(rooms, filters, sort).results
  const personal = rooms.filter(room => page === 'Saved' ? saved.includes(room._id) : room.mine)
  return sortRooms(personal, sort, false)
}
