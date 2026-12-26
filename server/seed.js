const bengaluru = [
  ['Olive House PG', 'Koramangala', 'Christ University', 1.2, 7500, 'Double', 'Girls', true],
  ['Maple Residency', 'SG Palya', 'Christ University', 0.6, 11500, 'Single', 'Boys', false],
  ['Bluebell Living', 'BTM Layout', 'Christ University', 2.3, 8200, 'Double', 'Co-ed', true],
  ['Peach Tree House', 'Vasanth Nagar', 'Mount Carmel College', 0.8, 12000, 'Single', 'Girls', true],
  ['Sunrise PG', 'Jayanagar', 'Jain University', 1.1, 6000, 'Triple', 'Boys', true],
  ['Fern Student Homes', 'Koramangala', 'Christ University', 1.6, 7800, 'Double', 'Co-ed', false],
  ['Garden View Rooms', 'Shanthala Nagar', 'St Joseph’s University', 1.4, 10500, 'Single', 'Co-ed', true],
  ['Skyline PG', 'SG Palya', 'Christ University', 0.9, 6200, 'Triple', 'Boys', false],
  ['Coral Nest', 'Vasanth Nagar', 'Mount Carmel College', 1.3, 8500, 'Double', 'Girls', true]
]

// Illustrative coordinates for the fictional properties, in sample ID order.
const pins = [
  [12.9355, 77.6165], [12.9319, 77.6015], [12.9151, 77.6106],
  [12.9937, 77.5916], [12.9225, 77.5875], [12.942, 77.6186],
  [12.9708, 77.6079], [12.9282, 77.6018], [13.0035, 77.5898]
]

// Illustrative rooms around LPU, including a full PG so vacancy filters can be tried.
const phagwara = [
  { sample: 10, name: 'Neem Court PG', area: 'Law Gate', distance: 0.5,
    rent: 6500, sharing: 'Double', gender: 'Girls', meals: true, available: 2,
    location: { latitude: 31.2592, longitude: 75.7031 } },
  { sample: 11, name: 'Amber Lane Rooms', area: 'Law Gate', distance: 0.9,
    rent: 9000, sharing: 'Single', gender: 'Co-ed', meals: false, available: 0,
    location: { latitude: 31.2626, longitude: 75.7018 } },
  { sample: 12, name: 'Gulmohar PG', area: 'Maheru', distance: 1.4,
    rent: 5500, sharing: 'Triple', gender: 'Boys', meals: true, available: 3,
    location: { latitude: 31.2664, longitude: 75.6985 } },
  { sample: 13, name: 'Canal View House', area: 'Maheru', distance: 2.1,
    rent: 8000, sharing: 'Single', gender: 'Girls', meals: false, available: 1,
    location: { latitude: 31.2726, longitude: 75.6968 } }
]

export async function seedRooms(db) {
  const rooms = db.collection('rooms')
  const examples = bengaluru.map(([name, area, college, distance, rent, sharing, gender, meals], index) => {
    const [latitude, longitude] = pins[index]
    return {
      sample: index + 1, name, area, college, distance, rent, sharing, gender, meals,
      city: 'Bengaluru', location: { latitude, longitude },
      available: sharing === 'Triple' ? 2 : 1
    }
  })
  for (const room of phagwara) {
    examples.push({ ...room, city: 'Phagwara', college: 'Lovely Professional University' })
  }

  const entries = examples.map(({ sample, city, location, ...fields }) => {
    const room = {
      ...fields, sample, deposit: fields.rent * 2,
      email: 'room' + sample + '@example.com',
      description: 'Furnished room with a study desk, wardrobe, Wi-Fi and laundry access.',
      updatedAt: new Date(),
      version: 1
    }
    return { updateOne: {
      filter: { sample },
      update: { $setOnInsert: room, $set: { city, location } },
      upsert: true
    } }
  })
  await rooms.createIndex({ sample: 1 }, { unique: true, sparse: true })
  await rooms.bulkWrite(entries)
}
