import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCloudSun } from '@fortawesome/free-solid-svg-icons'

// Component to dynamically pan map when city coordinates change
const ChangeMapView = ({ center }) => {
  const map = useMap()
  useEffect(() => {
    if (center[0] && center[1]) {
      map.setView(center, map.getZoom())
    }
  }, [center, map])
  return null
}

// Particle rendering helpers for realistic weather effects
const renderRain = () => {
  const drops = []
  for (let i = 0; i < 40; i++) {
    const left = Math.random() * 100
    const delay = Math.random() * 1.5
    const duration = 0.5 + Math.random() * 0.7
    const opacity = 0.35 + Math.random() * 0.5
    const height = 15 + Math.random() * 20
    drops.push(
      <div
        key={i}
        className="raindrop"
        style={{
          left: `${left}%`,
          animationDelay: `${delay}s`,
          animationDuration: `${duration}s`,
          opacity: opacity,
          height: `${height}px`
        }}
      />
    )
  }
  return drops
}

const renderSnow = () => {
  const flakes = []
  for (let i = 0; i < 25; i++) {
    const left = Math.random() * 100
    const delay = Math.random() * 4
    const duration = 3.5 + Math.random() * 3.5
    const opacity = 0.4 + Math.random() * 0.5
    const size = 3 + Math.random() * 4
    flakes.push(
      <div
        key={i}
        className="snowflake"
        style={{
          left: `${left}%`,
          animationDelay: `${delay}s`,
          animationDuration: `${duration}s`,
          opacity: opacity,
          width: `${size}px`,
          height: `${size}px`
        }}
      />
    )
  }
  return flakes
}

const renderClouds = () => {
  return (
    <>
      <div className="map-cloud cloud-1"></div>
      <div className="map-cloud cloud-2"></div>
      <div className="map-cloud cloud-3"></div>
    </>
  )
}

const WeatherMap = ({ lat, lon, city, condition = '' }) => {
  const [mapStyle, setMapStyle] = useState('street')

  if (!lat || !lon) return null

  // Custom marker icon (FontAwesome in a div)
  const icon = L.divIcon({
    className: 'weather-map-marker',
    html: `<div style="font-size:1.5rem;color:#0284c7;"><svg aria-hidden='true' focusable='false' data-prefix='fas' data-icon='cloud-sun' class='svg-inline--fa fa-cloud-sun' role='img' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 512'><path fill='currentColor' d='M575.7 326.7c-3.2-2.2-6.7-4.2-10.2-6.1c-2.2-1.1-4.5-2.1-6.8-3c-2.3-.9-4.7-1.7-7.1-2.4c-2.4-.7-4.8-1.3-7.2-1.8c-2.4-.5-4.8-.9-7.2-1.2c-2.4-.3-4.8-.5-7.2-.6c-2.4-.1-4.8-.1-7.2 0c-2.4.1-4.8.3-7.2.6c-2.4.3-4.8.7-7.2 1.2c-2.4.5-4.8 1.1-7.2 1.8c-2.4.7-4.8 1.5-7.1 2.4c-2.3.9-4.6 1.9-6.8 3c-3.5 1.9-7 3.9-10.2 6.1c-3.2 2.2-6.2 4.6-9.1 7.1c-2.9 2.5-5.7 5.1-8.3 7.8c-2.6 2.7-5.1 5.5-7.4 8.4c-2.3 2.9-4.5 5.9-6.5 9c-2 3.1-3.9 6.3-5.6 9.6c-1.7 3.3-3.2 6.7-4.6 10.1c-1.4 3.4-2.6 6.9-3.7 10.4c-1.1 3.5-2 7.1-2.7 10.7c-.7 3.6-1.2 7.2-1.5 10.8c-.3 3.6-.5 7.2-.5 10.8c0 3.6.2 7.2.5 10.8c.3 3.6.8 7.2 1.5 10.8c.7 3.6 1.6 7.2 2.7 10.7c1.1 3.5 2.3 7 3.7 10.4c1.4 3.4 2.9 6.8 4.6 10.1c1.7 3.3 3.6 6.5 5.6 9.6c2 3.1 4.2 6.1 6.5 9c2.3 2.9 4.8 5.7 7.4 8.4c2.6 2.7 5.4 5.3 8.3 7.8c2.9 2.5 5.9 4.9 9.1 7.1c3.2 2.2 6.7 4.2 10.2 6.1c2.2 1.1 4.5 2.1 6.8 3c2.3.9 4.7 1.7 7.1 2.4c2.4.7 4.8 1.3 7.2 1.8c2.4.5 4.8.9 7.2 1.2c2.4.3 4.8.5 7.2 0c2.4.1 4.8.1 7.2 0c2.4-.1-4.8-.3 7.2-.6c2.4-.3-4.8-.7-7.2-1.2c2.4-.5-4.8-1.1-7.2-1.8c2.4-.7-4.8-1.5-7.1-2.4c-2.3-.9-4.6-1.9-6.8-3c-3.5-1.9-7-3.9-10.2-6.1c-3.2-2.2-6.2-4.6-9.1-7.1c-2.9-2.5-5.7-5.1-8.3-7.8c-2.6-2.7-5.1-5.5-7.4-8.4c-2.3-2.9-4.5-5.9-6.5-9c-2-3.1-3.9-6.3-5.6-9.6c-1.7-3.3-3.2-6.7-4.6-10.1c-1.4-3.4-2.6-6.9-3.7-10.4c-1.1-3.5-2-7.1-2.7-10.7c-.7 3.6-1.2 7.2-1.5 10.8c-.3 3.6-.5 7.2-.5 10.8c0 3.6-.2 7.2-.5 10.8c-.3 3.6-.8 7.2-1.5 10.8c-.7 3.6-1.6 7.2-2.7 10.7c-1.1 3.5-2.3-7-3.7-10.4c-1.4-3.4-2.9-6.8-4.6-10.1c-1.7-3.3-3.6-6.5-5.6-9.6c-2-3.1-4.2-6.1-6.5-9c-2.3-2.9-4.8-5.7-7.4-8.4c-2.6-2.7-5.4-5.3-8.3-7.8c-2.9-2.5-5.9-4.9-9.1-7.1z'></path></svg></div>`
  })

  // Parse condition description to map custom overlay aesthetics
  const condLower = condition.toLowerCase()
  let effectClass = ''
  if (condLower.includes('rain') || condLower.includes('drizzle') || condLower.includes('shower')) {
    effectClass = 'rain'
  } else if (condLower.includes('snow') || condLower.includes('ice') || condLower.includes('sleet') || condLower.includes('hail') || condLower.includes('flurry') || condLower.includes('wintery')) {
    effectClass = 'snow'
  } else if (condLower.includes('cloud') || condLower.includes('overcast') || condLower.includes('gloom')) {
    effectClass = 'cloudy'
  } else if (condLower.includes('sunny') || condLower.includes('clear')) {
    effectClass = 'sunny'
  } else if (condLower.includes('mist') || condLower.includes('fog') || condLower.includes('haze') || condLower.includes('smog') || condLower.includes('dust')) {
    effectClass = 'mist'
  } else if (condLower.includes('thunder') || condLower.includes('storm') || condLower.includes('lightning')) {
    effectClass = 'thunder'
  }

  const getTileUrl = () => {
    if (mapStyle === 'satellite') {
      return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    }
    if (mapStyle === 'terrain') {
      return 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
    }
    return 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
  }

  const getAttribution = () => {
    if (mapStyle === 'satellite') {
      return 'Tiles &copy; Esri &mdash; Source: Esri, USDA, USGS, and the GIS User Community'
    }
    if (mapStyle === 'terrain') {
      return 'Map data: &copy; OSM, OpenTopoMap'
    }
    return '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }

  return (
    <div className="weather-map-container" style={{ position: 'relative' }}>
      {/* Clickable Map layer buttons switcher */}
      <div className="map-layer-selector">
        <button
          className={`map-layer-btn ${mapStyle === 'street' ? 'active' : ''}`}
          onClick={() => setMapStyle('street')}
        >
          Street
        </button>
        <button
          className={`map-layer-btn ${mapStyle === 'satellite' ? 'active' : ''}`}
          onClick={() => setMapStyle('satellite')}
        >
          Satellite
        </button>
        <button
          className={`map-layer-btn ${mapStyle === 'terrain' ? 'active' : ''}`}
          onClick={() => setMapStyle('terrain')}
        >
          Terrain
        </button>
      </div>

      {/* Dynamic atmospheric layer based on current weather state */}
      {effectClass && (
        <div className={`map-weather-effect ${effectClass}`}>
          {effectClass === 'rain' && renderRain()}
          {effectClass === 'snow' && renderSnow()}
          {effectClass === 'cloudy' && renderClouds()}
          {effectClass === 'thunder' && renderRain()}
        </div>
      )}

      <MapContainer center={[lat, lon]} zoom={10} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
        <ChangeMapView center={[lat, lon]} />
        <TileLayer
          attribution={getAttribution()}
          url={getTileUrl()}
        />
        <Marker position={[lat, lon]} icon={icon}>
          <Popup>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 700 }}>{city}</div>
              <FontAwesomeIcon icon={faCloudSun} style={{ color: '#0284c7', fontSize: '1.2rem' }} />
              <div>Current Location</div>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  )
}

export default WeatherMap 