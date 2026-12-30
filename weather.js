const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("The weather service is unavailable. Please try again.");
  return response.json();
}

export function formatPlace(place) {
  return [place.name, place.admin1, place.admin2, place.country]
    .filter(Boolean)
    .join(", ");
}

export function describeCondition(code) {
  if (code === 0) return "Clear";
  if (code >= 1 && code <= 3) return "Cloudy";
  if (code >= 45 && code <= 48) return "Foggy";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rainy";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "Snowy";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code >= 95 && code <= 99) return "Thunderstorms";
  return "Conditions unavailable";
}

export async function searchLocations(locationText, countryCode = "US") {
  if (countryCode === "US" && /^\d/.test(locationText) && !/^\d{5}$/.test(locationText)) {
    throw new Error("Enter a valid 5-digit U.S. ZIP code.");
  }
  const searchUrl = new URL(GEOCODING_URL);
  searchUrl.searchParams.set("name", locationText);
  searchUrl.searchParams.set("count", "20");
  searchUrl.searchParams.set("language", "en");
  if (countryCode) searchUrl.searchParams.set("countryCode", countryCode);

  const places = await getJson(searchUrl);
  if (!places.results?.length) {
    if (countryCode === "US" && /^\d{5}$/.test(locationText)) {
      throw new Error("No U.S. location found for that ZIP code. Check the five digits.");
    }
    throw new Error("Location not found. Try a city and state or a ZIP code.");
  }
  return places.results;
}

export async function getNearbyPlaceLabel(latitude, longitude) {
  const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
  url.searchParams.set("latitude", latitude);
  url.searchParams.set("longitude", longitude);
  url.searchParams.set("localityLanguage", "en");
  const response = await fetch(url);
  if (!response.ok) throw new Error("Nearby city lookup is unavailable.");
  const location = await response.json();
  const city = location.city || location.locality;
  if (!city) throw new Error("Nearby city name is unavailable.");
  return [city, location.principalSubdivision, location.countryName]
    .filter(Boolean)
    .join(", ");
}
export async function getWeather(place) {
  const forecastUrl = new URL(FORECAST_URL);
  forecastUrl.searchParams.set("latitude", place.latitude);
  forecastUrl.searchParams.set("longitude", place.longitude);
  forecastUrl.searchParams.set("current", "temperature_2m,apparent_temperature,precipitation,weather_code");
  forecastUrl.searchParams.set("hourly", "temperature_2m,precipitation_probability,weather_code");
  forecastUrl.searchParams.set("temperature_unit", "fahrenheit");
  forecastUrl.searchParams.set("precipitation_unit", "inch");
  forecastUrl.searchParams.set("timezone", "auto");
  forecastUrl.searchParams.set("forecast_days", "1");

  const forecast = await getJson(forecastUrl);
  if (!forecast.current || !forecast.hourly) {
    throw new Error("Weather data is incomplete. Please try again.");
  }

  const remainingHours = forecast.hourly.time
    .map((time, index) => ({
      time,
      temperature: forecast.hourly.temperature_2m[index],
      rainChance: forecast.hourly.precipitation_probability[index],
      weatherCode: forecast.hourly.weather_code[index],
    }))
    .filter((hour) => hour.time > forecast.current.time);

  return {
    place: formatPlace(place),
    current: forecast.current,
    remainingHours,
  };
}



