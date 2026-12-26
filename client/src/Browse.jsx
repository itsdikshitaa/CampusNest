import React from 'react'
import { ArrowUpDown, BedDouble, ChevronDown, Heart, IndianRupee, MapPin, UsersRound, Utensils, Footprints, GraduationCap, DoorOpen, ExternalLink } from 'lucide-react'
import { genders, sharingTypes, money, homeFilters } from './rooms.js'
import LocationSearch from './LocationSearch.jsx'
import { formatKm, roomCity } from './search.js'

function Choice({ icon: Icon, label, value, options, onChange, display = String, fallback = label }) {
  return <label className={'choice' + (value ? ' selected' : '')}>
    <Icon size={17} />{value ? display(value) : fallback}<ChevronDown size={15} />
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      {fallback && <option value="">{fallback}</option>}
      {options.map(option => <option key={option} value={option}>{display(option)}</option>)}
    </select>
  </label>
}

export function SearchPanel({ filters, setFilters, discovery, refresh, onLocation }) {
  const set = key => value => setFilters(current => ({ ...current, [key]: value }))
  return <>
    <LocationSearch filters={filters} setFilters={setFilters} discovery={discovery} refresh={refresh}
      onLocation={onLocation} />
    <section aria-label="Filter rooms" className="filters">
      <Choice icon={IndianRupee} label="Budget" options={[6000, 8000, 10000, 12000, 15000, 20000]}
        value={filters.budget} onChange={set('budget')} display={n => 'Up to ' + money(Number(n))} />
      <Choice icon={BedDouble} label="Room type" options={sharingTypes} value={filters.sharing} onChange={set('sharing')} />
      <Choice icon={UsersRound} label="Gender" options={genders} value={filters.gender} onChange={set('gender')} />
      <Choice icon={Footprints} label="Distance" options={[1, 2, 3, 5, 10]}
        fallback={filters.origin ? null : 'Any distance'}
        value={filters.origin ? discovery.radius : filters.distance} onChange={set('distance')} display={n => 'Within ' + n + ' km'} />
      <Choice icon={DoorOpen} label="Availability" options={['Available only', 'All listings', 'Full only']}
        fallback={null} value={discovery.availability} onChange={set('availability')} />
      <button className={'choice' + (filters.meals ? ' selected' : '')} aria-pressed={filters.meals}
        onClick={() => set('meals')(!filters.meals)}><Utensils size={16} /> Meals included</button>
      {Object.values(filters).some(Boolean) && <button className="clear" onClick={() => setFilters(homeFilters)}>Clear filters</button>}
    </section>
  </>
}

export function Sort({ value, onChange, nearby }) {
  const options = ['Recommended', 'Lowest rent', 'Highest rent', 'Nearest campus', 'Most beds']
  const selected = nearby && value === 'Nearest campus' ? 'Recommended' : value
  const display = item => nearby && item === 'Recommended' ? 'Nearest first' : item
  return <label className="sort"><ArrowUpDown size={16} />{display(selected)}<ChevronDown size={15} />
    <select aria-label="Sort rooms" value={selected} onChange={event => onChange(event.target.value)}>
      {options.filter(item => !nearby || item !== 'Nearest campus')
        .map(item => <option key={item} value={item}>{display(item)}</option>)}
    </select>
  </label>
}

export function RoomPhoto({ room }) {
  return <div className="photo">
    {room.image && <img src={room.image} alt={'Sample room for ' + room.name} />}
  </div>
}

export function RoomInfo({ room, distance }) {
  const place = [room.area, roomCity(room)].filter(Boolean).join(', ')
  return <div className="info">
    <div className="title-row">
      <h3>{room.name}</h3>
      {room.rent != null && <strong>{room.rentStarting && 'From '}{money(room.rent)}<small> /mo</small></strong>}
    </div>
    <p><MapPin size={15} />{place}{distance != null && <><span>·</span>{formatKm(distance)} from you</>}</p>
    {(room.sharing || room.meals != null || room.capacity != null) && <div className="features">
      {room.sharing && <span><BedDouble size={16} /> {room.sharing}{room.sharing === 'Single' ? ' room' : ' sharing'}</span>}
      {room.meals != null && <span><Utensils size={15} />{room.meals ? 'Meals included' : 'No meals'}</span>}
      {room.capacity != null && <span>{room.capacity} total beds listed</span>}
    </div>}
  </div>
}

export function RoomCard({ room, distance, saved, toggle, open }) {
  return <article>
    <div className="card-image">
      <RoomPhoto room={room} />
    </div>
    <RoomInfo room={room} distance={distance} />
    <button className="open-card" aria-label={'View ' + room.name} onClick={open} />
    <button className="heart" aria-label={(saved ? 'Unsave ' : 'Save ') + room.name} aria-pressed={saved} onClick={toggle}>
      <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
    </button>
  </article>
}

export function Details({ room, distance, saved, toggle, edit }) {
  const mapQuery = [room.name, room.address || room.area, roomCity(room)].filter(Boolean).join(', ')
  const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapQuery)
  const details = [
    room.rent != null && ['Monthly rent', `${room.rentStarting ? 'From ' : ''}${money(room.rent)} ${room.rentBasis === 'per month' ? 'per month' : 'per bed/month'}`],
    room.deposit != null && ['Deposit', money(room.deposit)],
    room.sharing && ['Room type', room.sharing],
    room.gender && ['Suitable for', room.gender],
    room.meals != null && ['Meals', room.meals ? 'Included' : 'Not included'],
    room.available != null && ['Available beds', room.available || 'Full'],
    room.capacity != null && ['Total beds', room.capacity]
  ].filter(Boolean)
  return <>
    <RoomPhoto room={room} />
    <div className="panel details">
      <h2 id="dialog-title">{room.name}</h2>
      <p><GraduationCap size={18} /> {[room.area, roomCity(room)].filter(Boolean).join(', ')}{distance != null && ' · ' + formatKm(distance) + ' from you'}</p>
      {room.address && <p>{room.address}</p>}
      {details.length > 0 && <dl>{details.map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      {room.description && <p>{room.description}</p>}
      {room.recordType === 'directory' ? <>
        <div className="source-links">
          <a href={mapUrl} target="_blank" rel="noreferrer"><MapPin size={16} /> Open area in Google Maps</a>
          {room.sources?.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
            <ExternalLink size={15} /> Source: {source.name}
          </a>)}
        </div>
      </> : room.email && <><p>Contact the owner</p><a href={'mailto:' + room.email}>{room.email}</a></>}
      <div className="actions">
        <button onClick={toggle}><Heart size={18} fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved' : 'Save room'}</button>
        {room.mine && <button className="primary" onClick={edit}>Edit listing</button>}
      </div>
    </div>
  </>
}
