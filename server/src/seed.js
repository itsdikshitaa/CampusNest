import { randomUUID } from 'node:crypto'
import { Bed, Property, Room } from './models/index.js'
import { bengaluru, phagwaraListings } from '../seed.js'

const slug = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)

const pin = (latitude, longitude) => ({ type: 'Point', coordinates: [longitude, latitude] })
const samplePhotos = index => [{
  url: `/images/room-${index % 13 + 1}.webp`,
  alt: 'Illustrative student room photo; not this property',
  position: 0
}]

const lpuSamples = [
  { name: 'Green Valley Study House', locality: 'Green Valley', genderPolicy: 'women', base: 7800, amenities: ['Wi-Fi', 'Study desk', 'Meals', 'Laundry'], rentBasis: 'per bed / month' },
  { name: 'Law Gate Student Rooms', locality: 'Law Gate', genderPolicy: 'men', base: 6800, amenities: ['Wi-Fi', 'Study desk', 'Power backup'], rentBasis: 'per bed / month' },
  { name: 'Maheru Courtyard PG', locality: 'Maheru', genderPolicy: 'co-ed', base: 9200, amenities: ['Wi-Fi', 'Housekeeping', 'Common kitchen'], rentBasis: 'per bed / month' },
  { name: 'University View Living', locality: 'University View', genderPolicy: 'women', base: 8400, amenities: ['Wi-Fi', 'Study desk', 'Air conditioning'], rentBasis: 'per bed / month' },
  { name: 'Simar Enclave Student Stay', locality: 'Simar Enclave', genderPolicy: 'co-ed', base: 7200, amenities: ['Wi-Fi', 'Meals', 'Water purifier'], rentBasis: 'per bed / month' },
  { name: 'LPU North Campus House', locality: 'Hardaspur Road', genderPolicy: 'men', base: 6300, amenities: ['Wi-Fi', 'Study desk', 'Parking'], rentBasis: 'per bed / month' }
]

const sampleCoordinates = [
  [31.2589, 75.6998], [31.2581, 75.7027], [31.261, 75.7041],
  [31.2604, 75.6983], [31.2565, 75.7007], [31.263, 75.702]
]

async function seedProperty(data, roomDefinitions = []) {
  const insertData = { ...data }
  const mutableFields = {}
  if (data.isDirectory) {
    for (const field of ['description', 'address', 'locality', 'sources', 'sourceCheckedAt', 'photos', 'isActive', 'advertisedRent', 'advertisedRentIsStartingAt', 'rentBasis']) {
      mutableFields[field] = data[field]
      delete insertData[field]
    }
    if (data.location) {
      mutableFields.location = data.location
      delete insertData.location
    }
  }
  if (data.isDemo && data.rentBasis) delete insertData.rentBasis
  if (data.isDemo && data.rentBasis) mutableFields.rentBasis = data.rentBasis
  const propertyUpdate = { $setOnInsert: insertData }
  if (Object.keys(mutableFields).length) propertyUpdate.$set = mutableFields
  const property = await Property.findOneAndUpdate(
    { slug: data.slug },
    propertyUpdate,
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  )
  for (const [index, definition] of roomDefinitions.entries()) {
    const room = await Room.findOneAndUpdate(
      { property: property._id, name: definition.name },
      { $setOnInsert: { ...definition, property: property._id } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    )
    for (let bedIndex = 0; bedIndex < definition.capacity; bedIndex++) {
      await Bed.updateOne(
        { room: room._id, label: `Bed ${bedIndex + 1}` },
        { $setOnInsert: { room: room._id, label: `Bed ${bedIndex + 1}`, status: bedIndex === definition.capacity - 1 && index === 0 ? 'occupied' : 'available' } },
        { upsert: true }
      )
    }
  }
  return property
}

export async function seedMarketplace() {
  for (const [index, listing] of phagwaraListings.entries()) {
    const normalizedGender = listing.gender === 'Girls' ? 'women' : listing.gender === 'Boys' ? 'men' : 'co-ed'
    const sourceRent = Number.isFinite(listing.rent) ? listing.rent : undefined
    const data = {
      name: listing.name,
      slug: `${slug(listing.name)}-phagwara`,
      description: `Public directory reference near ${listing.area}, Phagwara. Contact the linked source to confirm current pricing, room options and availability.`,
      address: listing.address,
      locality: listing.area,
      city: 'Phagwara', state: 'Punjab', campus: 'Lovely Professional University',
      location: listing.latitude != null && listing.longitude != null ? pin(listing.latitude, listing.longitude) : undefined,
      genderPolicy: normalizedGender, amenities: [], photos: samplePhotos(index + 10), houseRules: [],
      sources: listing.sources || [], sourceCheckedAt: '2026-12-27',
      advertisedRent: sourceRent ?? null,
      advertisedRentIsStartingAt: Boolean(sourceRent != null && listing.rentStarting),
      rentBasis: sourceRent ? (listing.rentBasis === 'per bed' ? 'per bed / month' : listing.rentBasis === 'per room' ? 'per room / month' : 'per month') : null,
      isDirectory: true, isDemo: false,
      isActive: listing.isActive !== false && listing.latitude != null && listing.longitude != null,
      approvalStatus: 'approved', featured: false
    }
    await seedProperty(data)
  }

  for (const [index, item] of lpuSamples.entries()) {
    const [latitude, longitude] = sampleCoordinates[index]
    const doubleRent = item.base
    await seedProperty({
      name: item.name, slug: `${slug(item.name)}-phagwara`,
      description: 'Sample listing with a study space, practical facilities and flexible room options near Lovely Professional University.',
      address: `${item.locality}, near Lovely Professional University, Phagwara, Punjab`,
      locality: item.locality, city: 'Phagwara', state: 'Punjab', campus: 'Lovely Professional University',
      location: pin(latitude, longitude), genderPolicy: item.genderPolicy, amenities: item.amenities,
      photos: samplePhotos(index + 3), houseRules: ['Keep shared areas tidy', 'Quiet hours after 10:30 pm'],
      isDirectory: false, isDemo: true, isActive: true, approvalStatus: 'approved', featured: true,
      petsAllowed: item.amenities.includes('Pet friendly'), studyFriendly: item.amenities.includes('Study desk')
    }, [
      { name: 'Double sharing', type: 'double', capacity: 2, rent: doubleRent, deposit: doubleRent * 2, electricity: { billing: 'metered', amount: 0 }, addOnCharges: [{ name: 'Laundry', amount: 500, frequency: 'monthly' }], amenities: ['Study desk', 'Wardrobe'] },
      { name: 'Private room', type: 'private', capacity: 1, rent: doubleRent + 3200, deposit: (doubleRent + 3200) * 2, electricity: { billing: 'included', amount: 0 }, addOnCharges: [], amenities: ['Study desk', 'Wardrobe', 'Attached bath'] }
    ])
  }

  const bengaluruPins = [
    [12.9355, 77.6165], [12.9319, 77.6015], [12.9151, 77.6106], [12.9937, 77.5916],
    [12.9225, 77.5875], [12.942, 77.6186], [12.9708, 77.6079], [12.9282, 77.6018], [13.0035, 77.5898]
  ]
  for (const [index, [name, locality, campus, distance, rent, type, gender, meals]] of bengaluru.entries()) {
    const [latitude, longitude] = bengaluruPins[index]
    const genderPolicy = gender === 'Girls' ? 'women' : gender === 'Boys' ? 'men' : 'co-ed'
    const roomType = type === 'Single' ? 'private' : type.toLowerCase()
    await seedProperty({
      name, slug: `${slug(name)}-bengaluru`,
      description: `Sample student PG in ${locality}, Bengaluru, near ${campus}. Photos and availability are illustrative demo content.`,
      address: `${locality}, Bengaluru, Karnataka`, locality, city: 'Bengaluru', state: 'Karnataka', campus,
      location: pin(latitude, longitude), genderPolicy,
      amenities: ['Wi-Fi', ...(meals ? ['Meals'] : []), 'Study desk'], photos: samplePhotos(index),
      houseRules: ['Keep shared areas tidy'], isDirectory: false, isDemo: true,
      isActive: true, approvalStatus: 'approved', featured: false, studyFriendly: true
    }, [{ name: `${type} sharing`, type: roomType, capacity: type === 'Triple' ? 3 : type === 'Double' ? 2 : 1,
      rent, deposit: rent * 2, electricity: { billing: 'metered', amount: 0 },
      addOnCharges: meals ? [] : [{ name: 'Meals option', amount: 1800, frequency: 'monthly' }], amenities: ['Study desk'] }])
  }
}
