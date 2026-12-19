import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useAlertStore } from '../../store/alertStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useMapStore } from '../../store/mapStore';
import { useSocketStore } from '../../store/socketStore';
import api from '../../services/api';
import styles from './TopBar.module.css';

export default function TopBar() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { notifications, markNotificationRead } = useAlertStore();
  const { theme, setTheme } = useSettingsStore();
  const { mapMode } = useSettingsStore();
  const { flyTo, setSearchedPlace } = useMapStore();
  const { connected } = useSocketStore();
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [placeSearchUnavailable, setPlaceSearchUnavailable] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const searchRef = useRef(null);
  const skipSearchRef = useRef(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      setSearchOpen(false);
      return undefined;
    }
    const query = search.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setSearchLoading(false);
      setSearchOpen(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      setSearchOpen(true);
      const [placeResponse, recordResponse] = await Promise.allSettled([
        api.get('/geography/places/search', { params: { q: query }, signal: controller.signal }),
        api.get('/analytics/search', { params: { q: query }, signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;

      const places = placeResponse.status === 'fulfilled' && placeResponse.value.data.success
        ? placeResponse.value.data.data.places || []
        : [];
      setPlaceSearchUnavailable(placeResponse.status !== 'fulfilled' || placeResponse.value.data.data?.available === false);
      const records = recordResponse.status === 'fulfilled' && recordResponse.value.data.success
        ? recordResponse.value.data.data || []
        : [];
      const validRecords = records.filter((result) => Number.isFinite(Number(result.lat)) && Number.isFinite(Number(result.lng)));
      setSuggestions([...places, ...validRecords].slice(0, 10));
      setActiveSuggestion(0);
      setSearchLoading(false);
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!searchRef.current?.contains(event.target)) setSearchOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, []);

  const selectSuggestion = (result) => {
    const lat = Number(result.lat);
    const lng = Number(result.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    flyTo(lng, lat, result.type === 'place' && ['country', 'region'].includes(result.placeType) ? 7 : 14);
    setSearchedPlace({ ...result, lat, lng });
    const selectedLabel = result.label || result.name || '';
    if (selectedLabel !== search) {
      skipSearchRef.current = true;
      setSearch(selectedLabel);
    }
    setSearchOpen(false);
    searchRef.current?.querySelector('input')?.blur();
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (suggestions.length) selectSuggestion(suggestions[activeSuggestion] || suggestions[0]);
  };

  const handleSearchKeyDown = (event) => {
    if (!searchOpen || !suggestions.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveSuggestion((index) => (index + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveSuggestion((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === 'Escape') {
      setSearchOpen(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  const mapStatus = (() => {
    if (mapMode === 'osm') return { label: 'Map: OSM (Online)', className: styles.online };
    if (mapMode === 'maptiler') return { label: 'Map: MapTiler (Local)', className: styles.local };
    if (!navigator.onLine) return { label: 'Map: Offline (Network)', className: styles.offline };
    return { label: 'Map: MBTiles (Offline)', className: styles.offline };
  })();

  return (
    <header className={styles.topbar}>
      <div className={styles.left}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>◉</span>
          <span className={styles.logoText}>Global Analytics</span>
        </div>
        <form className={styles.search} onSubmit={handleSearchSubmit} ref={searchRef} role="search">
          <span className={styles.searchIcon} aria-hidden="true">⌕</span>
          <input
            type="search"
            placeholder="Search places, cities, events, assets..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setSearchOpen(true); }}
            onFocus={() => suggestions.length && setSearchOpen(true)}
            onKeyDown={handleSearchKeyDown}
            aria-label="Search places and map records"
            aria-autocomplete="list"
            aria-expanded={searchOpen}
            aria-controls="map-search-suggestions"
          />
          {searchLoading && <span className={styles.searchLoading} aria-label="Searching" />}
          {searchOpen && search.trim().length >= 2 && (
            <div className={styles.suggestions} id="map-search-suggestions" role="listbox" aria-label="Search suggestions">
              {searchLoading && suggestions.length === 0 ? (
                <div className={styles.searchMessage}>Searching places…</div>
              ) : suggestions.length ? suggestions.map((result, index) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={index === activeSuggestion}
                  key={`${result.type}-${result.id}-${result.lat}-${result.lng}`}
                  className={`${styles.suggestion} ${index === activeSuggestion ? styles.suggestionActive : ''}`}
                  onMouseEnter={() => setActiveSuggestion(index)}
                  onClick={() => selectSuggestion(result)}
                >
                  <span className={styles.suggestionPin} aria-hidden="true">●</span>
                  <span className={styles.suggestionText}>
                    <strong>{result.name || result.label}</strong>
                    <small>{result.label && result.label !== result.name ? result.label : result.type === 'place' ? result.placeType : result.type}</small>
                  </span>
                </button>
              )) : (
                <div className={styles.searchMessage}>
                  {placeSearchUnavailable
                    ? 'Place search is not configured; no matching platform records were found.'
                    : 'No matching places or map records found.'}
                </div>
              )}
              <div className={styles.searchFooter}>
                {placeSearchUnavailable ? 'Place lookup unavailable • platform records only' : 'Search places and records'}
              </div>
            </div>
          )}
        </form>
      </div>

      <div className={styles.right}>
        <span className={`${styles.status} ${connected ? styles.online : styles.offline}`}>
          {connected ? '● Live' : '○ Offline'}
        </span>
        <span className={`${styles.status} ${mapStatus.className}`} title={`Map mode: ${mapMode}`}>
          {mapStatus.label}
        </span>

        <div className={styles.dropdown}>
          <button className={styles.iconBtn} onClick={() => setShowNotifications(!showNotifications)}>
            🔔
            {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
          </button>
          {showNotifications && (
            <div className={styles.dropdownMenu}>
              <div className={styles.dropdownHeader}>Notifications</div>
              {notifications.length === 0 ? (
                <div className={styles.empty}>No notifications</div>
              ) : (
                notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.id}
                    className={`${styles.notifItem} ${!n.isRead ? styles.unread : ''}`}
                    onClick={() => markNotificationRead(n.id)}
                  >
                    <strong>{n.title}</strong>
                    <span>{n.severity}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <button className={styles.iconBtn} onClick={toggleTheme} title="Toggle theme">
          {theme === 'dark' ? '☀' : '☾'}
        </button>

        <div className={styles.dropdown}>
          <button className={styles.profileBtn} onClick={() => setShowProfile(!showProfile)}>
            <span className={styles.avatar}>{user?.firstName?.[0] || 'U'}</span>
            <span>{user?.firstName} {user?.lastName}</span>
          </button>
          {showProfile && (
            <div className={styles.dropdownMenu}>
              <div className={styles.profileInfo}>
                <strong>{user?.firstName} {user?.lastName}</strong>
                <span>{user?.Role?.name || 'User'}</span>
                <span className={styles.email}>{user?.email}</span>
              </div>
              <button onClick={() => { navigate('/profile'); setShowProfile(false); }}>Profile</button>
              <button onClick={() => { navigate('/settings'); setShowProfile(false); }}>Settings</button>
              <button onClick={handleLogout} className={styles.logoutBtn}>Logout</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
