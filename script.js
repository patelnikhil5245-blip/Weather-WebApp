/* --------------- Weather Web App  --------------------- */
let show = document.getElementById("show");
let search = document.getElementById("search");
let cityVal = document.getElementById("city");
let locationBtn = document.getElementById("location");
let themeToggle = document.getElementById("themeToggle");
let forecastContainer = document.getElementById("forecast");

// Make sure you have your own key.
let key = "2f745fa85d563da5adb87b6cd4b81caf";
const THEME_KEY = 'weatherTheme';

function showLoading() {
  show.innerHTML = `<h3 class="loading">Loading weather... Please wait.</h3>`;
  forecastContainer.innerHTML = '';
  const locationName = document.getElementById('location-name');
  const conditionText = document.getElementById('condition-text');
  const temperature = document.getElementById('temperature');
  const highlow = document.getElementById('highlow');

  if (locationName) locationName.textContent = 'Loading...';
  if (conditionText) conditionText.textContent = 'Fetching weather';
  if (temperature) temperature.innerHTML = '...';
  if (highlow) highlow.textContent = '';
}

function showError(message) {
  show.innerHTML = `<h3 class="error">${message}</h3>`;
  forecastContainer.innerHTML = '';
  const locationName = document.getElementById('location-name');
  const conditionText = document.getElementById('condition-text');
  const temperature = document.getElementById('temperature');
  const highlow = document.getElementById('highlow');

  if (locationName) locationName.textContent = 'Unable to load';
  if (conditionText) conditionText.textContent = message;
  if (temperature) temperature.innerHTML = '--';
  if (highlow) highlow.textContent = '';
}

function formatTemperature(value) {
  return `${Math.round(value)}&#176;C`;
}

function getLocalDateKey(timestamp, timezoneOffset) {
  const date = new Date(timestamp * 1000 + timezoneOffset * 1000);
  return `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
}

function getTodaysMinMax(list, timezoneOffset) {
  const todayKey = getLocalDateKey(Date.now() / 1000, timezoneOffset);
  const temps = list
    .filter((item) => getLocalDateKey(item.dt, timezoneOffset) === todayKey)
    .map((item) => ({ min: item.main.temp_min, max: item.main.temp_max }));

  if (temps.length === 0) return null;

  return temps.reduce(
    (acc, next) => ({
      min: Math.min(acc.min, next.min),
      max: Math.max(acc.max, next.max),
    }),
    { min: temps[0].min, max: temps[0].max }
  );
}

function formatLocationTime(timestamp, timezoneOffset) {
  const date = new Date(timestamp * 1000 + timezoneOffset * 1000);
  return date.toLocaleString(undefined, {
    timeZone: 'UTC',
    weekday: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

let timeInterval = null;
let manualTheme = false;

function getFormattedLocalTime(timestamp, timezoneOffset) {
  const date = new Date(timestamp * 1000 + timezoneOffset * 1000);
  return date.toLocaleString(undefined, {
    timeZone: 'UTC',
    weekday: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function getTimeMode(timezoneOffset) {
  const date = new Date(Date.now() + timezoneOffset * 1000);
  const hour = date.getUTCHours();
  return hour >= 6 && hour < 18 ? 'light' : 'dark';
}

function updateLocalTimeDisplay(timezoneOffset) {
  const weatherTime = document.querySelector('.weather-time');
  if (weatherTime) weatherTime.textContent = getFormattedLocalTime(Date.now() / 1000, timezoneOffset);
}

function startTimeDetection(timezoneOffset) {
  updateLocalTimeDisplay(timezoneOffset);
  if (timeInterval) clearInterval(timeInterval);
  timeInterval = setInterval(() => updateLocalTimeDisplay(timezoneOffset), 60000);
}

function applyAutoTheme(timezoneOffset) {
  if (manualTheme) return;
  setTheme(getTimeMode(timezoneOffset));
}

function pickForecastDays(list, timezoneOffset) {
  const map = new Map();

  list.forEach((item) => {
    const date = new Date((item.dt + timezoneOffset) * 1000);
    const dayKey = date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    const hour = date.getHours();

    if (!map.has(dayKey) || Math.abs(hour - 12) < Math.abs(map.get(dayKey).hour - 12)) {
      map.set(dayKey, {
        label: dayKey,
        icon: item.weather[0].icon,
        condition: item.weather[0].main,
        temp: item.main.temp,
        hour,
        ts: item.dt,
      });
    }
  });

  return Array.from(map.values())
    .sort((a, b) => a.ts - b.ts)
    .slice(0, 5);
}

function renderForecast(forecastData, timezoneOffset) {
  if (!forecastData || !forecastData.list) {
    forecastContainer.innerHTML = '';
    return;
  }

  const days = pickForecastDays(forecastData.list, timezoneOffset);
  forecastContainer.innerHTML = days
    .map((day) => `
      <article class="forecast-card">
        <h3>${day.label}</h3>
        <img src="https://openweathermap.org/img/wn/${day.icon}@4x.png" alt="${day.condition}" />
        <p class="forecast-temp">${formatTemperature(day.temp)}</p>
        <p class="forecast-condition">${day.condition}</p>
      </article>
    `)
    .join('');
}

function renderWeather(data, forecastData, useLocation = false) {
  let minTemp = data.main.temp_min;
  let maxTemp = data.main.temp_max;

  if (forecastData && forecastData.list) {
    const dayRange = getTodaysMinMax(forecastData.list, data.timezone);
    if (dayRange) {
      minTemp = dayRange.min;
      maxTemp = dayRange.max;
    }
  }

  const locationName = document.getElementById('location-name');
  const conditionText = document.getElementById('condition-text');
  const temperature = document.getElementById('temperature');
  const highlow = document.getElementById('highlow');
  const humidity = document.getElementById('humidity');
  const wind = document.getElementById('wind');
  const pressure = document.getElementById('pressure');
  const weatherIcon = document.getElementById('weather-icon');
  const locationLabel = document.querySelector('.location-label');
  const weatherTime = document.querySelector('.weather-time');

  if (locationName) locationName.textContent = data.name;
  if (conditionText) conditionText.textContent = `${data.weather[0].main} · ${data.weather[0].description}`;
  if (temperature) temperature.innerHTML = formatTemperature(data.main.temp);
  if (highlow) highlow.innerHTML = `H: ${formatTemperature(maxTemp)} &nbsp; L: ${formatTemperature(minTemp)}`;
  if (humidity) humidity.textContent = `${data.main.humidity}%`;
  if (wind) wind.textContent = `${data.wind.speed} m/s`;
  if (pressure) pressure.textContent = `${data.main.pressure} hPa`;
  if (weatherTime) startTimeDetection(data.timezone);
  applyAutoTheme(data.timezone);
  if (weatherIcon) {
    weatherIcon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png`;
    weatherIcon.alt = data.weather[0].description;
  }
  setWeatherLabel(useLocation, data.name);

  if (show) show.innerHTML = '';
  cityVal.value = data.name;
  renderForecast(forecastData, data.timezone);
}

function fetchJson(url, onError) {
  return fetch(url)
    .then((resp) => resp.json())
    .catch(() => {
      showError(onError);
      throw new Error(onError);
    });
}

function loadWeatherResult(data, forecastData, useLocation = false) {
  if (data.cod && data.cod !== 200) {
    showError(data.message ? data.message : 'City not found. Please try again.');
    return;
  }
  renderWeather(data, forecastData, useLocation);
}

function setWeatherLabel(useLocation, cityName) {
  const locationLabel = document.querySelector('.location-label');
  if (locationLabel) {
    locationLabel.textContent = useLocation ? `Weather near ${cityName}` : `${cityName} weather overview`;
  }
}

function setTheme(theme) {
  document.body.classList.toggle('light', theme === 'light');
  themeToggle.innerHTML = theme === 'light' ? '<ion-icon class="icon" name="sunny"></ion-icon>' : '<ion-icon class="icon" name="moon"></ion-icon>';
  localStorage.setItem(THEME_KEY, theme);
}

function toggleTheme() {
  manualTheme = true;
  const isLight = document.body.classList.toggle('light');
  setTheme(isLight ? 'light' : 'dark');
}

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  manualTheme = Boolean(savedTheme);
  setTheme(savedTheme === 'light' ? 'light' : 'dark');
}

function getWeather() {
  let cityValue = cityVal.value.trim();
  if (cityValue.length == 0) {
    showError('Please enter a city name');
    return;
  }

  showLoading();
  let currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityValue)}&appid=${key}&units=metric`;

  fetchJson(currentUrl, 'Unable to fetch weather. Please check your connection.')
    .then((data) => {
      if (data.cod && data.cod !== 200) {
        showError('City not found. Please try again.');
        return;
      }
      const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${data.coord.lat}&lon=${data.coord.lon}&appid=${key}&units=metric`;
      fetchJson(forecastUrl, 'Unable to load forecast data.')
        .then((forecast) => loadWeatherResult(data, forecast))
        .catch(() => loadWeatherResult(data, null));
    })
    .catch(() => {});
}

function getWeatherByLocation() {
  if (!navigator.geolocation) {
    showError('Geolocation is not supported by your browser.');
    getWeather();
    return;
  }

  showLoading();
  navigator.geolocation.getCurrentPosition(
    (position) => {
      let lat = position.coords.latitude;
      let lon = position.coords.longitude;
      let currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${key}&units=metric`;

      fetchJson(currentUrl, 'Unable to fetch weather. Please check your connection.')
        .then((data) => {
          if (data.cod && data.cod !== 200) {
            showError('Unable to fetch current location weather.');
            return;
          }
          cityVal.value = data.name;
          const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${key}&units=metric`;
          fetchJson(forecastUrl, 'Unable to load forecast data.')
            .then((forecast) => loadWeatherResult(data, forecast, true))
            .catch(() => loadWeatherResult(data, null, true));
        })
        .catch(() => {
          showError('Unable to load weather from your location.');
        });
    },
    () => {
      showError('Location access denied. Please allow location permission.');
      getWeather();
    },
    { enableHighAccuracy: true, timeout: 15000 }
  );
}

search.addEventListener('click', getWeather);
themeToggle.addEventListener('click', toggleTheme);
locationBtn.addEventListener('click', getWeatherByLocation);
window.addEventListener('load', () => {
  loadTheme();
  getWeatherByLocation();
});
