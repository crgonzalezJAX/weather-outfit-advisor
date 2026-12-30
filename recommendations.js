// These are starter rules in °F. We can adjust the cutoffs after trying real locations.
function outfitFor(temperature, isKid) {
  if (temperature < 32) {
    return isKid
      ? "Warm coat, sweater, long pants, hat, and gloves."
      : "Winter coat, warm layers, long pants, hat, and gloves.";
  }
  if (temperature < 50) {
    return isKid
      ? "Jacket, long sleeves, long pants, and closed-toe shoes."
      : "Jacket or warm sweater, long pants, and closed-toe shoes.";
  }
  if (temperature < 65) {
    return isKid
      ? "Light jacket or hoodie, long pants, and closed-toe shoes."
      : "Light layer, long pants, and comfortable shoes.";
  }
  if (temperature < 80) {
    return "T-shirt, comfortable bottoms, and comfortable shoes.";
  }
  return "Light, breathable clothes and comfortable shoes.";
}

function isSnow(code) {
  return (code >= 71 && code <= 77) || code === 85 || code === 86;
}

export function getRecommendations(weather) {
  const current = weather.current;
  // The feels-like temperature accounts for conditions such as wind and humidity.
  const feelsLike = current.apparent_temperature;
  const later = weather.remainingHours;
  const laterLow = later.length ? Math.min(...later.map((hour) => hour.temperature)) : null;
  const laterRainChance = later.length
    ? Math.max(...later.map((hour) => hour.rainChance ?? 0))
    : 0;
  const snowLater = later.some((hour) => isSnow(hour.weatherCode));
  const snowNow = isSnow(current.weather_code);
  const rainNow = (current.weather_code >= 51 && current.weather_code <= 67) ||
    (current.weather_code >= 80 && current.weather_code <= 82);
  const wetNow = current.precipitation > 0 || rainNow || snowNow;

  const adult = [outfitFor(feelsLike, false)];
  const kids = [outfitFor(feelsLike, true)];
  const pack = [];

  if (wetNow) {
    adult.push(snowNow ? "Wear shoes with good grip for the snow." : "Add a rain jacket or umbrella.");
    kids.push(snowNow ? "Add warm, water-resistant outerwear." : "Add a rain jacket and water-resistant shoes.");
  }

  if (snowLater && !snowNow) {
    pack.push("Snow is possible later: bring warm, water-resistant outerwear.");
  } else if (laterRainChance >= 40 && !wetNow) {
    pack.push("Rain is possible later: bring a rain jacket or umbrella.");
  }
  if (laterLow !== null && laterLow <= feelsLike - 10) {
    pack.push("It may feel cooler later: bring an extra layer.");
  }
  if (feelsLike >= 80) {
    pack.push("Bring water for time outdoors.");
  }
  if (pack.length === 0) {
    pack.push("No extra layers or rain gear suggested by today's forecast.");
  }

  return { adult, kids, pack };
}




