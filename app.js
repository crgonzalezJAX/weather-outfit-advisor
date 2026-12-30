import { getWeather, searchLocations, formatPlace, describeCondition, getNearbyPlaceLabel } from "./weather.js";
import { getRecommendations } from "./recommendations.js";
import { setupRain } from "./weather-effects.js";

const locationForm = document.querySelector("#location-form");
const locationInput = document.querySelector("#location");
const countryScope = document.querySelector("#country-scope");
const useLocationButton = document.querySelector("#use-location");
const choiceForm = document.querySelector("#choice-form");
const placeSelect = document.querySelector("#place-select");
const status = document.querySelector("#status");
const locationSummary = document.querySelector("#location-summary");
const weatherHeading = document.querySelector("#weather-heading");
const weatherResults = document.querySelector("#weather-results");
const adultResults = document.querySelector("#adult-results");
const kidsResults = document.querySelector("#kids-results");
const packResults = document.querySelector("#pack-results");

let places = [];
let searchVersion = 0;
setupRain();

function showLines(container, lines) {
  container.replaceChildren(...lines.map((line) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    return paragraph;
  }));
}

function clearResults() {
  for (const container of [weatherResults, adultResults, kidsResults, packResults]) {
    showLines(container, []);
  }
}

function startNewLookup() {
  searchVersion += 1;
  document.body.dataset.weather = "sunny";
  choiceForm.hidden = true;
  places = [];
  status.textContent = "";
  locationSummary.textContent = "";
  weatherHeading.textContent = "Today's weather";
  clearResults();
}

function weatherTheme(code) {
  if (code >= 95) return "stormy";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snowy";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rainy";
  if (code >= 2 && code <= 48) return "cloudy";
  return "sunny";
}
function showWeather(weather) {
  document.body.dataset.weather = weatherTheme(weather.current.weather_code);
  const laterTemperatures = weather.remainingHours.map((hour) => hour.temperature);
  const laterRainChances = weather.remainingHours.map((hour) => hour.rainChance ?? 0);
  const weatherLines = [
    `${Math.round(weather.current.temperature_2m)}°F now`,
    `Feels like ${Math.round(weather.current.apparent_temperature)}°F`,
    `Conditions: ${describeCondition(weather.current.weather_code)}`,
  ];
  if (laterTemperatures.length) {
    weatherLines.push(`Later today: ${Math.round(Math.min(...laterTemperatures))}–${Math.round(Math.max(...laterTemperatures))}°F`);
    weatherLines.push(`Highest chance of precipitation later: ${Math.max(...laterRainChances)}%`);
  }

  const advice = getRecommendations(weather);
  showLines(weatherResults, weatherLines);
  showLines(adultResults, advice.adult);
  showLines(kidsResults, advice.kids);
  showLines(packResults, advice.pack);
}

async function loadWeather(place, version, fromDevice = false) {
  status.textContent = "Loading weather...";
  clearResults();
  try {
    const nearbyCity = fromDevice
      ? getNearbyPlaceLabel(place.latitude, place.longitude).catch(() => null)
      : Promise.resolve(null);
    const [weather, label] = await Promise.all([getWeather(place), nearbyCity]);
    if (version !== searchVersion) return;

    showWeather(weather);
    if (fromDevice) {
      locationSummary.textContent = label
        ? `Current location detected near ${label}.`
        : "Current location detected; nearby city name unavailable.";
    } else {
      weatherHeading.textContent = `Today's weather in ${formatPlace(place)}`;
    }
    status.textContent = "";
  } catch (error) {
    if (version === searchVersion) status.textContent = error.message;
  }
}

locationInput.addEventListener("input", startNewLookup);
countryScope.addEventListener("change", startNewLookup);

locationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const location = locationInput.value.trim();
  if (!location) return;

  startNewLookup();
  const thisSearch = searchVersion;
  status.textContent = "Finding location...";

  try {
    const foundPlaces = await searchLocations(location, countryScope.value);
    if (thisSearch !== searchVersion) return;

    if (foundPlaces.length === 1) {
      loadWeather(foundPlaces[0], thisSearch);
      return;
    }

    places = foundPlaces;
    const placeholder = new Option("Choose a city or area", "");
    placeSelect.replaceChildren(placeholder, ...places.map((place, index) =>
      new Option(formatPlace(place), String(index))
    ));
    placeSelect.value = "";
    choiceForm.hidden = false;
    status.textContent = "Choose a location below. If yours is missing, add a state or country to the search.";
  } catch (error) {
    if (thisSearch === searchVersion) status.textContent = error.message;
  }
});

choiceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const place = places[Number(placeSelect.value)];
  if (!place || placeSelect.value === "") return;
  loadWeather(place, searchVersion);
});

useLocationButton.addEventListener("click", () => {
  startNewLookup();
  locationInput.value = "";
  const thisSearch = searchVersion;
  if (!navigator.geolocation) {
    status.textContent = "This browser does not support location access.";
    return;
  }
  status.textContent = "Waiting for location permission...";
  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (thisSearch !== searchVersion) return;
      loadWeather({
        name: "Your current location",
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }, thisSearch, true);
    },
    () => {
      if (thisSearch === searchVersion) {
        status.textContent = "Location unavailable. Check your browser permission or search by city or ZIP code.";
      }
    },
    { timeout: 10000 }
  );
});



