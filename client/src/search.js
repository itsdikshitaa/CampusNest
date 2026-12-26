// Demo campus reference points. Owner-entered distances take priority for the named campus.
const campusPins = {
  'christ university': [12.9344, 77.6059],
  'mount carmel college': [12.9939, 77.5843],
  'jain university': [12.9187, 77.5968],
  'st josephs university': [12.9623, 77.5984]
}

const aliases = new Map([
  ['mcc', 'mount carmel college'], ['sju', 'st josephs university'],
  ['st joseph university', 'st josephs university'], ['christ college', 'christ university'],
  ['bangalore', 'bengaluru'], ['blr', 'bengaluru']
])

function normalize(value) {
  const text = value.toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim().replace(/\bs g\b/g, 'sg').replace(/\bsaint\b/g, 'st')
  return aliases.get(text) || text
}

function searchTerms(text) {
  return normalize(normalize(text)
    .replace(/^(?:(?:pgs?|rooms?|hostels?|vacancies|in|near|around|at|for)\s+)+/, '')
    .replace(/\s+(?:in )?(?:bangalore|bengaluru|blr)$/, '')
    .replace(/\s+(?:pgs?|rooms|vacancies)$/, ''))
}

function matches(text, query) {
  const value = normalize(text)
  return query.split(' ').every(word => value.includes(word))
}

function distanceKm(a, b) {
  const rad = Math.PI / 180
  const dy = (a.latitude - b.latitude) * rad
  const dx = (a.longitude - b.longitude) * rad
  const haversine = Math.sin(dy / 2) ** 2
    + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dx / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, haversine)))
}

function campusDistance(room, campus) {
  if (normalize(room.college) === campus.key) return room.distance
  if (room.location && campus.location) return distanceKm(room.location, campus.location)
  return Infinity
}

function directory(rooms, field) {
  const entries = new Map()
  for (const room of rooms) {
    const name = room[field]
    const key = normalize(name)
    if (entries.has(key)) continue
    const pin = field === 'college' && campusPins[key]
    const location = pin ? { latitude: pin[0], longitude: pin[1] } : null
    entries.set(key, { key, name, location, field })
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
  return rooms.reduce((sum, room) => sum + room.available, 0)
}

export function vacancyText(beds) {
  if (!beds) return 'Full'
  return beds === 1 ? '1 bed available' : beds + ' beds available'
}

export function formatKm(km) {
  if (km > 0 && km < 0.1) return '< 0.1 km'
  return Number(km.toFixed(1)) + ' km'
}

function matchesFilters(room, filters) {
  return (!filters.budget || room.rent <= Number(filters.budget))
    && (!filters.sharing || room.sharing === filters.sharing)
    && (!filters.gender || room.gender === filters.gender)
    && (!filters.meals || room.meals)
}

function sortRooms(rooms, sort, nearby) {
  return rooms.sort((a, b) => {
    if (sort === 'Lowest rent') return a.rent - b.rent
    if (sort === 'Highest rent') return b.rent - a.rent
    if (sort === 'Nearest campus') return a.distance - b.distance
    if (sort === 'Most beds') return b.available - a.available
    if (nearby) return a.distance - b.distance
    return Number(!a.available) - Number(!b.available)
  })
}

// Use a view of the room so changing the search origin never changes the owner's listing.
function withinRadius(rooms, origin, campus, radius) {
  const nearby = []
  for (const room of rooms) {
    let distance
    if (campus) distance = campusDistance(room, campus)
    else if (room.location) distance = distanceKm(room.location, origin)
    else continue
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
  for (const college of colleges.filter(c => matches(c.name, query)).slice(0, 4)) {
    const local = withinRadius(eligible, null, college, radius)
    const detail = local.length ? vacancyText(bedCount(local)) : 'No matches'
    suggestions.push({ ...college, detail: detail + ' within ' + radius + ' km' })
  }
  for (const area of areas.filter(a => matches(a.name, query)).slice(0, 3)) {
    const local = eligible.filter(room => normalize(room.area) === area.key && (!filters.distance || room.distance <= radius))
    suggestions.push({ ...area, detail: local.length ? vacancyText(bedCount(local)) : 'No matches' })
  }
  if (query || filters.origin) {
    for (const room of results.slice(0, 5)) {
      suggestions.push({ field: 'name', key: room._id, name: room.name, detail: room.area + ' · ' + vacancyText(room.available) })
    }
  }
  return suggestions
}

export function searchRooms(rooms, filters, sort) {
  const query = searchTerms(filters.search)
  const colleges = directory(rooms, 'college')
  const areas = directory(rooms, 'area')
  const entries = [...colleges, ...areas, ...directory(rooms, 'name')]
  const target = findTarget(entries, query, filters)
  const campus = target?.field === 'college' ? target : null
  const nearby = Boolean(campus || filters.origin)
  const radius = Number(filters.distance || 3)
  const eligible = rooms.filter(room => matchesFilters(room, filters))
  let matchesQuery
  let title = 'Rooms & PGs'
  if (nearby) {
    title = campus ? 'Near ' + campus.name : 'Near you'
    matchesQuery = withinRadius(eligible, filters.origin, campus, radius)
  } else {
    if (target?.field === 'area') title = 'In ' + target.name
    if (target?.field === 'name') title = target.name
    matchesQuery = eligible.filter(room => {
      if (filters.distance && room.distance > radius) return false
      if (target) return normalize(room[target.field]) === target.key
      if (!query || ['bengaluru', 'pg', 'pgs', 'rooms'].includes(query)) return true
      return matches([room.name, room.area, room.college, 'Bengaluru'].join(' '), query)
    })
  }

  const vacancies = matchesQuery.filter(room => room.available > 0)
  const availability = filters.availability || (nearby || query ? 'All listings' : 'Available only')
  let results = matchesQuery
  if (availability === 'Available only') results = vacancies
  if (availability === 'Full only') results = matchesQuery.filter(room => !room.available)
  sortRooms(results, sort, nearby)

  const related = !campus && (query || filters.origin)
    ? nearbyColleges(colleges, filters.origin, matchesQuery, radius) : []
  const suggestions = placeSuggestions({ colleges, areas, eligible, results, query, radius, filters })
  return {
    results, suggestions, related, title, nearby, radius, availability,
    total: matchesQuery.length, beds: bedCount(vacancies), open: vacancies.length,
    full: matchesQuery.length - vacancies.length
  }
}

export function selectRooms(rooms, page, saved, filters, sort) {
  if (page === 'Explore') return searchRooms(rooms, filters, sort).results
  const personal = rooms.filter(room => page === 'Saved' ? saved.includes(room._id) : room.mine)
  return sortRooms(personal, sort, false)
}
