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

// Directory names and neighborhood addresses checked against public pages on 2026-12-27.
// Prices and vacancies stay null when sources do not publish them. Coordinates below are sample pins.
const phagwaraListings = [
  {
    name: 'Sardar Apartments', area: 'Simar Enclave, Meheru',
    address: 'D-11, Simar Enclave, Meheru, Phagwara 144402',
    sources: [
      { name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Sardar-Apartments-Near-Lpu-Meheru-Near-Lovely-Professional-University-Near-Lpu-Law-Gate-Simar-Enclave-Meheru/9999P1824-1824-190221162551-I7G2_BZDET' },
      { name: 'Sardar Apartments directory profile', url: 'https://sardar-apartments-pg.localo.site/' }
    ]
  },
  {
    name: 'Five 50 Apartments', area: 'Green Valley',
    address: '77, Green Valley, near LPU Law Gate, Phagwara 144401',
    sources: [
      { name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Five-50-Apartments-Near-Lovely-Professional-University-Near-Lpu-Law-Gate-Phagwara-Sharki/9999P1824-1824-191117191507-P9I6_BZDET' },
      { name: 'CampusAdda', url: 'https://campus-adda.com/services/five-fifty-apartments' }
    ]
  },
  {
    name: 'PG near LPU Five50 Apartments', area: 'Green Valley',
    address: 'Green Valley, near Lovely Professional University, Phagwara',
    rent: 12000, rentStarting: true, rentBasis: 'per bed', deposit: 12000, capacity: 18,
    sources: [{ name: 'Magicbricks', url: 'https://www.magicbricks.com/propertyDetail/pg-near-lpu-five50-apartments-kukar-pind-in-jalandhar%26pgid%3D4d42333533333635677261646532' }]
  },
  {
    name: 'Sohal PG', area: 'University View Phase 3, Satnampura',
    address: 'Plot 545, near Law Gate, University View Phase 3, Satnampura, Phagwara 144402',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Sohal-Pg-Near-Law-Gate-Satnampura/9999P1824-1824-190128182728-L4I4_BZDET' }]
  },
  {
    name: 'Jagan Stay', area: 'Law Gate, Phagwara Sharki',
    address: 'Law Gate, Phagwara Sharki, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Jagan-Stay-Near-Lovely-Professional-University-Phagwara-Sharki/9999P1824-1824-200803152006-Z6N3_BZDET' }]
  },
  {
    name: 'Sharma PG', area: 'Law Gate Road, Meheru',
    address: 'Law Gate Road, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Sharma-Pg-Near-Lpu-Law-Gate-Meheru/9999P1824-1824-190207131932-L6Y7_BZDET' }]
  },
  {
    name: 'Saanjh PG', area: 'Law Gate Road, Meheru',
    address: 'Saanjh Apartment, Law Gate Road, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Saanjh-Pg-Near-Lpu-Law-Gate-Meheru/9999P1824-1824-190213105553-I6D3_BZDET' }]
  },
  {
    name: 'Hari Om PG', area: 'Law Gate Road, Meheru',
    address: 'Law Gate Road, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Hari-Om-Pg-Near-Lpu-Law-Gate-Meheru/9999P1824-1824-190212103613-Z5H1_BZDET' }]
  },
  {
    name: 'Shree Balaji Haveli PG Boys and Girls', area: 'University View, Meheru',
    address: 'University View, near Gulmohar Heights, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Shree-Balaji-Haveli-Pg-Boys-And-Girls-Near-Narayan-Property-Meheru/9999P1824-1824-200707222026-B4T8_BZDET' }]
  },
  {
    name: 'Aanjanay PG', area: 'Law Gate, Satnampura',
    address: 'Near Law Gate, Satnampura, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Aanjanay-Pg-Near-Law-Gate-Lpu-Satnampura/9999P1822-1822-180703124513-B8M9_BZDET' }]
  },
  {
    name: 'Love House', area: 'Simar Enclave, Meheru',
    address: 'Near Law Gate, Simar Enclave, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Love-House-Near-Law-Gatesimar-Enclave-Meheru/9999P1824-1824-190125181647-S6Z8_BZDET' }]
  },
  {
    name: 'Royal View PG', area: 'Near Law Gate, Phagwara Sharki',
    address: 'Near Law Gate, Phagwara Sharki, Phagwara 144401',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Royal-View-PG-Near-Law-Gate-Phagwara-Sharki/9999P1824-1824-190129160210-W1P6_BZDET' }]
  },
  {
    name: 'New Touch PG', area: 'Near LPU College, Phagwara Sharki',
    address: 'Near LPU College, Phagwara Sharki, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/New-Touch-Pg-Near-Lpu-College-Phagwara-Sharki/9999P1824-1824-171104115711-W5N9_BZDET' }]
  },
  {
    name: 'Aanjanay Guest House', area: 'Guru Hargobind Nagar',
    address: 'Guru Hargobind Nagar, Phagwara, near Lovely Professional University',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Aanjanay-Guest-House-Near-Lovely-Professional-University-Guru-Hargobind-Nagar/9999P1824-1824-181120122924-Q7I2_BZDET' }]
  },
  {
    name: 'Royal Imperio', area: 'University View Estate, Meheru',
    address: 'University View Estate, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Royal-Imperio-Walia-Construction-Meheru/9999P1824-1824-220112161519-T3L5_BZDET' }]
  },
  {
    name: 'UV Paying Guest', area: 'Hardashpur Road, Phagwara Sharki',
    address: 'Near LPU Hardashpur Ground, Hardashpur Road, Phagwara Sharki',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Uv-Paying-Guest-Near-Lpu-Hardashpur-Ground-Phagwara-Sharki/9999P1824-1824-190121185620-C5M7_BZDET' }]
  },
  {
    name: '3 Star PG', area: 'Law Gate Road, Meheru',
    address: 'Law Gate Road, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/3-Star-Pg-Near-Lpu-Law-Gate-Meheru/9999P1824-1824-190211194705-V9F5_BZDET' }]
  },
  {
    name: 'Divjot Paying Guest', area: 'Simar Enclave, Meheru',
    address: 'Simar Enclave, Law Gate Road, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Divjot-Paying-Guest-Near-Near-Lovey-Meheru/9999P1822-1822-180705180207-N9F8_BZDET' }]
  },
  {
    name: 'Green Field Apartment', area: 'Noor Enclave, Chehru',
    address: 'Near Lovely Professional University and Noor Enclave, Chehru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Green-Field-Apartment-Near-Lovely-Professional-University-Noor-Enclave-Chehru/9999P1822-1822-180622153708-W8B2_BZDET' }]
  },
  {
    name: 'Phagwara PG', area: 'Bhupindera Estate, Phagwara Sharki',
    address: 'House 25, near Sant Sawami Das Public School, Bhupindera Estate, Phagwara 144401',
    gender: 'Girls',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Phagwara-PG-Sant-Sawami-Das-Publice-School-Phagwara-Sharki/9999P1824-1824-220907112359-E4V8_BZDET' }]
  },
  {
    name: 'HD Rooms', area: 'Law Gate, Phagwara Sharki',
    address: 'Near Law Gate, Phagwara Sharki, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Hd-Rooms-Near-Law-Gate-Phagwara-Sharki/9999P1824-1824-190206105050-L4F3_BZDET' }]
  },
  {
    name: 'International PG', area: 'Law Gate Road, Meheru',
    address: 'Near LPU Law Gate, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/International-Pg-Near-Lpu-Law-Gate-Meheru/9999P1824-1824-190215185558-G9R3_BZDET' }]
  },
  {
    name: 'A 1 Apartment', area: 'Near Social Point, Meheru',
    address: 'Near Social Point, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/A-1-Apartment-Near-Social-Point-Meheru/9999P1824-1824-190208173936-Q1M2_BZDET' }]
  },
  {
    name: 'Addiction Villa', area: 'Near Law Gate, Meheru',
    address: 'Near LPU, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Addiction-Villa-Near-Lpu-Meheru/9999P1824-1824-190128094101-Z3G3_BZDET' }]
  },
  {
    name: 'Shiv PG', area: 'Meheru',
    address: 'Near LPU, Meheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Phagwara/Shiv-Pg-Near-Lpu-Meheru/9999P1824-1824-190128152216-W6X2_BZDET' }]
  },
  {
    name: 'Aaryan PG & Guest House', area: 'University View Avenue, Maheru',
    address: 'Opposite Punjab National Bank, University View Avenue, Maheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Kapurthala/AARYAN-PG-GUEST-HOUSE-Opposite-Punjab-National-Bank-Meheru-Lovely-Professional-University-Maheru/9999P1822-1822-251209120533-V6H2_BZDET' }]
  },
  {
    name: 'Royal PG', area: 'Chiheru',
    address: 'Near LPU, Chiheru, Phagwara',
    sources: [{ name: 'Justdial', url: 'https://www.justdial.com/Kapurthala/Royal-PG-Near-Lpu-Chiheru/9999P1822-1822-221122175629-R5W2_BZDET' }]
  },
  {
    name: 'Gulati PG', area: 'Law Gate Road, near Addiction Gym',
    address: '7M3X+R62, Law Gate Road, near Addiction Gym, LPU, Phagwara 144411',
    sources: [{ name: 'BharatiBiz', url: 'https://www.bharatibiz.com/en/gulati-pg-095019-09482' }]
  },
  {
    name: 'JBS Tower', area: 'Maheru, near Law Gate',
    address: 'Maheru, Phagwara, near LPU Law Gate',
    rent: 13000, rentStarting: true, rentBasis: 'per bed', deposit: 10000, capacity: 26,
    sources: [{ name: 'Magicbricks', url: 'https://www.magicbricks.com/propertyDetail/jbs-tower-pg-maheru-in-phagwara%26pgid%3D4d42343236363633677261646532' }]
  },
  {
    name: 'Maruti Apartments', area: 'Maheru',
    address: 'Maheru, Phagwara, near Lovely Professional University',
    rent: 12000, rentBasis: 'per month', sharing: 'Single', gender: 'Co-ed',
    sources: [{ name: 'Magicbricks', url: 'https://www.magicbricks.com/pg-single-room-in-maheru-phagwara-pppfr' }]
  },
  {
    name: 'Siddhay Appartments PG and Hostel', area: 'LPU Law Gate, Maheru',
    address: 'LPU Electricity Tower, LPU Law Gate, Maheru, Phagwara 144411',
    rent: 9999, rentStarting: true, rentBasis: 'per month',
    sources: [
      { name: 'MakeMyTrip', url: 'https://www.makemytrip.com/hotels/siddhay_appartments_pg_and_hostel-details-phagwara.html' },
      { name: 'Goibibo', url: 'https://www.goibibo.com/hotels/siddhay-appartments-pg-and-hostel-hotel-in-phagwara-4320819769845252885/' }
    ]
  },
  {
    name: 'The Grand Sardar PG', area: 'Green Valley, Maheru',
    address: 'Near Green Valley, Maheru, Phagwara',
    rent: 12000, rentStarting: true, rentBasis: 'per bed', deposit: 10000, capacity: 16,
    sources: [{ name: 'Magicbricks', url: 'https://www.magicbricks.com/propertyDetail/the-grand-sardar-pg-maheru-in-phagwara%26pgid%3D4d42343438373339677261646532' }]
  },
  {
    name: 'Grace Residency', area: 'University New Estate Colony, Maheru Road',
    address: 'E1, University New Estate Colony, Maheru Road, Phagwara 144411',
    sources: [{ name: 'Grace Residency', url: 'https://www.graceresidency.org/' }]
  }
]

const sourceCheckedAt = '2026-12-27'

function samplePhagwaraPin(index) {
  const column = index % 6
  const row = Math.floor(index / 6)
  return {
    latitude: 31.2587 + row * 0.0011 + (column % 2) * 0.00015,
    longitude: 75.6991 + column * 0.0011
  }
}

export async function seedRooms(db) {
  const rooms = db.collection('rooms')
  const examples = phagwaraListings.map((listing, index) => ({
    recordType: 'directory', sample: index + 1, demoImage: 10 + index % 4, city: 'Phagwara',
    college: 'Lovely Professional University', distance: null, location: samplePhagwaraPin(index),
    rent: null, deposit: null, sharing: null, gender: null, meals: null, available: null,
    email: null, description: null,
    sourceCheckedAt, ...listing
  }))

  examples.push(...bengaluru.map(([name, area, college, distance, rent, sharing, gender, meals], index) => ({
    recordType: 'demo', sample: phagwaraListings.length + index + 1, demoImage: index + 1,
    name, area, college, distance,
    rent, deposit: rent * 2, sharing, gender, meals,
    city: 'Bengaluru', location: [
      [12.9355, 77.6165], [12.9319, 77.6015], [12.9151, 77.6106],
      [12.9937, 77.5916], [12.9225, 77.5875], [12.942, 77.6186],
      [12.9708, 77.6079], [12.9282, 77.6018], [13.0035, 77.5898]
    ].map(([latitude, longitude]) => ({ latitude, longitude }))[index],
    available: sharing === 'Triple' ? 2 : 1,
    email: 'room' + (index + 1) + '@example.com',
    description: 'Furnished room with a study desk, wardrobe, Wi-Fi and laundry access.'
  })))

  const entries = examples.map(room => ({ updateOne: {
    filter: { sample: room.sample },
    update: { $set: { ...room, updatedAt: new Date(), version: 1 } },
    upsert: true
  } }))
  await rooms.createIndex({ sample: 1 }, { unique: true, sparse: true })
  await rooms.bulkWrite(entries)
}
