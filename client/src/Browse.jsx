import React from 'react'
import { ArrowUpDown, BedDouble, ChevronDown, Heart, ImageIcon, IndianRupee, MapPin, UsersRound, Utensils, Footprints, GraduationCap, DoorOpen } from 'lucide-react'
import { genders, sharingTypes, money, initialFilters } from './rooms.js'
import LocationSearch from './LocationSearch.jsx'
import { campusForName, formatKm, roomCity, vacancyText } from './search.js'

function Choice({ icon: Icon, label, value, options, onChange, display = String, fallback = label }) {
  return <label className={'choice' + (value ? ' selected' : '')}>
    <Icon size={17} />{value ? display(value) : fallback}<ChevronDown size={15} />
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      {fallback && <option value="">{fallback}</option>}
      {options.map(option => <option key={option} value={option}>{display(option)}</option>)}
    </select>
  </label>
}

export function SearchPanel({ filters, setFilters, discovery, refresh }) {
  const set = key => value => setFilters(current => ({ ...current, [key]: value }))
  return <>
    <LocationSearch filters={filters} setFilters={setFilters} discovery={discovery} refresh={refresh} />
    <section aria-label="Filter rooms" className="filters">
      <Choice icon={IndianRupee} label="Budget" options={[6000, 8000, 10000, 12000, 15000, 20000]}
        value={filters.budget} onChange={set('budget')} display={n => 'Up to ' + money(Number(n))} />
      <Choice icon={BedDouble} label="Room type" options={sharingTypes} value={filters.sharing} onChange={set('sharing')} />
      <Choice icon={UsersRound} label="Gender" options={genders} value={filters.gender} onChange={set('gender')} />
      <Choice icon={Footprints} label="Distance" options={[1, 2, 3, 5, 10]}
        fallback={discovery.nearby ? null : 'Distance'}
        value={discovery.nearby ? discovery.radius : filters.distance} onChange={set('distance')} display={n => 'Within ' + n + ' km'} />
      <Choice icon={DoorOpen} label="Availability" options={['Available only', 'All listings', 'Full only']}
        fallback={null} value={discovery.availability} onChange={set('availability')} />
      <button className={'choice' + (filters.meals ? ' selected' : '')} aria-pressed={filters.meals}
        onClick={() => set('meals')(!filters.meals)}><Utensils size={16} /> Meals included</button>
      {Object.values(filters).some(Boolean) && <button className="clear" onClick={() => setFilters(initialFilters)}>Clear all</button>}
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
    {room.image ? <img src={room.image} alt={room.name + ' room'} /> : <><ImageIcon />No photo yet</>}
  </div>
}

export function RoomInfo({ room }) {
  const campus = room.reference || room.college
  return <div className="info">
    <div className="title-row">
      <h3>{room.name}</h3>
      <strong>{money(room.rent)}<small> /mo</small></strong>
    </div>
    <p><MapPin size={15} />{[room.area, roomCity(room)].filter(Boolean).join(', ')}
      <span>·</span>{formatKm(room.distance)} from {campusForName(campus)?.shortName || campus}</p>
    <div className="features">
      <span><BedDouble size={16} /> {room.sharing}{room.sharing === 'Single' ? ' room' : ' sharing'}</span>
      <span><Utensils size={15} />{room.meals ? 'Meals included' : 'No meals'}</span>
    </div>
  </div>
}

export function RoomCard({ room, saved, toggle, open }) {
  return <article>
    <div className="card-image">
      <RoomPhoto room={room} />
      <span className="badge">{room.gender}{room.sample ? ' · Demo' : ''}</span>
      <span className={'vacancy' + (room.available ? '' : ' full')}>{vacancyText(room.available)}</span>
    </div>
    <RoomInfo room={room} />
    <button className="open-card" aria-label={'View ' + room.name} onClick={open} />
    <button className="heart" aria-label={(saved ? 'Unsave ' : 'Save ') + room.name} aria-pressed={saved} onClick={toggle}>
      <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
    </button>
  </article>
}

export function Details({ room, match, saved, toggle, edit }) {
  return <>
    <RoomPhoto room={room} />
    <div className="panel details">
      <h2 id="dialog-title">{room.name}</h2>
      <p><GraduationCap size={18} /> {[room.area, roomCity(room)].filter(Boolean).join(', ')} · {room.distance} km from {room.college}</p>
      {match?.reference && match.reference !== room.college &&
        <p>{formatKm(match.distance)} from {match.reference} in a straight line</p>}
      <dl>
        <div><dt>Monthly rent</dt><dd>{money(room.rent)} per bed</dd></div>
        <div><dt>Deposit</dt><dd>{money(room.deposit)}</dd></div>
        <div><dt>Room type</dt><dd>{room.sharing} · {room.gender}</dd></div>
        <div><dt>Meals</dt><dd>{room.meals ? 'Included' : 'Not included'}</dd></div>
        <div><dt>Available beds</dt><dd>{room.available || 'Full'}</dd></div>
        <div><dt>Last updated</dt><dd>{new Date(room.updatedAt).toLocaleDateString('en-IN')}</dd></div>
      </dl>
      <p>{room.description}</p>
      {room.sample
        ? <p>Fictional demo listing. Rent, distance and vacancies are examples.</p>
        : <><p>Contact the owner</p><a href={'mailto:' + room.email}>{room.email}</a></>}
      <div className="actions">
        <button onClick={toggle}><Heart size={18} fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved' : 'Save room'}</button>
        {room.mine && <button className="primary" onClick={edit}>Edit listing</button>}
      </div>
    </div>
  </>
}
