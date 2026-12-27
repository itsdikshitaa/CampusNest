import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, BedDouble, Heart, MapPin, ShieldCheck, UsersRound } from 'lucide-react'
import { formatDistance, formatMoney, haversineKm } from '../lib/format.js'

export default function PropertyCard({ property, saved = false, compare = false, onSave, onCompare, origin }) {
  const [imageLoaded, setImageLoaded] = useState(false)
  const image = property.photos?.[0]?.url || '/images/room-10.webp'
  const price = property.startingRent ?? property.advertisedRent
  const distance = origin && property.latitude != null && property.longitude != null
    ? haversineKm(origin.latitude, origin.longitude, property.latitude, property.longitude) : null
  return <article className="property-card">
    <Link className="property-photo-link" to={`/property/${property.slug}`} aria-label={`View ${property.name}`}>
      <div className={'property-photo' + (imageLoaded ? ' loaded' : '')}>
        <img src={image} alt={property.photos?.[0]?.alt || `Sample room at ${property.name}`} loading="lazy" onLoad={() => setImageLoaded(true)} />
      </div>
    </Link>
    <div className="photo-tags">
      {property.isVerified && <span className="tag tag-verified"><ShieldCheck size={12} />Verified</span>}
      {property.isDemo && <span className="tag tag-demo">Sample listing</span>}
      {property.isDirectory && <span className="tag tag-directory">Directory · sample photo</span>}
      {property.availableBeds > 0 && <span className="tag tag-open">{property.availableBeds} beds open</span>}
    </div>
    <div className="card-actions">
      <button aria-label={compare ? `Remove ${property.name} from comparison` : `Compare ${property.name}`}
        aria-pressed={compare} className={'round-action compare-action' + (compare ? ' active' : '')} onClick={() => onCompare?.(property)}>
        <span>{compare ? '✓' : '+'}</span>
      </button>
      <button aria-label={saved ? `Remove ${property.name} from saved homes` : `Save ${property.name}`}
        aria-pressed={saved} className={'round-action save-action' + (saved ? ' active' : '')} onClick={() => onSave?.(property)}>
        <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
      </button>
    </div>
    <div className="property-card-body">
      <Link to={`/property/${property.slug}`} className="card-title-row">
        <div><h3>{property.name}</h3><p><MapPin size={14} />{property.locality}, {property.city}</p></div>
        {property.rating && <span className="rating"><span>★</span>{property.rating}</span>}
      </Link>
      <div className="card-meta">
        <span><UsersRound size={14} />{property.genderPolicy === 'co-ed' ? 'All genders' : property.genderPolicy === 'women' ? 'Women' : 'Men'}</span>
        {property.rooms?.length > 0 && <span><BedDouble size={14} />{property.rooms.map(room => room.type).filter((value, index, all) => all.indexOf(value) === index).join(', ')}</span>}
        {distance != null && <span><MapPin size={14} />{formatDistance(distance)} away</span>}
      </div>
      {(price != null || property.availableBeds > 0) && <div className="card-footer">
        {price != null && <strong>{property.advertisedRentIsStartingAt ? 'From ' : ''}{formatMoney(price)}<small> {property.rooms?.length ? '/ bed / month' : property.rentBasis || ''}</small></strong>}
        {property.availableBeds > 0 && <span>{property.availableBeds} available</span>}
        <Link className="card-arrow" to={`/property/${property.slug}`} aria-label={`Open ${property.name}`}><ArrowUpRight size={18} /></Link>
      </div>}
      {price == null && property.availableBeds === 0 && <Link className="card-open-link" to={`/property/${property.slug}`}>See property details <ArrowUpRight size={15} /></Link>}
    </div>
  </article>
}
