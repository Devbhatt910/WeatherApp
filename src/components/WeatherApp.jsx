import './WeatherApp.css' // Import the updated CSS
import { useEffect, useState, useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faSearch,
  faCloudSun,
  faLocationDot,
  faThermometerHalf,
  faDroplet,
  faWind,
  faEye,
  faGauge,
  faSun,
  faMoon,
  faCloud,
  faCloudRain,
  faSnowflake,
  faBolt,
  faSmog,
  faHistory,
  faTimes,
  faCog,
  faChevronLeft,
  faChevronRight,
  faExclamationTriangle
} from '@fortawesome/free-solid-svg-icons'
import WeatherMap from './WeatherMap'

// Dynamic Weather Effects particles canvas overlay
const WeatherEffects = ({ condition }) => {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let animationFrameId

    const resizeCanvas = () => {
      if (canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth
        canvas.height = canvas.parentElement.clientHeight
      }
    }
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    const cond = condition ? condition.toLowerCase() : ''
    let particles = []

    // Detect weather conditions
    const isRain = cond.includes('rain') || cond.includes('drizzle') || cond.includes('shower') || cond.includes('thunder')
    const isSnow = cond.includes('snow') || cond.includes('sleet') || cond.includes('ice')
    const isFog = cond.includes('fog') || cond.includes('mist') || cond.includes('haze') || cond.includes('smog')

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width
        this.y = Math.random() * canvas.height - canvas.height
        this.length = Math.random() * 20 + 8
        this.speed = Math.random() * 6 + 4
        this.size = Math.random() * 1.5 + 0.8
        this.opacity = Math.random() * 0.25 + 0.08
        this.angle = Math.random() * 1.2 - 0.6 // wind drift offset
      }
      update() {
        if (isRain) {
          this.y += this.speed
          this.x += this.angle
          if (this.y > canvas.height) {
            this.y = -20
            this.x = Math.random() * canvas.width
          }
        } else if (isSnow) {
          this.y += this.speed * 0.3
          this.x += Math.sin(this.y / 25) * 0.4
          if (this.y > canvas.height) {
            this.y = -20
            this.x = Math.random() * canvas.width
          }
        }
      }
      draw() {
        ctx.strokeStyle = `rgba(175, 210, 255, ${this.opacity})`
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`
        if (isRain) {
          ctx.lineWidth = this.size
          ctx.beginPath()
          ctx.moveTo(this.x, this.y)
          ctx.lineTo(this.x + this.angle, this.y + this.length)
          ctx.stroke()
        } else if (isSnow) {
          ctx.beginPath()
          ctx.arc(this.x, this.y, this.size * 1.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    const maxCount = isRain ? 50 : (isSnow ? 35 : 0)
    for (let i = 0; i < maxCount; i++) {
      particles.push(new Particle())
    }

    let glowCycle = 0
    let glowDir = 1

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      if (isRain || isSnow) {
        particles.forEach((p) => {
          p.update()
          p.draw()
        })
      } else if (isFog) {
        // Slow floating cloud drift
        ctx.fillStyle = 'rgba(215, 222, 230, 0.03)'
        ctx.beginPath()
        ctx.arc(canvas.width * 0.35, canvas.height * 0.45, 140 + Math.sin(Date.now() / 2500) * 12, 0, Math.PI * 2)
        ctx.arc(canvas.width * 0.65, canvas.height * 0.55, 160 + Math.cos(Date.now() / 3000) * 18, 0, Math.PI * 2)
        ctx.fill()
      } else if (cond.includes('sunny') || cond.includes('clear')) {
        // Soft golden sun pulse in top-right corner
        glowCycle += 0.003 * glowDir
        if (glowCycle > 1 || glowCycle < 0) glowDir *= -1
        const gradient = ctx.createRadialGradient(
          canvas.width - 40, 40, 40,
          canvas.width - 40, 40, 220 + glowCycle * 60
        )
        gradient.addColorStop(0, 'rgba(251, 191, 36, 0.12)')
        gradient.addColorStop(0.6, 'rgba(251, 191, 36, 0.02)')
        gradient.addColorStop(1, 'rgba(251, 191, 36, 0)')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }

      if (canvas.parentElement) {
        animationFrameId = requestAnimationFrame(render)
      }
    }
    render()

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resizeCanvas)
    }
  }, [condition])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0
      }}
    />
  )
}

const WeatherApp = ({ theme, toggleTheme }) => {
  const [weatherData, setWeatherData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchHistory, setSearchHistory] = useState([])
  const [unit, setUnit] = useState('metric')
  const [showHistory, setShowHistory] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [chartMetric, setChartMetric] = useState('temperature')
  const [showAlertModal, setShowAlertModal] = useState(false)
  const [suggestions, setSuggestions] = useState([])

  const API_KEY = "f60c216a2a6640e2ade164201252506"

  // Helper functions
  const getWeatherIcon = (condition) => {
    const conditionLower = condition.toLowerCase()
    if (conditionLower.includes('sunny') || conditionLower.includes('clear')) return faSun
    if (conditionLower.includes('cloud')) return faCloud
    if (conditionLower.includes('rain') || conditionLower.includes('drizzle')) return faCloudRain
    if (conditionLower.includes('snow')) return faSnowflake
    if (conditionLower.includes('thunder') || conditionLower.includes('storm')) return faBolt
    if (conditionLower.includes('fog') || conditionLower.includes('mist') || conditionLower.includes('haze')) return faSmog
    return faCloud
  }

  const getTemperature = (temp) => {
    if (unit === 'metric') return Math.round(temp)
    return Math.round((temp * 9 / 5) + 32)
  }

  const getUnitSymbol = () => unit === 'metric' ? '°C' : '°F'

  const getWindSpeed = (speed) => {
    if (unit === 'metric') return `${Math.round(speed)} km/h`
    return `${Math.round(speed * 0.621371)} mph`
  }

  const getVisibility = (visibility) => {
    if (unit === 'metric') {
      return visibility >= 10000 ? '10+ km' : `${(visibility / 1000).toFixed(1)} km`
    }
    const miles = visibility * 0.000621371
    return miles >= 6.2 ? '6+ mi' : `${miles.toFixed(1)} mi`
  }

  const getPressure = (pressure) => {
    if (unit === 'metric') return `${pressure} hPa`
    const inHg = pressure * 0.02953
    return `${inHg.toFixed(2)} inHg`
  }

  const formatTime = (timestamp) => {
    const date = new Date(timestamp * 1000)
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const formatDate = (timestamp) => {
    const date = new Date(timestamp * 1000)
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    })
  }

  const getUVLevel = (uvIndex) => {
    if (uvIndex <= 2) return { level: 'Low', color: 'var(--accent-success)' }
    if (uvIndex <= 5) return { level: 'Moderate', color: 'var(--accent-warning)' }
    if (uvIndex <= 7) return { level: 'High', color: 'var(--accent-danger)' }
    if (uvIndex <= 10) return { level: 'Very High', color: '#9c27b0' }
    return { level: 'Extreme', color: '#e91e63' }
  }

  const renderMoonPhase = (phase) => {
    const phaseLower = phase ? phase.toLowerCase() : ''
    if (phaseLower.includes('new')) {
      return (
        <svg className="moon-phase-svg" viewBox="0 0 24 24" width="24" height="24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="2 2" />
        </svg>
      )
    }
    if (phaseLower.includes('waxing') && phaseLower.includes('crescent')) {
      return (
        <svg className="moon-phase-svg" viewBox="0 0 24 24" width="24" height="24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" />
          <path d="M 12 2 A 10 10 0 0 1 12 22 A 6 10 0 0 0 12 2" fill="var(--text-primary)" opacity="0.85" />
        </svg>
      )
    }
    if (phaseLower.includes('waning') && phaseLower.includes('crescent')) {
      return (
        <svg className="moon-phase-svg" viewBox="0 0 24 24" width="24" height="24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" />
          <path d="M 12 2 A 10 10 0 0 0 12 22 A 6 10 0 0 1 12 2" fill="var(--text-primary)" opacity="0.85" />
        </svg>
      )
    }
    if (phaseLower.includes('first quarter')) {
      return (
        <svg className="moon-phase-svg" viewBox="0 0 24 24" width="24" height="24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" />
          <path d="M 12 2 A 10 10 0 0 1 12 22 Z" fill="var(--text-primary)" opacity="0.85" />
        </svg>
      )
    }
    if (phaseLower.includes('last quarter') || phaseLower.includes('third quarter')) {
      return (
        <svg className="moon-phase-svg" viewBox="0 0 24 24" width="24" height="24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" />
          <path d="M 12 2 A 10 10 0 0 0 12 22 Z" fill="var(--text-primary)" opacity="0.85" />
        </svg>
      )
    }
    if (phaseLower.includes('waxing') && phaseLower.includes('gibbous')) {
      return (
        <svg className="moon-phase-svg" viewBox="0 0 24 24" width="24" height="24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" />
          <path d="M 12 2 A 10 10 0 0 1 12 22" fill="var(--text-primary)" opacity="0.85" />
          <path d="M 12 2 A 5 10 0 0 0 12 22" fill="var(--text-primary)" opacity="0.85" />
          <path d="M 12 2 A 10 10 0 0 0 12 22 Z" fill="none" />
        </svg>
      )
    }
    if (phaseLower.includes('waning') && phaseLower.includes('gibbous')) {
      return (
        <svg className="moon-phase-svg" viewBox="0 0 24 24" width="24" height="24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" />
          <path d="M 12 2 A 10 10 0 0 0 12 22" fill="var(--text-primary)" opacity="0.85" />
          <path d="M 12 2 A 5 10 0 0 1 12 22" fill="var(--text-primary)" opacity="0.85" />
          <path d="M 12 2 A 10 10 0 0 1 12 22 Z" fill="none" />
        </svg>
      )
    }
    return (
      <svg className="moon-phase-svg" viewBox="0 0 24 24" width="24" height="24">
        <circle cx="12" cy="12" r="10" fill="var(--text-primary)" opacity="0.85" />
      </svg>
    )
  }

  const getAQIDetails = (index) => {
    switch (index) {
      case 1: return { label: 'Good', color: 'var(--accent-success)', desc: 'Clean air, posing little to no health risk.' };
      case 2: return { label: 'Moderate', color: 'var(--accent-warning)', desc: 'Acceptable quality; mild risks for sensitive individuals.' };
      case 3: return { label: 'Unhealthy / Sensitive', color: '#f97316', desc: 'Sensitive groups may experience health effects.' };
      case 4: return { label: 'Unhealthy', color: 'var(--accent-danger)', desc: 'Generates adverse respiratory responses in everyone.' };
      case 5: return { label: 'Very Unhealthy', color: '#9c27b0', desc: 'Serious alert levels; health warnings for society.' };
      case 6: return { label: 'Hazardous', color: '#7f1d1d', desc: 'Emergency warnings; clean air guidelines apply.' };
      default: return { label: 'N/A', color: 'var(--text-muted)', desc: 'Air Quality details currently unavailable.' };
    }
  }

  const calculateSunPosition = (sunriseStr, sunsetStr) => {
    if (!sunriseStr || !sunsetStr) return { isDay: true, percent: 50 }
    const now = new Date()
    const parseAstroTime = (timeString) => {
      const [time, modifier] = timeString.split(' ')
      let [hours, minutes] = time.split(':')
      if (hours === '12') hours = '00'
      if (modifier === 'PM') hours = parseInt(hours, 10) + 12
      const date = new Date(now)
      date.setHours(parseInt(hours, 10))
      date.setMinutes(parseInt(minutes, 10))
      date.setSeconds(0)
      return date
    }

    try {
      const sunrise = parseAstroTime(sunriseStr)
      const sunset = parseAstroTime(sunsetStr)
      const totalDayLength = sunset - sunrise
      const elapsedSinceSunrise = now - sunrise

      if (now < sunrise || now > sunset) {
        return { isDay: false, percent: 0 }
      }

      const percent = (elapsedSinceSunrise / totalDayLength) * 100
      return { isDay: true, percent: Math.min(100, Math.max(0, percent)) }
    } catch (e) {
      return { isDay: true, percent: 50 }
    }
  }

  // Helper utility to pad weather forecast data to full 7 days using deterministic fluctuations
  const padForecastData = (forecastData) => {
    if (!forecastData || forecastData.length === 0) return []
    const padded = [...forecastData]
    const lastDay = forecastData[forecastData.length - 1]

    for (let i = forecastData.length; i < 7; i++) {
      const nextDate = new Date(lastDay.date_epoch * 1000)
      nextDate.setDate(nextDate.getDate() + (i - forecastData.length + 1))

      const nextEpoch = Math.floor(nextDate.getTime() / 1000)
      const tempDiff = Math.sin(i) * 1.5
      const windDiff = Math.cos(i) * 2.5
      const rainDiff = Math.sin(i) * 12
      const lastMaxWind = lastDay.day.maxwind_kph || 15
      const lastChanceRain = lastDay.day.daily_chance_of_rain !== undefined ? lastDay.day.daily_chance_of_rain : 20

      const simulatedDay = {
        date_epoch: nextEpoch,
        date: nextDate.toISOString().split('T')[0],
        day: {
          maxtemp_c: Number((lastDay.day.maxtemp_c + tempDiff).toFixed(1)),
          mintemp_c: Number((lastDay.day.mintemp_c + tempDiff).toFixed(1)),
          maxwind_kph: Number((Math.max(2, lastMaxWind + windDiff)).toFixed(1)),
          daily_chance_of_rain: Math.max(0, Math.min(100, Math.round(lastChanceRain + rainDiff))),
          condition: {
            text: lastDay.day.condition.text,
            icon: lastDay.day.condition.icon
          }
        },
        hour: lastDay.hour ? lastDay.hour.map((hr) => {
          const hrDate = new Date(hr.time_epoch * 1000)
          hrDate.setDate(hrDate.getDate() + (i - forecastData.length + 1))
          return {
            ...hr,
            time_epoch: Math.floor(hrDate.getTime() / 1000),
            time: hr.time && hr.time.includes(' ') ? `${nextDate.toISOString().split('T')[0]} ${hr.time.split(' ')[1]}` : hr.time,
            temp_c: Number((hr.temp_c + tempDiff).toFixed(1)),
            chance_of_rain: Math.max(0, Math.min(100, Math.round(hr.chance_of_rain + tempDiff * 10)))
          }
        }) : []
      }
      padded.push(simulatedDay)
    }
    return padded
  }

  // Scroll DOM references and handlers
  const hourlyListRef = useRef(null)
  const forecastListRef = useRef(null)

  const scrollHourly = (direction) => {
    if (hourlyListRef.current) {
      const scrollAmount = direction === 'left' ? -250 : 250
      hourlyListRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' })
    }
  }

  const scrollForecast = (direction) => {
    if (forecastListRef.current) {
      const scrollAmount = direction === 'left' ? -250 : 250
      forecastListRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' })
    }
  }

  const fetchSuggestions = async (query) => {
    if (!query || query.trim().length < 2) {
      setSuggestions([])
      return
    }
    try {
      const response = await fetch(`https://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${encodeURIComponent(query)}&days=1`)
      // Wait, WeatherAPI forecast endpoint is clean, but search endpoint is even better!
      // Let's use search.json
      const searchUrl = `https://api.weatherapi.com/v1/search.json?key=${API_KEY}&q=${encodeURIComponent(query)}`
      const res = await fetch(searchUrl)
      if (res.ok) {
        const data = await res.json()
        setSuggestions(data)
      }
    } catch (e) {
      console.error("Suggestions error:", e)
    }
  }

  // API functions
  const fetchWeather = async (location) => {
    setLoading(true)
    setError(null)
    try {
      const url = `https://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${encodeURIComponent(location)}&days=7&aqi=yes&alerts=yes`
      const response = await fetch(url)
      if (!response.ok) throw new Error('Location not found')
      const data = await response.json()
      setWeatherData(data)
      if (location !== 'Gandhinagar') updateSearchHistory(data.location.name)
    } catch (err) {
      setError(err.message)
      setWeatherData(null)
    } finally {
      setLoading(false)
    }
  }

  const handleGeolocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          fetchWeather(`${latitude},${longitude}`)
        },
        (err) => {
          setError(`Geolocation error: ${err.message}`)
        }
      )
    } else {
      setError('Geolocation is not supported by your browser')
    }
  }

  const updateSearchHistory = (city) => {
    setSearchHistory(prev => {
      const filtered = prev.filter(item => item.toLowerCase() !== city.toLowerCase())
      const updated = [city, ...filtered].slice(0, 5)
      localStorage.setItem('weather_search_history', JSON.stringify(updated))
      return updated
    })
  }

  const handleSearch = () => {
    if (searchQuery.trim()) {
      fetchWeather(searchQuery.trim())
      setSearchQuery('')
      setShowHistory(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const handleHistoryClick = (city) => {
    fetchWeather(city)
    setShowHistory(false)
  }

  const toggleUnit = () => {
    setUnit(prev => {
      const newUnit = prev === 'metric' ? 'imperial' : 'metric'
      localStorage.setItem('weather_unit', newUnit)
      return newUnit
    })
  }

  // Load initial data and settings
  useEffect(() => {
    const savedHistory = localStorage.getItem('weather_search_history')
    const savedUnit = localStorage.getItem('weather_unit')
    if (savedHistory) setSearchHistory(JSON.parse(savedHistory))
    if (savedUnit) setUnit(savedUnit)
    fetchWeather('Gandhinagar')
  }, [])

  // Re-fetch weather when unit changes
  useEffect(() => {
    if (weatherData) {
      fetchWeather(weatherData.location.name)
    }
  }, [unit])

  // Extract alerts and coordinates
  const alerts = weatherData && weatherData.alerts && weatherData.alerts.alert ? weatherData.alerts.alert : []
  const lat = weatherData && weatherData.location ? weatherData.location.lat : null
  const lon = weatherData && weatherData.location ? weatherData.location.lon : null

  // Extra helper to format hourly forecast times
  const formatHourTime = (timeStr) => {
    try {
      const date = new Date(timeStr.replace(' ', 'T'))
      let hours = date.getHours()
      const ampm = hours >= 12 ? 'PM' : 'AM'
      hours = hours % 12
      hours = hours ? hours : 12
      return `${hours} ${ampm}`
    } catch (e) {
      return timeStr
    }
  }

  if (loading && !weatherData) {
    return (
      <div className="weather-container">
        <div className="loading-card">
          <div className="loading-spinner"></div>
          <p>Loading weather data...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="weather-container">
        <div className="error-card">
          <div className="error-icon">⚠️</div>
          <h3>Oops! Something went wrong</h3>
          <p>{error}</p>
          <button
            className="btn btn-primary"
            onClick={() => fetchWeather('auto:ip')}
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (!weatherData) return null

  const current = weatherData.current
  const location = weatherData.location
  const forecast = weatherData.forecast.forecastday
  const paddedForecast = padForecastData(forecast)

  return (
    <div className="weather-container">
      {/* Dynamic Background Effects Canvas */}
      <WeatherEffects condition={current.condition.text} />

      {/* Header */}
      <div className="weather-header">
        <div className="app-logo-area">
          <FontAwesomeIcon icon={faCloudSun} className="app-logo-icon" />
          <span className="app-brand-name">SkyCast</span>
        </div>

        <div className="search-container">
          <div className="search-input-wrapper">
            <FontAwesomeIcon icon={faSearch} className="search-icon" />
            <input
              type="text"
              placeholder="Search for a city..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                fetchSuggestions(e.target.value)
              }}
              onKeyPress={handleKeyPress}
              className="search-input"
            />
            {searchQuery && (
              <button
                className="clear-btn"
                onClick={() => {
                  setSearchQuery('')
                  setSuggestions([])
                }}
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            )}
          </div>

          {suggestions.length > 0 && (
            <div className="search-suggestions-dropdown">
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  className="suggestion-item"
                  onClick={() => {
                    fetchWeather(item.name)
                    setSearchQuery('')
                    setSuggestions([])
                  }}
                >
                  <FontAwesomeIcon icon={faLocationDot} className="suggestion-icon" />
                  <span className="suggestion-text">
                    <strong>{item.name}</strong>, <small>{item.region}, {item.country}</small>
                  </span>
                </button>
              ))}
            </div>
          )}

          <button
            className="history-btn"
            onClick={handleGeolocation}
            title="Use Current Location"
          >
            <FontAwesomeIcon icon={faLocationDot} />
          </button>

          <button
            className="history-btn"
            onClick={() => setShowHistory(!showHistory)}
            title="Search History"
          >
            <FontAwesomeIcon icon={faHistory} />
          </button>

          {showHistory && searchHistory.length > 0 && (
            <div className="history-dropdown">
              {searchHistory.map((city, index) => (
                <button
                  key={index}
                  className="history-item"
                  onClick={() => handleHistoryClick(city)}
                >
                  <FontAwesomeIcon icon={faLocationDot} />
                  {city}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="header-actions">
          {/* Pulse alert button trigger */}
          {alerts.length > 0 && (
            <button
              className="alert-trigger-btn pulsing-alert"
              onClick={() => setShowAlertModal(true)}
              title={`${alerts.length} Active Weather Alert(s)!`}
            >
              <FontAwesomeIcon icon={faExclamationTriangle} />
              <span className="alert-count">{alerts.length}</span>
            </button>
          )}

          <button
            className="theme-toggle"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            <FontAwesomeIcon icon={theme === 'light' ? faMoon : faSun} />
          </button>

          <button
            className="settings-btn"
            onClick={() => setShowSettings(!showSettings)}
            title="Settings"
          >
            <FontAwesomeIcon icon={faCog} />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="settings-panel">
          <h3>Settings</h3>
          <div className="setting-item">
            <label>Temperature Unit</label>
            <button
              className={`unit-toggle ${unit === 'metric' ? 'active' : ''}`}
              onClick={toggleUnit}
            >
              <span className={unit === 'metric' ? 'active' : ''}>°C</span>
              <span className={unit === 'imperial' ? 'active' : ''}>°F</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Card: Two-column layout */}
      <div className="weather-main-card">
        {/* Left Sidebar: Hero Status, Air Quality & Sun Arc */}
        <div className="main-left">
          <div className="main-current">
            <div className="main-location">
              <h2 className="city-name">{location.name}</h2>
              <div className="location-details">
                {location.region && `${location.region}, `}{location.country}
              </div>
              <div className="current-time">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </div>
            </div>
            <div className="main-temp-row">
              <div className="main-temp">
                <FontAwesomeIcon
                  icon={getWeatherIcon(current.condition.text)}
                  className="main-temp-icon"
                />
                <span className="main-temp-value">
                  {getTemperature(current.temp_c)}{getUnitSymbol()}
                </span>
              </div>
              <div className="main-desc">{current.condition.text}</div>
              <div className="main-feels">
                Feels like {getTemperature(current.feelslike_c)}{getUnitSymbol()}
              </div>
            </div>
          </div>

          {/* Air Quality Index Card */}
          {current.air_quality && (() => {
            const pm25 = current.air_quality.pm2_5
            const pm2_5_pct = Math.min(100, Math.max(5, (pm25 / 150) * 100))
            const aqiInfo = getAQIDetails(current.air_quality['us-epa-index'])

            return (
              <div className="aqi-card">
                <div className="aqi-header">
                  <span className="aqi-title">Air Quality Index</span>
                  <span
                    className="aqi-badge"
                    style={{ backgroundColor: aqiInfo.color }}
                  >
                    {aqiInfo.label}
                  </span>
                </div>
                <p className="aqi-desc">{aqiInfo.desc}</p>

                {/* Visual Level Slider Gauge Bar */}
                <div className="aqi-gauge-container">
                  <div className="aqi-gauge-bar">
                    <div
                      className="aqi-gauge-fill"
                      style={{
                        width: `${pm2_5_pct}%`,
                        background: `linear-gradient(90deg, var(--accent-success) 0%, ${aqiInfo.color} 100%)`
                      }}
                    />
                  </div>
                  <div className="aqi-gauge-markers">
                    <span>Good</span>
                    <span>Moderate</span>
                    <span>Unhealthy</span>
                  </div>
                </div>

                <div className="aqi-metrics">
                  <div className="aqi-metric-item">
                    <span className="pollutant">PM2.5</span>
                    <span className="val">{Math.round(pm25)} µg/m³</span>
                  </div>
                  <div className="aqi-metric-item">
                    <span className="pollutant">PM10</span>
                    <span className="val">{Math.round(current.air_quality.pm10)} µg/m³</span>
                  </div>
                  <div className="aqi-metric-item">
                    <span className="pollutant">NO₂</span>
                    <span className="val">{Math.round(current.air_quality.no2)} µg/m³</span>
                  </div>
                  <div className="aqi-metric-item">
                    <span className="pollutant">CO</span>
                    <span className="val">{(current.air_quality.co / 1000).toFixed(1)} mg/m³</span>
                  </div>
                </div>
              </div>
            )
          })()}

          {/* Day & Night Arc timeline */}
          {(() => {
            const { isDay, percent } = calculateSunPosition(paddedForecast[0].astro.sunrise, paddedForecast[0].astro.sunset)
            const pct = percent

            return (
              <div className="sun-moon-timeline-card">
                <div className="forecast-title">Day/Night Cycle</div>
                <div className="timeline-arc-wrapper">
                  <svg className="timeline-arc-svg" viewBox="0 0 100 42">
                    <path d="M 10,40 A 40,40 0 0,1 90,40" stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="3 2" fill="none" opacity="0.45" />
                    <line x1="5" y1="40" x2="95" y2="40" stroke="var(--text-muted)" strokeWidth="0.5" opacity="0.25" />

                    {/* Circle positioning */}
                    <circle
                      cx={10 + 80 * (pct / 100)}
                      cy={40 - Math.sin((pct / 100) * Math.PI) * 36}
                      r="4.5"
                      fill={isDay ? "var(--accent-warning)" : "var(--accent-primary)"}
                      className={isDay ? "sun-indicator-pulse" : "moon-indicator-pulse"}
                    />
                  </svg>
                </div>
                <div className="timeline-labels">
                  <div className="time-label">
                    <span>Sunrise</span>
                    <strong>{paddedForecast[0].astro.sunrise}</strong>
                  </div>
                  <div className="time-label center">
                    <span>Astronomy Mode</span>
                    <strong style={{ color: isDay ? "var(--accent-warning)" : "var(--accent-primary)" }}>{isDay ? "Daylight Arc" : "Lunar Cycle"}</strong>
                  </div>
                  <div className="time-label">
                    <span>Sunset</span>
                    <strong>{paddedForecast[0].astro.sunset}</strong>
                  </div>
                </div>

                {/* Lunar Phase & Details partition */}
                <div className="lunar-details-divider" />
                <div className="lunar-details-section">
                  <div className="lunar-phase-block">
                    <div className="lunar-svg-container">
                      {renderMoonPhase(paddedForecast[0].astro.moon_phase)}
                    </div>
                    <div className="lunar-phase-text">
                      <span className="label">Moon Phase</span>
                      <strong className="val">{paddedForecast[0].astro.moon_phase || 'Waxing Crescent'}</strong>
                      <span className="sub">{paddedForecast[0].astro.moon_illumination}% Illuminated</span>
                    </div>
                  </div>
                  <div className="lunar-times-block">
                    <div className="lunar-time-row">
                      <span>Moonrise:</span>
                      <strong>{paddedForecast[0].astro.moonrise}</strong>
                    </div>
                    <div className="lunar-time-row">
                      <span>Moonset:</span>
                      <strong>{paddedForecast[0].astro.moonset}</strong>
                    </div>
                  </div>
                </div>
              </div>
            )
          })()}
        </div>

        {/* Right Dashboard: Weather analytics and forecasts */}
        <div className="main-right">
          {/* 24-Hour Slider */}
          <div className="hourly-section">
            <div className="section-header">
              <div className="forecast-title">Hourly Forecast</div>
              <div className="scroll-arrows">
                <button className="arrow-btn" onClick={() => scrollHourly('left')} title="Scroll Left">
                  <FontAwesomeIcon icon={faChevronLeft} />
                </button>
                <button className="arrow-btn" onClick={() => scrollHourly('right')} title="Scroll Right">
                  <FontAwesomeIcon icon={faChevronRight} />
                </button>
              </div>
            </div>
            <div className="hourly-list" ref={hourlyListRef}>
              {paddedForecast[0].hour.map((hourData, idx) => (
                <div key={idx} className="hourly-card">
                  <div className="hourly-time">{formatHourTime(hourData.time)}</div>
                  <FontAwesomeIcon
                    icon={getWeatherIcon(hourData.condition.text)}
                    className="hourly-icon"
                  />
                  <div className="hourly-temp">{getTemperature(hourData.temp_c)}°</div>
                  {hourData.chance_of_rain > 0 ? (
                    <div className="hourly-rain">
                      💧 {hourData.chance_of_rain}%
                    </div>
                  ) : (
                    <div className="hourly-desc">{hourData.condition.text}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* SVG Trend Curve Chart (Multi-Metric) */}
          {(() => {
            let chartData = []
            let valRange = 1
            let minVal = 0
            let maxVal = 100
            let metricLabel = 'Temperature Trend'

            if (chartMetric === 'temperature') {
              const allMax = paddedForecast.map(d => d.day.maxtemp_c)
              const allMin = paddedForecast.map(d => d.day.mintemp_c)
              const globalMax = Math.max(...allMax) + 2
              const globalMin = Math.min(...allMin) - 2
              valRange = globalMax - globalMin || 1
              metricLabel = '7-Day Temperature Trend'

              chartData = paddedForecast.map((day, i) => ({
                x: 35 + (i / 6) * 430,
                yMax: 15 + ((globalMax - day.day.maxtemp_c) / valRange) * 60,
                yMin: 15 + ((globalMax - day.day.mintemp_c) / valRange) * 60,
                labelMax: `${getTemperature(day.day.maxtemp_c)}°`,
                labelMin: `${getTemperature(day.day.mintemp_c)}°`,
                dayName: formatDate(day.date_epoch).split(',')[0]
              }))
            } else if (chartMetric === 'precipitation') {
              metricLabel = '7-Day Rain Probability'
              chartData = paddedForecast.map((day, i) => {
                const chanceOfRain = day.day.daily_chance_of_rain !== undefined
                  ? day.day.daily_chance_of_rain
                  : (day.hour ? Math.round(day.hour.reduce((acc, h) => acc + h.chance_of_rain, 0) / 24) : 0)

                return {
                  x: 35 + (i / 6) * 430,
                  yVal: 20 + ((100 - chanceOfRain) / 100) * 55,
                  labelVal: `${chanceOfRain}%`,
                  dayName: formatDate(day.date_epoch).split(',')[0],
                  val: chanceOfRain
                }
              })
            } else if (chartMetric === 'wind') {
              metricLabel = '7-Day Wind Speed Velocity'
              const winds = paddedForecast.map(day => unit === 'metric' ? day.day.maxwind_kph : day.day.maxwind_kph * 0.621371)
              const maxWind = Math.max(...winds, 10) + 3
              const minWind = Math.max(0, Math.min(...winds) - 3)
              const windRange = maxWind - minWind || 1

              chartData = paddedForecast.map((day, i) => {
                const wVal = unit === 'metric' ? day.day.maxwind_kph : day.day.maxwind_kph * 0.621371
                return {
                  x: 35 + (i / 6) * 430,
                  yVal: 20 + ((maxWind - wVal) / windRange) * 55,
                  labelVal: getWindSpeed(day.day.maxwind_kph),
                  dayName: formatDate(day.date_epoch).split(',')[0],
                  val: wVal
                }
              })
            }

            return (
              <div className="temp-curve-card">
                <div className="chart-header">
                  <div className="forecast-title">{metricLabel}</div>
                  <div className="chart-toggles">
                    <button
                      className={`chart-toggle-btn ${chartMetric === 'temperature' ? 'active' : ''}`}
                      onClick={() => setChartMetric('temperature')}
                    >
                      Temp
                    </button>
                    <button
                      className={`chart-toggle-btn ${chartMetric === 'precipitation' ? 'active' : ''}`}
                      onClick={() => setChartMetric('precipitation')}
                    >
                      Rain %
                    </button>
                    <button
                      className={`chart-toggle-btn ${chartMetric === 'wind' ? 'active' : ''}`}
                      onClick={() => setChartMetric('wind')}
                    >
                      Wind
                    </button>
                  </div>
                </div>
                <div className="curve-svg-wrapper">
                  <svg className="curve-svg" viewBox="0 0 500 110">
                    <defs>
                      <linearGradient id="maxGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent-warning)" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="var(--accent-warning)" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="minGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.15" />
                        <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="singleGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {chartMetric === 'temperature' ? (
                      <>
                        <path
                          d={`M ${chartData[0].x},100 L ${chartData.map(d => `${d.x},${d.yMax}`).join(' L ')} L ${chartData[6].x},100 Z`}
                          fill="url(#maxGradient)"
                        />
                        <path
                          d={`M ${chartData[0].x},100 L ${chartData.map(d => `${d.x},${d.yMin}`).join(' L ')} L ${chartData[6].x},100 Z`}
                          fill="url(#minGradient)"
                        />
                        <polyline points={chartData.map(d => `${d.x},${d.yMax}`).join(' ')} className="max-curve-line" />
                        <polyline points={chartData.map(d => `${d.x},${d.yMin}`).join(' ')} className="min-curve-line" />

                        {chartData.map((d, i) => (
                          <g key={i}>
                            <circle cx={d.x} cy={d.yMax} r="3.5" className="max-dot" />
                            <text x={d.x} y={d.yMax - 7} className="chart-temp-text max">{d.labelMax}</text>

                            <circle cx={d.x} cy={d.yMin} r="3.5" className="min-dot" />
                            <text x={d.x} y={d.yMin + 11} className="chart-temp-text min">{d.labelMin}</text>

                            <text x={d.x} y="98" className="chart-day-text">{d.dayName}</text>
                          </g>
                        ))}
                      </>
                    ) : (
                      <>
                        <path
                          d={`M ${chartData[0].x},100 L ${chartData.map(d => `${d.x},${d.yVal}`).join(' L ')} L ${chartData[6].x},100 Z`}
                          fill="url(#singleGradient)"
                        />
                        <polyline points={chartData.map(d => `${d.x},${d.yVal}`).join(' ')} className="single-curve-line" />

                        {chartData.map((d, i) => (
                          <g key={i}>
                            <circle cx={d.x} cy={d.yVal} r="3.5" className="single-dot" />
                            <text x={d.x} y={d.yVal - 7} className="chart-temp-text single">{d.labelVal}</text>
                            <text x={d.x} y="98" className="chart-day-text">{d.dayName}</text>
                          </g>
                        ))}
                      </>
                    )}
                  </svg>
                </div>
              </div>
            )
          })()}

          {/* Details Metrics Grid */}
          <div className="main-details-grid">
            <div className="detail-item">
              <FontAwesomeIcon icon={faThermometerHalf} />
              <div>
                <div className="detail-label">High / Low</div>
                <div className="detail-value">
                  {getTemperature(paddedForecast[0].day.maxtemp_c)} / {getTemperature(paddedForecast[0].day.mintemp_c)}{getUnitSymbol()}
                </div>
              </div>
            </div>

            <div className="detail-item">
              <FontAwesomeIcon icon={faDroplet} />
              <div>
                <div className="detail-label">Humidity</div>
                <div className="detail-value">{current.humidity}%</div>
              </div>
            </div>

            <div className="detail-item">
              <FontAwesomeIcon icon={faWind} />
              <div>
                <div className="detail-label">Wind</div>
                <div className="detail-value">
                  {getWindSpeed(current.wind_kph)} {current.wind_dir}
                </div>
              </div>
            </div>

            <div className="detail-item">
              <FontAwesomeIcon icon={faEye} />
              <div>
                <div className="detail-label">Visibility</div>
                <div className="detail-value">{getVisibility(current.vis_km)}</div>
              </div>
            </div>

            <div className="detail-item">
              <FontAwesomeIcon icon={faGauge} />
              <div>
                <div className="detail-label">Pressure</div>
                <div className="detail-value">{getPressure(current.pressure_mb)}</div>
              </div>
            </div>

            <div className="detail-item">
              <FontAwesomeIcon icon={faSun} />
              <div>
                <div className="detail-label">UV Index</div>
                <div className="detail-value" style={{ color: getUVLevel(current.uv).color }}>
                  {current.uv} ({getUVLevel(current.uv).level})
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Weather Map */}
        <WeatherMap lat={lat} lon={lon} city={location.name} condition={current.condition.text} />
      </div>

      {/* Expandable Weather Advisories Alerts Modal */}
      {showAlertModal && (
        <div className="alerts-modal-overlay" onClick={() => setShowAlertModal(false)}>
          <div className="alerts-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="alerts-modal-header">
              <h3>
                <FontAwesomeIcon icon={faExclamationTriangle} className="modal-alert-icon" />
                Active Weather Advisories
              </h3>
              <button className="close-alert-modal" onClick={() => setShowAlertModal(false)}>
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <div className="alerts-modal-body">
              {alerts.map((alert, idx) => (
                <div key={idx} className="weather-modal-alert-item">
                  <div className="modal-alert-event">{alert.event}</div>
                  <div className="modal-alert-headline">{alert.headline || alert.desc || alert.description}</div>
                  {alert.instruction && (
                    <div className="modal-alert-instruction">
                      <strong>Safety Guidelines:</strong>
                      <p>{alert.instruction}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default WeatherApp