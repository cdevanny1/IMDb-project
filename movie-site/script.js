const API_KEY = "492891af";
const API_URL = "https://www.omdbapi.com/";

// each category has a color and a list of [title, year] to ask the API for
const categories = {
  marvel: {
    name: "Marvel",
    color: "#b3201f",
    list: [["The Avengers", 2012], ["Iron Man", 2008], ["Captain America: The Winter Soldier", 2014], ["Guardians of the Galaxy", 2014], ["Doctor Strange", 2016], ["Thor: Ragnarok", 2017], ["Black Panther", 2018], ["Avengers: Infinity War", 2018], ["Avengers: Endgame", 2019], ["Spider-Man: No Way Home", 2021]],
  },
  starwars: {
    name: "Star Wars",
    color: "#1f62a8",
    list: [["Star Wars: Episode IV - A New Hope", 1977], ["Star Wars: Episode V - The Empire Strikes Back", 1980], ["Star Wars: Episode VI - Return of the Jedi", 1983], ["Star Wars: Episode I - The Phantom Menace", 1999], ["Star Wars: Episode II - Attack of the Clones", 2002], ["Star Wars: Episode III - Revenge of the Sith", 2005], ["Star Wars: Episode VII - The Force Awakens", 2015], ["Rogue One: A Star Wars Story", 2016], ["Star Wars: Episode VIII - The Last Jedi", 2017], ["Star Wars: Episode IX - The Rise of Skywalker", 2019]],
  },
  batman: {
    name: "Batman",
    color: "#4a5663",
    list: [["The Batman", 2022], ["Batman", 1989], ["Batman Returns", 1992], ["Batman Forever", 1995], ["Batman & Robin", 1997], ["Batman Begins", 2005], ["The Dark Knight", 2008], ["The Dark Knight Rises", 2012], ["Batman v Superman: Dawn of Justice", 2016], ["Joker", 2019]],
  },
  potter: {
    name: "Harry Potter",
    color: "#86601a",
    list: [["Harry Potter and the Sorcerer's Stone", 2001], ["Harry Potter and the Chamber of Secrets", 2002], ["Harry Potter and the Prisoner of Azkaban", 2004], ["Harry Potter and the Goblet of Fire", 2005], ["Harry Potter and the Order of the Phoenix", 2007], ["Harry Potter and the Half-Blood Prince", 2009], ["Harry Potter and the Deathly Hallows: Part 1", 2010], ["Harry Potter and the Deathly Hallows: Part 2", 2011], ["Fantastic Beasts and Where to Find Them", 2016]],
  },
  jurassic: {
    name: "Jurassic Park",
    color: "#37693a",
    list: [["Jurassic Park", 1993], ["The Lost World: Jurassic Park", 1997], ["Jurassic Park III", 2001], ["Jurassic World", 2015], ["Jurassic World: Fallen Kingdom", 2018], ["Jurassic World: Dominion", 2022], ["Jurassic World: Rebirth", 2025]],
  },
  halloween: {
    name: "Halloween",
    color: "#ad4a0b",
    list: [["Halloween", 1978], ["Halloween II", 1981], ["Halloween III: Season of the Witch", 1982], ["Halloween 4: The Return of Michael Myers", 1988], ["Halloween H20: 20 Years Later", 1998], ["Halloween", 2007], ["Halloween", 2018], ["Halloween Kills", 2021], ["Halloween Ends", 2022]],
  },
};

const moviesGrid = document.getElementById("moviesGrid");
const resultsInfo = document.getElementById("resultsInfo");
const sortSelect = document.getElementById("sortSelect");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const sidebar = document.getElementById("sidebar");
const hero = document.getElementById("hero");
const loadingBar = document.getElementById("loadingBar");

let movies = []; // the movies on the page right now
let isLoading = false; // stops two searches running at once
const savedCategories = {}; // remembers categories we already loaded

// ---------- getting movies from the API ----------

async function askApi(params) {
  const response = await fetch(`${API_URL}?apikey=${API_KEY}&${params}`);
  const data = await response.json();

  if (data.Response === "False") {
    if (data.Error.includes("not found")) return null;
    throw new Error(data.Error);
  }
  return data;
}

// used by the search bar
async function getMovies(searchText) {
  const data = await askApi(`type=movie&s=${encodeURIComponent(searchText)}`);
  return data ? data.Search : [];
}

// used by the sidebar: asks for every movie in the list at the same time
async function getCategory(category) {
  if (!savedCategories[category]) {
    const requests = categories[category].list.map(([title, year]) => askApi(`t=${encodeURIComponent(title)}&y=${year}`));
    const results = await Promise.all(requests);
    savedCategories[category] = results.filter((movie) => movie !== null);
  }
  return savedCategories[category];
}

// ---------- putting movies on the page ----------

// stops special characters in a title from being read as HTML
function cleanText(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
}

function movieCard(movie) {
  const title = cleanText(movie.Title);
  let poster = `<div class="movie-card__poster-placeholder">Movie Poster<br />Not Available</div>`;
  if (movie.Poster !== "N/A") {
    poster = `<img class="movie-card__img" src="${bigPoster(movie)}" alt="" />`;
  }
  return `
    <a class="movie-card" href="https://www.imdb.com/title/${cleanText(movie.imdbID)}/" target="_blank" rel="noopener">
      ${poster}
      <h2 class="movie-card__title">${title}</h2>
      <p class="movie-card__year">${cleanText(movie.Year)}</p>
    </a>`;
}

function showMovies() {
  const sorted = [...movies]; // copy the list so "Default" still works
  const sort = sortSelect.value;

  if (sort === "a-z") sorted.sort((a, b) => a.Title.localeCompare(b.Title));
  if (sort === "z-a") sorted.sort((a, b) => b.Title.localeCompare(a.Title));
  if (sort === "newest") sorted.sort((a, b) => parseInt(b.Year) - parseInt(a.Year));
  if (sort === "oldest") sorted.sort((a, b) => parseInt(a.Year) - parseInt(b.Year));

  moviesGrid.innerHTML = sorted.map(movieCard).join("");
}

function showSkeletons() {
  moviesGrid.innerHTML = `<div class="skeleton"></div>`.repeat(10);
}

// the API gives small posters, so ask for a bigger one
function bigPoster(movie) {
  return cleanText(movie.Poster.replace(/_V1_.*\.jpg$/, "_V1_SX1000.jpg"));
}

function showHero() {
  const movie = movies[0];
  if (!movie || movie.Poster === "N/A") {
    hero.innerHTML = "";
    return;
  }
  hero.innerHTML = `
    <img class="hero__backdrop" src="${bigPoster(movie)}" alt="" />
    <div class="hero__text">
      <h1 class="hero__title">${cleanText(movie.Title)}</h1>
      <p class="hero__info">${cleanText(movie.Year)} | ${cleanText(movie.Runtime)} | IMDb ${cleanText(movie.imdbRating)}</p>
      <p class="hero__plot">${cleanText(movie.Plot)}</p>
      <a class="hero__button" href="https://www.imdb.com/title/${cleanText(movie.imdbID)}/" target="_blank" rel="noopener">View on IMDb</a>
    </div>
    <img class="hero__poster" src="${bigPoster(movie)}" alt="" />`;
}

// ---------- loading a category or a search ----------

function setActiveButton(category) {
  document.querySelectorAll(".sidebar__button").forEach((button) => {
    button.classList.toggle("sidebar__button--active", button.dataset.category === category);
  });
}

async function loadCategory(category, withTransition) {
  if (isLoading) return;
  isLoading = true;
  loadingBar.classList.add("loading-bar--on");
  if (!withTransition) showSkeletons();

  // this swaps the old movies for the new ones
  function showCategory() {
    const { name, color } = categories[category];
    resultsInfo.textContent = name;
    document.body.style.setProperty("--color", color);
    setActiveButton(category);
    setBackground(category); // in effects.js
    searchInput.value = "";
    window.scrollTo(0, 0);
    showHero();
    showMovies();
  }

  try {
    movies = await getCategory(category);
    if (withTransition) {
      await playTransition(category, showCategory); // in effects.js
    } else {
      showCategory();
    }
  } catch (error) {
    showError(error);
  }

  loadingBar.classList.remove("loading-bar--on");
  isLoading = false;
}

async function searchMovies(searchText) {
  if (isLoading) return;
  isLoading = true;
  resultsInfo.textContent = "Loading...";
  setActiveButton("");
  hero.innerHTML = "";
  showSkeletons();

  try {
    movies = await getMovies(searchText);
    resultsInfo.textContent = movies.length > 0 ? `Results for "${searchText}"` : `No movies found for "${searchText}"`;
    showMovies();
  } catch (error) {
    showError(error);
  }
  isLoading = false;
}

function showError(error) {
  console.error(error);
  movies = [];
  hero.innerHTML = "";
  moviesGrid.innerHTML = "";
  resultsInfo.textContent = `Could not load movies: ${error.message}`;
}

// ---------- events ----------

searchForm.addEventListener("submit", (event) => {
  event.preventDefault(); // stops the page from refreshing
  const searchText = searchInput.value.trim();
  if (searchText) searchMovies(searchText);
});

sidebar.addEventListener("click", (event) => {
  const category = event.target.dataset.category;
  if (category) loadCategory(category, !lessMotion); // lessMotion comes from effects.js
});

sortSelect.addEventListener("change", () => {
  if (!isLoading) showMovies();
});

// if a poster link is broken, show the placeholder instead
moviesGrid.addEventListener("error", (event) => {
  if (event.target.tagName !== "IMG") return;
  event.target.outerHTML = `<div class="movie-card__poster-placeholder">Movie Poster<br />Not Available</div>`;
}, true);

loadCategory("marvel", false);
