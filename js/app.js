// Weather API configuration
const API_KEY = '48da2984192c497bbdb03009251508'; // WeatherAPI key
const BASE_URL = 'https://api.weatherapi.com/v1';

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const weatherCards = document.querySelectorAll('.weather-card');

// Get day name from date
const getDayName = (dateStr) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const date = new Date(dateStr);
    return days[date.getDay()];
};

// Get weather icon class based on condition
const getWeatherIconClass = (condition) => {
    const code = condition.code;
    // WeatherAPI condition codes mapping to Font Awesome icons
    switch (true) {
        case code === 1000: // Sunny or Clear
            return 'fas fa-sun';
        case code === 1003: // Partly cloudy
            return 'fas fa-cloud-sun';
        case [1006, 1009].includes(code): // Cloudy, Overcast
            return 'fas fa-cloud';
        case [1063, 1069, 1072, 1150, 1153, 1168, 1171].includes(code): // Light rain
            return 'fas fa-cloud-rain';
        case [1180, 1183, 1186, 1189, 1192, 1195].includes(code): // Rain
            return 'fas fa-cloud-showers-heavy';
        case [1114, 1117, 1210, 1213, 1216, 1219, 1222, 1225].includes(code): // Snow
            return 'fas fa-snowflake';
        case [1087, 1273, 1276, 1279, 1282].includes(code): // Thunder
            return 'fas fa-bolt';
        default:
            return 'fas fa-cloud';
    }
};

// Update weather card with data
const updateWeatherCard = (card, data, index) => {
    try {
        if (!card || !data) return;

        const day = card.querySelector('.day');
        const iconDiv = card.querySelector('.weather-icon');
        const condition = card.querySelector('.condition');
        
        if (!day || !iconDiv || !condition || !data.condition) return;

        // Update weather icon
        iconDiv.innerHTML = `<i class="${getWeatherIconClass(data.condition)}"></i>`;

        if (index === 0) {
            // Today's card with detailed info
            const location = card.querySelector('.location');
            const degree = card.querySelector('.degree');
            const weatherInfo = card.querySelector('.weather-info');

            if (location && data.location) {
                location.textContent = data.location;
            }

            if (degree) {
                const num = degree.querySelector('.num');
                if (num) {
                    num.textContent = Math.round(data.temp_c || data.maxtemp_c).toString();
                }
            }

            day.textContent = getDayName(data.date || new Date());
            condition.textContent = data.condition.text;

            if (weatherInfo && data.humidity && data.wind_kph && data.wind_dir) {
                weatherInfo.innerHTML = `
                    <div class="info-item">
                        <i class="fas fa-tint"></i>
                        <span>${data.humidity}%</span>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-wind"></i>
                        <span>${Math.round(data.wind_kph)}km/h</span>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-compass"></i>
                        <span>${data.wind_dir}</span>
                    </div>
                `;
            }
        } else {
            // Forecast cards
            const degreeMax = card.querySelector('.degree-max');
            const degreeMin = card.querySelector('.degree-min');

            if (degreeMax && data.maxtemp_c) {
                degreeMax.textContent = `${Math.round(data.maxtemp_c)}°C`;
            }
            if (degreeMin && data.mintemp_c) {
                degreeMin.textContent = `${Math.round(data.mintemp_c)}°`;
            }

            day.textContent = getDayName(data.date);
            condition.textContent = data.condition.text;
        }
    } catch (error) {
        console.error('Error updating weather card:', error);
    }
};

// Create notification element
const createNotification = (message, isError = false) => {
    // Remove existing notification if any
    const existingNotification = document.querySelector('.weather-notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = `weather-notification ${isError ? 'error' : 'success'}`;
    notification.textContent = message;

    // Add to DOM
    const searchWrapper = document.querySelector('.search-wrapper');
    searchWrapper.insertAdjacentElement('afterend', notification);

    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
};

// Fetch weather data
const getWeatherData = async (city) => {
    try {
        if (!city) {
            createNotification('Please enter a location', true);
            return;
        }

        const response = await fetch(
            `${BASE_URL}/forecast.json?key=${API_KEY}&q=${city}&days=3`
        );
        
        const data = await response.json();
        
        if (data.error) {
            createNotification(data.error.message || 'Location not found. Please try again.', true);
            return;
        }

        // Update today's weather
        updateWeatherCard(weatherCards[0], {
            date: data.forecast.forecastday[0].date,
            condition: data.current.condition,
            temp_c: data.current.temp_c,
            location: data.location.name,
            humidity: data.current.humidity,
            wind_kph: data.current.wind_kph,
            wind_dir: data.current.wind_dir
        }, 0);

        // Update forecast for next 2 days
        for (let i = 1; i < 3; i++) {
            const forecastDay = data.forecast.forecastday[i];
            updateWeatherCard(weatherCards[i], {
                date: forecastDay.date,
                condition: forecastDay.day.condition,
                maxtemp_c: forecastDay.day.maxtemp_c,
                mintemp_c: forecastDay.day.mintemp_c
            }, i);
        }
    } catch (error) {
        createNotification('Error fetching weather data. Please try again.', true);
        console.error('Error:', error);
    }
};

// Debounce function to limit API calls
const debounce = (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

// Event Listeners
const handleSearch = debounce((value) => {
    if (value.trim()) {
        getWeatherData(value.trim());
    }
}, 500); // 500ms delay

cityInput.addEventListener('input', (e) => {
    handleSearch(e.target.value);
});

// Set default weather data
const setDefaultWeather = () => {
    // Update the UI with Cairo as default
    getWeatherData('Cairo');
};

// Get user's location on page load
window.addEventListener('load', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;
            try {
                const response = await fetch(
                    `${BASE_URL}/forecast.json?key=${API_KEY}&q=${latitude},${longitude}&days=3`
                );
                const data = await response.json();
                if (data.error) {
                    setDefaultWeather();
                    return;
                }
                cityInput.value = data.location.name;
                getWeatherData(data.location.name);
            } catch (error) {
                setDefaultWeather();
            }
        }, () => {
            // Error callback for geolocation
            setDefaultWeather();
        });
    } else {
        setDefaultWeather();
    }
});
