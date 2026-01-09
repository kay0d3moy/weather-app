const ddlUnits = document.querySelector("#ddlUnits");
const ddlDay = document.querySelector("#ddlDay");
const txtSearch = document.querySelector("#txtSearch");
const btnSearch = document.querySelector("#btnSearch");
const dvCityCountry = document.querySelector("#dvCityCountry");
const dvCurrDate = document.querySelector("#dvCurrDate");
const dvCurrTemp = document.querySelector("#dvCurrTemp");
const pFeelsLike = document.querySelector("#pFeelsLike");
const pHumidity = document.querySelector("#pHumidity");
const pWind = document.querySelector("#pWind");
const pPrecipitation = document.querySelector("#pPrecipitation");

let cityName, countryName, weatherData;
const DEFAULT_LOCATION_SEARCH = "Lagos, Nigeria";

async function getGeoData(searchLocation = DEFAULT_LOCATION_SEARCH) {
  // Use the provided searchLocation or default if none provided
  let search = txtSearch.value || searchLocation;

  document.body.classList.add("loading");

  const url = `https://nominatim.openstreetmap.org/search?q=${search}&format=jsonv2&addressdetails=1`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }

    const result = await response.json();
    // Check if result is empty (no location found)
    if (result.length === 0) {
      console.error("No location found for the search query.");
      return;
    }

    let lat = result[0].lat;
    let lon = result[0].lon;

    loadLocationData(result);
    getWeatherData(lat, lon);
  } catch (error) {
    console.error(error.message);
    document.body.classList.remove("loading");
  }
}

function loadLocationData(locationData) {
  let location = locationData[0].address;
  cityName = location.city;
  countryName = location.country_code.toUpperCase();

  let dateOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
    weekday: "long",
  };

  let currDate = new Intl.DateTimeFormat("en-US", dateOptions).format(
    new Date()
  );

  dvCityCountry.textContent = `${cityName}, ${countryName}`;
  dvCurrDate.textContent = currDate;
}

async function getWeatherData(lat, lon) {
  let tempUnit = "celsius";
  let windUnit = "kmh";
  let precipUnit = "mm";

  // New variables to hold display units
  let tempDisplayUnit = "°C";
  let windDisplayUnit = "km/h";
  let precipDisplayUnit = "mm";

  if (ddlUnits.value === "F") {
    tempUnit = "fahrenheit";
    windUnit = "mph";
    precipUnit = "inch";

    // Set display units for Fahrenheit
    tempDisplayUnit = "°F";
    windDisplayUnit = "mph";
    precipDisplayUnit = "in";
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min&hourly=temperature_2m,weather_code&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m&wind_speed_unit=${windUnit}&temperature_unit=${tempUnit}&precipitation_unit=${precipUnit}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }

    weatherData = await response.json();
    console.log(weatherData);
    loadHourlyForecast(weatherData);

    // Pass the units to the display function
    loadCurrentWeather(
      weatherData,
      tempDisplayUnit,
      windDisplayUnit,
      precipDisplayUnit
    );
    loadDailyForecast(weatherData, tempDisplayUnit);
    loadHourlyForecast(weatherData, tempDisplayUnit);
    document.body.classList.remove("loading");
  } catch (error) {
    console.error(error.message);
    document.body.classList.remove("loading");
  }
}

// Update loadCurrentWeather to accept units
function loadCurrentWeather(data, tempUnit, windUnit, precipUnit) {
  // Update the HTML for the current temperature with the unit symbol
  dvCurrTemp.innerHTML =
    Math.round(data.current.temperature_2m) + tempUnit.replace("°", ""); // The HTML already has &deg;

  // The HTML already has &deg; for Feels Like
  pFeelsLike.textContent = Math.round(data.current.apparent_temperature);

  // The HTML already has % for Humidity
  pHumidity.textContent = data.current.relative_humidity_2m;

  // Concatenate value and unit directly for Wind
  pWind.textContent = `${Math.round(data.current.wind_speed_10m)} ${windUnit}`;

  // Concatenate value and unit directly for Precipitation
  pPrecipitation.textContent = `${data.current.precipitation} ${precipUnit}`;
}

function loadCurrentWeather() {
  dvCurrTemp.textContent = Math.round(weatherData.current.temperature_2m);
  pFeelsLike.textContent = Math.round(weatherData.current.apparent_temperature);
  pHumidity.textContent = weatherData.current.relative_humidity_2m;
  pWind.textContent = `${
    weatherData.current.wind_speed_10m
  } ${weatherData.current_units.wind_speed_10m.replace("mp/h", "mph")}`;
  pPrecipitation.textContent = `${
    weatherData.current.precipitation
  } ${weatherData.current_units.precipitation.replace("inch", "in")}`;
}

function loadDailyForecast(data, tempDisplayUnit) {
  let daily = weatherData.daily;

  for (let i = 0; i < 7; i++) {
    let date = new Date(daily.time[i]);
    let dayOfWeek = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
    }).format(date);
    let dvForecastDay = document.querySelector(`#dvForecastDay${i + 1}`);
    let weatherCodeName = getWeatherCodeName(daily.weather_code[i]);
    let dailyHigh = Math.round(daily.temperature_2m_max[i]) + tempDisplayUnit;
    let dailyLow = Math.round(daily.temperature_2m_min[i]) + tempDisplayUnit;

    while (dvForecastDay.firstChild) {
      dvForecastDay.removeChild(dvForecastDay.firstChild);
    }

    addElement(
      "p",
      "daily__day-title",
      dayOfWeek,
      "",
      dvForecastDay,
      "afterbegin"
    );
    addElement(
      "img",
      "daily__day-icon",
      "",
      weatherCodeName,
      dvForecastDay,
      "beforeend"
    );
    addElement("div", "daily__day-temps", "", "", dvForecastDay, "beforeend");

    let dvDailyTemps = document.querySelector(
      `#dvForecastDay${i + 1} .daily__day-temps`
    );
    addElement(
      "p",
      "daily__day-high",
      dailyHigh,
      "",
      dvDailyTemps,
      "afterbegin"
    );
    addElement("p", "daily__day-low", dailyLow, "", dvDailyTemps, "beforeend");
  }
}

function addElement(
  tag,
  className,
  content,
  weatherCodeName,
  parentElement,
  position
) {
  const newElement = document.createElement(tag);
  newElement.setAttribute("class", className);
  if (content !== "") {
    const newContent = document.createTextNode(content);
    newElement.appendChild(newContent);
  }
  if (tag === "img") {
    newElement.setAttribute(
      "src",
      `/assets/images/icon-${weatherCodeName}.webp`
    );
    newElement.setAttribute("alt", weatherCodeName);
    newElement.setAttribute("width", "320");
    newElement.setAttribute("height", "320");
  }
  parentElement.insertAdjacentElement(position, newElement);
}

function loadHourlyForecast(data, tempDisplayUnit) {
  console.log("loadHourlyForecast()");
  let dayIndex = parseInt(ddlDay.value, 10);

  console.log(`Day ${dayIndex + 1}`);
  let firstHour = 24 * dayIndex;
  let lastHour = 24 * (dayIndex + 1) - 1;
  let weatherCodes = weatherData.hourly.weather_code;
  let temps = weatherData.hourly.temperature_2m;
  let hours = weatherData.hourly.time;
  let id = 1;

  for (let h = firstHour; h <= lastHour; h++) {
    // console.log(`hour = ${h}`);
    let weatherCodeName = getWeatherCodeName(weatherCodes[h]);
    let temp = Math.round(temps[h]) + tempDisplayUnit;
    let hour = new Date(hours[h]).toLocaleString("en-US", {
      hour: "numeric",
      hour12: true,
    });
    let dvForecastHour = document.querySelector(`#dvForecastHour${id}`);

    while (dvForecastHour.firstChild) {
      dvForecastHour.removeChild(dvForecastHour.firstChild);
    }

    // console.log(hour, weatherCodeName, temp);

    // console.log(`#dvForecastHour${id}`);
    addElement(
      "img",
      "hourly__hour-icon",
      "",
      weatherCodeName,
      dvForecastHour,
      "afterbegin"
    );
    addElement("p", "hourly__hour-time", hour, "", dvForecastHour, "beforeend");
    addElement("p", "hourly__hour-temp", temp, "", dvForecastHour, "beforeend");

    id++;
  }
}

function getHours() {
  for (let h = 0; h <= 23; h++) {
    console.log(h);
  }
}

function getWeatherCodeName(code) {
  const weatherCodes = {
    0: "sunny",
    1: "partly-cloudy",
    2: "partly-cloudy",
    3: "overcast",
    45: "fog",
    48: "fog",
    51: "drizzle",
    53: "drizzle",
    55: "drizzle",
    56: "drizzle",
    57: "drizzle",
    61: "rain",
    63: "rain",
    65: "rain",
    66: "rain",
    67: "rain",
    80: "rain",
    81: "rain",
    82: "rain",
    71: "snow",
    73: "snow",
    75: "snow",
    77: "snow",
    85: "snow",
    86: "snow",
    95: "storm",
    96: "storm",
    99: "storm",
  };

  return weatherCodes[code];
}

function populateDayOfWeek() {
  let currDate = new Date();
  let currDay;

  for (i = 0; i < 7; i++) {
    currDay = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(
      currDate
    );
    const newOption = document.createElement("option");
    const dayOfWeek = document.createTextNode(currDay);

    newOption.setAttribute("class", "hourly__select-day");
    newOption.setAttribute("value", i);
    newOption.appendChild(dayOfWeek);

    ddlDay.insertAdjacentElement("beforeend", newOption);

    currDate.setDate(currDate.getDate() + 1);
  }

  console.log(ddlDay);
}

populateDayOfWeek();
getGeoData();

btnSearch.addEventListener("click", () => getGeoData(txtSearch.value));
ddlUnits.addEventListener("change", () => getGeoData(cityName));
ddlDay.addEventListener("change", loadHourlyForecast);
