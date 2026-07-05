const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const hoursEl = document.getElementById("hours");
const minutesEl = document.getElementById("minutes");
const secondsEl = document.getElementById("seconds");
const ampmEl = document.getElementById("ampm");
const dayEl = document.getElementById("day");
const dateEl = document.getElementById("date");
const greetingEl = document.getElementById("greeting");
const timezoneEl = document.getElementById("timezone");
const temperatureEl = document.getElementById("temperature");
const cityEl = document.getElementById("city");
const statusEl = document.getElementById("status");
const locationBtnEl = document.getElementById("locationBtn");

function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const ampm = hours >= 12 ? "PM" : "AM";

    let greeting = "";
    if (hours >= 5 && hours < 12) {
        greeting = "Good Morning ☀️";
    } else if (hours >= 12 && hours < 17) {
        greeting = "Good Afternoon 🌤️";
    } else if (hours >= 17 && hours < 21) {
        greeting = "Good Evening 🌇";
    } else {
        greeting = "Good Night 🌙";
    }

    hours = hours % 12 || 12;

    hoursEl.textContent = String(hours).padStart(2, "0");
    minutesEl.textContent = String(minutes).padStart(2, "0");
    secondsEl.textContent = String(seconds).padStart(2, "0");
    ampmEl.textContent = ampm;
    dayEl.textContent = days[now.getDay()];
    dateEl.textContent = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    greetingEl.textContent = greeting;
    timezoneEl.textContent = `📍 ${Intl.DateTimeFormat().resolvedOptions().timeZone}`;
    statusEl.textContent = "LIVE";
}

async function getCityName(latitude, longitude) {
    try {
        const geoUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude.toFixed(6)}&lon=${longitude.toFixed(6)}&accept-language=en`;
        const geoResponse = await fetch(geoUrl);

        if (!geoResponse.ok) {
            throw new Error("Location lookup failed.");
        }

        const geoData = await geoResponse.json();
        const address = geoData.address || {};
        return address.city || address.town || address.village || address.hamlet || address.county || address.state || geoData.display_name || "Your Location";
    } catch (error) {
        console.warn("Reverse geocoding failed:", error);
        return "Your Location";
    }
}

async function getWeather(forceLocation = false) {
    try {
        temperatureEl.textContent = "--°C";
        cityEl.textContent = "Getting your location...";

        let latitude;
        let longitude;
        let cityName = "Your Location";

        if (navigator.geolocation && (forceLocation || !locationBtnEl.dataset.requested)) {
            try {
                const position = await new Promise((resolve, reject) => {
                    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, enableHighAccuracy: true });
                });

                latitude = position.coords.latitude;
                longitude = position.coords.longitude;
                cityName = await getCityName(latitude, longitude);
                locationBtnEl.dataset.requested = "true";
            } catch (error) {
                console.warn("Browser geolocation failed, trying IP lookup:", error);
                if (forceLocation) {
                    cityEl.textContent = "Location permission denied. Please allow it and try again.";
                }
            }
        }

        if (latitude === undefined || longitude === undefined) {
            try {
                const ipResponse = await fetch("https://ipapi.co/json/");
                if (!ipResponse.ok) {
                    throw new Error("IP location lookup failed.");
                }

                const ipData = await ipResponse.json();
                latitude = ipData.latitude;
                longitude = ipData.longitude;
                cityName = ipData.city || "Your Location";
            } catch (error) {
                console.warn("IP lookup failed:", error);
                temperatureEl.textContent = "--°C";
                cityEl.textContent = "Location unavailable";
                return;
            }
        }

        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}&current=temperature_2m&timezone=auto`;
        const weatherResponse = await fetch(weatherUrl);

        if (!weatherResponse.ok) {
            throw new Error("Weather API request failed.");
        }

        const weatherData = await weatherResponse.json();
        const temp = Math.round(weatherData.current.temperature_2m);

        temperatureEl.textContent = `${temp}°C`;
        cityEl.textContent = cityName;
    } catch (error) {
        console.error("Weather fetch failed:", error);
        temperatureEl.textContent = "--°C";
        cityEl.textContent = "Location unavailable";
    }
}

updateClock();
getWeather();

locationBtnEl.addEventListener("click", () => getWeather(true));

setInterval(updateClock, 1000);
setInterval(() => getWeather(false), 600000);
