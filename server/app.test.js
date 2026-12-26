import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { connectDatabase } from './database.js'
import { createApp } from './app.js'
import { seedRooms } from './seed.js'
import { initialFilters } from '../client/src/rooms.js'
import { searchRooms, selectRooms } from '../client/src/search.js'

let connection, app
const example = {
  name: 'Lotus House', area: 'SG Palya', college: 'Christ University',
  rent: 8000, deposit: 0, available: 1, distance: 1.2, sharing: 'Double',
  gender: 'Girls', meals: true, email: 'owner@example.com', description: ''
}

before(async () => {
  connection = await connectDatabase({ temporary: true })
  await seedRooms(connection.db)
  app = createApp(connection.db)
})
after(async () => connection?.close())

test('repeat seeding keeps 13 listings and search combines inclusively priced rooms with meals', async () => {
  const original = await connection.db.collection('rooms').findOne({ sample: 1 })
  await connection.db.collection('rooms').updateOne({ _id: original._id }, { $unset: { city: '' } })
  await seedRooms(connection.db)
  const { body } = await request(app).get('/api/rooms').expect(200)
  assert.equal(body.length, 13)
  assert.equal(body.find(room => room._id === original._id.toString()).city, 'Bengaluru')
  const filters = { ...initialFilters, search: '  CHRIST ', budget: '7500', meals: true, distance: '1.2', sharing: 'Double' }
  const matches = selectRooms(body, 'Explore', [], filters, 'Lowest rent')
  assert.deepEqual(matches.map(item => item.name), ['Olive House PG'])
  assert.equal(selectRooms(body, 'Explore', [], initialFilters, 'Lowest rent')[0].rent, 5500)
})

test('LPU aliases and vacancy filters return only nearby Phagwara listings', async () => {
  const { body } = await request(app).get('/api/rooms').expect(200)
  const search = (query, filters) => searchRooms(body, { ...initialFilters, search: query, ...filters })
  for (const query of ['LPU', 'L.P.U.', 'Lovely Professional University', 'PGs near LPU Phagwara',
    'Lovely Professional University, Phagwara, Punjab', 'LPU Punjab']) {
    const found = search(query)
    assert.equal(found.title, 'Near Lovely Professional University', query)
    assert.equal(found.beds, 6)
    assert.equal(found.open, 3)
    assert.equal(found.full, 1)
    assert.deepEqual(found.results.map(room => room.distance), [0.5, 0.9, 1.4, 2.1])
    assert.ok(found.results.every(room => room.city === 'Phagwara'))
    assert.equal(found.suggestions[0].name, 'Lovely Professional University')
  }
  assert.deepEqual(search('LPU', { availability: 'Full only' }).results.map(r => r.name), ['Amber Lane Rooms'])
  assert.deepEqual(search('vacant rooms near LPU', { distance: '1' }).results.map(r => r.name), ['Neem Court PG'])
  assert.deepEqual(search('LPU', { budget: '6000', meals: true }).results.map(r => r.name), ['Gulmohar PG'])
  assert.equal(search('LPU', { gender: 'Girls', sharing: 'Single' }).beds, 1)
})

test('city, locality and Near me searches separate Phagwara from Bengaluru', async () => {
  const { body } = await request(app).get('/api/rooms').expect(200)
  const search = query => searchRooms(body, { ...initialFilters, search: query })
  assert.equal(search('Phagwara').total, 4)
  assert.equal(search('Phagwara').related[0].name, 'Lovely Professional University')
  assert.equal(search('Law Gate').full, 1)
  assert.equal(search('PGs in Law Gate near LPU').total, 2)
  assert.equal(search('LP').suggestions[0].name, 'Lovely Professional University')
  assert.equal(search('Maheru').beds, 4)
  assert.equal(search('Gulmohar PG').related[0].name, 'Lovely Professional University')
  assert.equal(search('Bangalore').total, 9)
  assert.ok(search('Bengaluru').results.every(room => room.city === 'Bengaluru'))
  assert.equal(search('LPU Bengaluru').total, 0)
  const nearby = searchRooms(body, { ...initialFilters, distance: '1',
    origin: { latitude: 31.25492, longitude: 75.70462 } })
  assert.deepEqual(nearby.related.map(c => c.name), ['Lovely Professional University'])
  assert.equal(nearby.beds, 2)
  assert.equal(nearby.full, 1)
})

test('owners can add an LPU listing, mark it full and find it without a map pin', async () => {
  const owner = request.agent(app)
  const fields = { ...example, college: 'LPU', area: 'Maheru', city: 'Phagwara' }
  const { body: room } = await owner.post('/api/rooms').send(fields).expect(201)
  const path = '/api/rooms/' + room._id
  await seedRooms(connection.db)
  const { body } = await request(app).get('/api/rooms').expect(200)
  const listing = body.find(item => item._id === room._id)
  assert.equal(listing.city, 'Phagwara')
  assert.equal(searchRooms([listing], { ...initialFilters, search: 'Lovely Professional University' }).beds, 1)
  assert.equal(searchRooms([listing], { ...initialFilters, search: 'Bengaluru' }).total, 0)
  const { body: full } = await owner.put(path).send({ ...fields, available: 0, version: room.version }).expect(200)
  const found = searchRooms([full], { ...initialFilters, search: 'vacant rooms near LPU' })
  assert.equal(found.full, 1)
  assert.equal(found.results.length, 0)
  await owner.delete(path).send({ version: full.version }).expect(204)
})

test('campus searches combine named distances and nearby map pins without changing owner data', async () => {
  const { body } = await request(app).get('/api/rooms').expect(200)
  const search = searchRooms(body, { ...initialFilters, search: 'PGs near Christ University, Bengaluru' })
  assert.equal(search.title, 'Near Christ University')
  assert.equal(search.beds, 8)
  assert.equal(search.open, 6)
  assert.equal(search.results[0].name, 'Maple Residency')
  const crossCampus = search.results.find(room => room.name === 'Sunrise PG')
  assert.equal(crossCampus.reference, 'Christ University')
  assert.ok(crossCampus.distance > 2 && crossCampus.distance <= 3)
  assert.equal(body.find(room => room.name === 'Sunrise PG').distance, 1.1)
  const shortWalk = searchRooms(body, { ...initialFilters, search: 'christ', distance: '1' })
  assert.equal(shortWalk.beds, 3)
  assert.deepEqual(shortWalk.results.map(room => room.name), ['Maple Residency', 'Skyline PG'])
  assert.deepEqual(shortWalk.suggestions.map(item => item.field), ['college', 'name', 'name'])
})

test('area, PG, location and alias searches show the relevant colleges and vacancy counts', async () => {
  const { body } = await request(app).get('/api/rooms').expect(200)
  const search = (query, filters) => searchRooms(body, { ...initialFilters, search: query, ...filters })
  assert.equal(search('S.G. Palya').open, 2)
  assert.equal(search('MCC').title, 'Near Mount Carmel College')
  assert.equal(search("St Joseph's").title, 'Near St Joseph’s University')
  assert.equal(search('olive house').related[0].name, 'Christ University')
  assert.equal(search('unknown locality').total, 0)
  const local = search('', { origin: { latitude: 12.9344, longitude: 77.6059 }, distance: '1' })
  assert.equal(local.related[0].name, 'Christ University')
  assert.deepEqual(local.suggestions.filter(item => item.field === 'college').map(item => item.name), ['Christ University'])
  assert.equal(local.results[0].reference, 'you')
  assert.equal(local.beds, 3)
})

test('vacancy phrases show open beds and keep fully occupied properties in the summary', () => {
  const rooms = [example, { ...example, name: 'Lotus Annex', available: 0 }]
  for (const search of ['vacant rooms near Christ University', 'available PGs near Christ College',
    'Christ University PGs with vacancies', 'rooms available in SG Palya']) {
    const matches = searchRooms(rooms, { ...initialFilters, search })
    assert.deepEqual(matches.results.map(room => room.name), ['Lotus House'], search)
    assert.equal(matches.beds, 1)
    assert.equal(matches.full, 1)
  }
  const filters = { ...initialFilters, search: 'Lotus Annex vacancy' }
  const full = searchRooms(rooms, filters)
  assert.equal(full.results.length, 0)
  assert.equal(full.full, 1)
  assert.equal(searchRooms(rooms, { ...filters, availability: 'All listings' }).results[0].available, 0)
  assert.equal(searchRooms(rooms, { ...initialFilters, search: 'Christ University' }).results.length, 2)
})

test('a mapped campus remains searchable when no listing names it as the nearest college', () => {
  const room = { ...example, college: 'Jain University', location: { latitude: 12.934, longitude: 77.606 } }
  const filters = { ...initialFilters, search: 'Christ University', distance: '1' }
  const nearby = searchRooms([room], filters)
  assert.equal(nearby.title, 'Near Christ University')
  assert.equal(nearby.beds, 1)
  assert.ok(nearby.results[0].distance < 0.1)
  assert.equal(nearby.results[0].college, 'Jain University')
  assert.equal(searchRooms([{ ...room, location: null }], filters).total, 0)
  assert.equal(searchRooms([], filters).suggestions[0].detail, 'No matches within 1 km')
})

test('full listings are distinguishable from no matches, including legacy data with no map pin', () => {
  const listing = { ...example, available: 0 }
  const filters = { ...initialFilters, search: 'Lotus House' }
  const named = searchRooms([listing], filters)
  assert.equal(named.results.length, 1)
  assert.equal(named.beds, 0)
  assert.equal(named.full, 1)
  const available = searchRooms([listing], { ...filters, search: 'Christ', availability: 'Available only' })
  assert.equal(available.results.length, 0)
  assert.equal(available.total, 1)
  assert.equal(searchRooms([listing], { ...filters, availability: 'Full only' }).results.length, 1)
  const local = searchRooms([listing], { ...initialFilters, origin: { latitude: 12.93, longitude: 77.6 } })
  assert.equal(local.total, 0)
})

test('invalid payloads, malformed JSON and IDs return structured errors without writes', async () => {
  const rooms = connection.db.collection('rooms')
  const initialCount = await rooms.countDocuments()
  for (const bad of [{ rent: -1 }, { name: ' ' }, { city: '  ' }, { email: 'bad' }, { available: 1.5 }, { owner: 'forged' },
    { location: { latitude: 91, longitude: 0 } }, { location: { latitude: 10 } }]) {
    const result = await request(app).post('/api/rooms').send({ ...example, ...bad }).expect(400)
    assert.ok(result.body.error)
  }
  await request(app).post('/api/rooms').type('json').send('{').expect(400)
  await request(app).delete('/api/rooms/bad').send({ version: 1 }).expect(400)
  assert.equal(await rooms.countDocuments(), initialCount)
})

test('only the creating browser can edit and delete, and stale writes fail', async () => {
  const owner = request.agent(app)
  const visitor = request.agent(app)
  const { body: room } = await owner.post('/api/rooms').send(example).expect(201)
  const path = '/api/rooms/' + room._id
  assert.equal(room.mine, true)
  assert.equal(room.owner, undefined)
  const update = { ...example, available: 0, version: room.version }
  await visitor.put(path).send(update).expect(404)
  await visitor.delete(path).send({ version: room.version }).expect(404)
  const { body: full } = await owner.put(path).send(update).expect(200)
  await owner.put(path).send(update).expect(409)
  await owner.delete(path).send({ version: room.version }).expect(409)
  const stored = await connection.db.collection('rooms').findOne({ name: example.name })
  assert.equal(stored.available, 0)
  const { body: entries } = await visitor.get('/api/rooms').expect(200)
  assert.equal(entries.find(item => item._id === room._id).mine, false)
  assert.ok(!selectRooms(entries, 'Explore', [], initialFilters).some(item => item._id === room._id))
  assert.equal(selectRooms(entries, 'Saved', [room._id], initialFilters)[0].available, 0)
  const { body: ownEntries } = await owner.get('/api/rooms').expect(200)
  assert.equal(selectRooms(ownEntries, 'My listings', [], initialFilters).length, 1)
  await owner.delete(path).send({ version: full.version }).expect(204)
  assert.equal(await connection.db.collection('rooms').findOne({ name: example.name }), null)
})

test('two concurrent owner edits on the same version can only change a listing once', async () => {
  const owner = request.agent(app)
  const { body: room } = await owner.post('/api/rooms').send(example).expect(201)
  const path = '/api/rooms/' + room._id
  const edits = await Promise.all([0, 2].map(available =>
    owner.put(path).send({ ...example, available, version: room.version })))
  assert.deepEqual(edits.map(edit => edit.status).sort(), [200, 409])
  const winner = edits.find(edit => edit.status === 200).body
  const { body } = await owner.get('/api/rooms').expect(200)
  const stored = body.find(item => item._id === room._id)
  assert.equal(stored.available, winner.available)
  assert.equal(stored.version, room.version + 1)
  await owner.delete(path).send({ version: stored.version }).expect(204)
})

test('database failures return a usable message without connection details', async () => {
  const offline = createApp({ collection: () => ({
    find() { throw new Error('private connection details') }
  }) })
  const result = await request(offline).get('/api/rooms').expect(500)
  assert.equal(result.body.error, 'Database request failed. Please try again.')
})

test('the same browser can manage its listing after MongoDB restarts', async t => {
  const dataPath = await mkdtemp(join(tmpdir(), 'campusnest-test-'))
  t.after(() => rm(dataPath, { recursive: true, force: true }))
  const first = await connectDatabase({ dataPath })
  let created
  try {
    created = await request(createApp(first.db)).post('/api/rooms').send(example).expect(201)
  } finally {
    await first.close()
  }
  const second = await connectDatabase({ dataPath })
  try {
    const cookie = created.headers['set-cookie'][0].split(';')[0]
    const reopened = request(createApp(second.db))
    const response = await reopened.get('/api/rooms').set('Cookie', cookie).expect(200)
    assert.equal(response.body[0]._id, created.body._id)
    assert.equal(response.body[0].mine, true)
    await reopened.put('/api/rooms/' + created.body._id).set('Cookie', cookie)
      .send({ ...example, available: 0, version: created.body.version }).expect(200)
    const updated = await second.db.collection('rooms').findOne({ name: example.name })
    assert.equal(updated.available, 0)
    assert.equal(updated.version, created.body.version + 1)
  } finally {
    await second.close()
  }
})
