const examples = [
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

export async function seedRooms(db) {
  const rooms = db.collection('rooms')
  const entries = examples.map(([name, area, college, distance, rent, sharing, gender, meals], index) => {
    const sample = index + 1
    const room = {
      sample, name, area, college, distance, rent, sharing, gender, meals,
      deposit: rent * 2,
      available: sharing === 'Triple' ? 2 : 1,
      email: 'room' + sample + '@example.com',
      description: 'Furnished room with a study desk, wardrobe, Wi-Fi and laundry access.',
      updatedAt: new Date(),
      version: 1
    }
    const [latitude, longitude] = pins[index]
    return { updateOne: {
      filter: { sample },
      update: { $setOnInsert: room, $set: { location: { latitude, longitude } } },
      upsert: true
    } }
  })
  await rooms.createIndex({ sample: 1 }, { unique: true, sparse: true })
  await rooms.bulkWrite(entries)
}
