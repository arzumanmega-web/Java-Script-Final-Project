const api_Key = "ad223d3afcab8bf22763be976c6c7ba7";
const base_URL = "https://api.themoviedb.org/3";
const img_URL = "https://image.tmdb.org/t/p/w500";
const fallback_Poster = "https://placehold.co/500x750/161922/94a3b8?text=No+Poster";

const favorit_Key = "onlineCinemaPortal_Favorites";
const recent_Key = "onlineCinemaPortal_Recent";
const local_OCM_Recent = "http://localhost:3005/recent";
const local_OCM_Favorites = "http://localhost:3004/favorites";


const moviesGrid = document.querySelector("#movies-grid");
const sectionTitle = document.querySelector("#section-title");
const resultsCount = document.querySelector("#results-count");
const statusBanner = document.querySelector("#status-banner");

const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const clearSearchBtn = document.querySelector("#clear-search-btn");
const genreFilter = document.querySelector("#genre-filter");
const sortSelect = document.querySelector("#sort-select");

const viewAllBtn = document.querySelector("#view-all-btn");
const viewFavBtn = document.querySelector("#view-fav-btn");
const favCountEl = document.querySelector("#fav-count");
const loadMoreBtn = document.querySelector("#load-more-btn");

const hoverPreview = document.querySelector("#hover-preview");
const previewTitle = document.querySelector("#preview-title");
const previewRating = document.querySelector("#preview-rating");
const previewVotes = document.querySelector("#preview-votes");
const previewOverview = document.querySelector("#preview-overview");
const previewGenres = document.querySelector("#preview-genres");
const previewCategory = document.querySelector("#preview-category");

const dialog = document.querySelector("#movie-dialog");
const closeDialogBtn = document.querySelector("#close-dialog-btn");
const dialogCloseBtn = document.querySelector("#dialog-close-btn");
const dialogFavBtn = document.querySelector("#dialog-fav-btn");
const trailerBox = document.querySelector("#trailer-box");
const trailerPlayer = document.querySelector("#trailer-player");
const trailerExternalLink = document.querySelector("#trailer-external-link");

const movieTemplate = document.querySelector("#movie-template");
const recentTemplate = document.querySelector("#recent-template");
const recentSection = document.querySelector("#recent-section");
const recentList = document.querySelector("#recent-list");
const clearRecentBtn = document.querySelector("#clear-recent-btn");

let allMovies = [];
let currentPage = 1;
let activeView = "all";
let activeModalMovie = null;
let isSyncingHistory = false;
let draggedMovie = null;
let setTimeOut_statusBanner;



class Movie {
    constructor(raw) {
        this.id = String(raw.id);
        this.title = raw.title || raw.name || "Untitled Movie";
        this.date = raw.release_date || raw.date || "H/N/A";
        this.genreIds = raw.genreIds || raw.genre_ids || [];
        this.genre = raw.genre || formatGenres(this.genreIds);
        this.rating = Number(raw.rating ?? raw.vote_average) || 0;
        this.voteCount = Number(raw.voteCount ?? raw.vote_count) || 0;


        if (raw.poster && raw.poster.startsWith("http")) {
            this.poster = raw.poster;
        } else if (raw.poster_path) {
            this.poster = `${img_URL}${raw.poster_path}`;
        } else {
            this.poster = fallback_Poster;
        }

        this.description = raw.description || raw.overview || "No overview available.";
        this.category = raw.category || "Movies";
    }
}

function getGenreName(genreId) {
    switch (Number(genreId)) {
        case 28:
            return "Action";
        case 12:
            return "Adventure";
        case 16:
            return "Animation";
        case 35:
            return "Comedy";
        case 80:
            return "Crime";
        case 99:
            return "Documentary";
        case 18:
            return "Drama";
        case 10751:
            return "Family";
        case 14:
            return "Fantasy";
        case 36:
            return "History";
        case 27:
            return "Horror";
        case 10402:
            return "Music";
        case 9648:
            return "Mystery";
        case 10749:
            return "Romance";
        case 878:
            return "Science Fiction";
        case 10770:
            return "TV Movie";
        case 53:
            return "Thriller";
        case 10752:
            return "War";
        case 37:
            return "Western";

        case 10759:
            return "Action & Adventure";
        case 10762:
            return "Kids";
        case 10763:
            return "News";
        case 10764:
            return "Reality";
        case 10765:
            return "Sci-Fi & Fantasy";
        case 10766:
            return "Soap";
        case 10767:
            return "Talk";
        case 10768:
            return "War & Politics";
        default:
            return "Unknown Genre";
    }
}


function formatGenres(genreIds) {
    if (!Array.isArray(genreIds) || genreIds.length === 0) {
        return "Unknown Genre";
    }
    return genreIds.map(id => getGenreName(id)).join(", ");
}


function getFavorites() {
    try {
        const raw = localStorage.getItem(favorit_Key);
        if (raw) {
            return JSON.parse(raw);
        }
    } catch {
    }

    try {
        const try_raw = getMoviesFromJson(local_OCM_Favorites);
        return try_raw ? JSON.parse(try_raw) : [];
    } catch {
        return [];
    }
}



function saveFavorites(favorites) {
    saveMoviesToJson(favorites, local_OCM_Favorites);
    localStorage.setItem(favorit_Key, JSON.stringify(favorites));
}



function isFavoriteMovie(movieId) {
    return getFavorites().some(fav => String(fav.id) === String(movieId));
}



function toggleFavoriteMovie(movie) {
    const favorites = getFavorites();
    const exists = favorites.some(fav => String(fav.id) === String(movie.id));

    if (exists) {
        const updated = favorites.filter(fav => String(fav.id) !== String(movie.id));
        saveFavorites(updated);
        return { isFavorite: false, favorites: updated };
    }

    const updated = [...favorites, movie];
    saveFavorites(updated);
    return { isFavorite: true, favorites: updated };
}


function getRecentlyViewed() {
    try {
        const raw = localStorage.getItem(recent_Key);
        if (raw) {
            return JSON.parse(raw);
        }
    } catch {
    }

    try {
        const try_raw = getMoviesFromJson(local_OCM_Recent);
        return try_raw ? JSON.parse(try_raw) : [];
    } catch {
        return [];
    }
}



function addRecentlyViewed(movie) {
    const current = getRecentlyViewed().filter(item => String(item.id) !== String(movie.id));
    const updated = [movie, ...current].slice(0, 10);
    localStorage.setItem(recent_Key, JSON.stringify(updated));
    saveMoviesToJson(updated, local_OCM_Recent);
    return updated;
}



function clearRecentlyViewed() {
    localStorage.removeItem(recent_Key);
    saveMoviesToJson([], local_OCM_Recent);
}


function setStatus(message, type = "info") {
    if (!message) {
        statusBanner.hidden = true;
        statusBanner.textContent = "";
        statusBanner.className = "status-banner";
        return;
    }
    statusBanner.hidden = false;
    statusBanner.textContent = message;
    console.log(type);
    statusBanner.className = `status-banner ${type}`;
}



function updateFavBadge() {
    favCountEl.textContent = String(getFavorites().length);
}



async function fetchMovies({ page = 1, query = "", append = false } = {}) {
    setStatus("Loading movies...", "info");

    try {
        const trimmedQuery = query.trim();
        const endpoint = trimmedQuery.length >= 2
            ? `${base_URL}/search/movie?api_key=${api_Key}&language=en-US&query=${encodeURIComponent(trimmedQuery)}&page=${page}`
            : `${base_URL}/movie/popular?api_key=${api_Key}&language=en-US&page=${page}`;

        const response = await fetch(endpoint);

        if (!response.ok) {
            throw new Error(`API request failed (${response.status})`);
        }

        const data = await response.json();

        const parsedMovies = (data.results || []).map(item => new Movie(item));

        allMovies = append ? [...allMovies, ...parsedMovies] : parsedMovies;
        currentPage = page;
        applyFiltersAndRender();
    } catch (err) {
        console.error("Movie fetch error:", err);

        try {
            const rawJson = getMoviesFromJson(local_OCM_Favorites);
            const localData = rawJson ? JSON.parse(rawJson) : null;
            if (localData) {
                const items = Array.isArray(localData) ? localData : (localData.results || []);
                allMovies = items.map(item => new Movie(item));
                setStatus("Showing local movies.json data (API unavailable or key missing).", "empty");
                applyFiltersAndRender();
                return;
            }
        } catch {
        }

        allMovies = [];
        moviesGrid.replaceChildren();
        setStatus("Could not load movies. Please check your TMDB API key or internet connection.", "error");
    }
}



function getFilteredMovies() {
    const sourceList = activeView === "favorites" ? getFavorites() : allMovies;
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedGenre = genreFilter.value;
    const sortMode = sortSelect.value;

    let filtered = sourceList.filter(movie => {
        const matchesSearch =
            searchTerm.length < 2 || movie.title.toLowerCase().includes(searchTerm);

        const matchesGenre =
            !selectedGenre ||
            (Array.isArray(movie.genreIds) && movie.genreIds.map(String).includes(selectedGenre)) ||
            movie.genre.toLowerCase().includes(selectedGenre.toLowerCase());

        return matchesSearch && matchesGenre;
    });
    if (sortMode === "rating-desc") {
        filtered = [...filtered].sort((a, b) => b.rating - a.rating);
    } else if (sortMode === "rating-asc") {
        filtered = [...filtered].sort((a, b) => a.rating - b.rating);
    } else if (sortMode === "Latest") {
        filtered = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (sortMode === "Oldest") {
        filtered = [...filtered].sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    return filtered;
}



function applyFiltersAndRender() {
    const visibleMovies = getFilteredMovies();

    sectionTitle.textContent = activeView === "favorites"
        ? "My Favorites"
        : searchInput.value.trim().length >= 2
            ? `Search Results: "${searchInput.value.trim()}"`
            : "Popular Movies";

    resultsCount.textContent = `${visibleMovies.length} movie(s)`;
    loadMoreBtn.hidden = activeView === "favorites" || searchInput.value.trim().length >= 2;

    moviesGrid.replaceChildren();

    if (visibleMovies.length === 0) {
        setStatus("Film not found.", "empty");
        return;
    }

    if (!statusBanner.classList.contains("error")) {
        setStatus("", "info");
    }

    const cards = visibleMovies.map(movie => createMovieCard(movie));
    moviesGrid.append(...cards);
}


function createMovieCard(movie) {
    const fragment = movieTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".movie-card");
    const posterImg = fragment.querySelector(".movie-poster");
    const favBtn = fragment.querySelector(".card-fav-btn");
    const dateEl = fragment.querySelector(".movie-date");
    const votesEl = fragment.querySelector(".movie-votes");
    const ratingEl = fragment.querySelector(".movie-rating");
    const titleEl = fragment.querySelector(".movie-title");
    const genreEl = fragment.querySelector(".movie-genre");



    card.dataset.id = movie.id;
    card.classList.add("animate__animated", "animate__fadeIn");

    posterImg.src = movie.poster;
    posterImg.alt = `${movie.title} poster`;
    posterImg.addEventListener("error", () => {
        posterImg.src = fallback_Poster;
    }, { once: true });

    dateEl.textContent = movie.date;
    votesEl.textContent = `💬 ${movie.voteCount}`;
    ratingEl.textContent = `★ ${movie.rating.toFixed(1)}`;
    titleEl.textContent = movie.title;
    genreEl.textContent = movie.genre;

    syncCardFavoriteButton(favBtn, movie.id);

    favBtn.addEventListener("click", event => {
        event.stopPropagation();
        const result = toggleFavoriteMovie(movie);
        updateFavBadge();
        syncCardFavoriteButton(favBtn, movie.id);

        if (activeView === "favorites" && !result.isFavorite) {
            applyFiltersAndRender();
        }

        const fav = isFavoriteMovie(movie.id);

        const movieToAdd =
            allMovies.find(m => String(m.id) === String(movie.id)) ||
            getFavorites().find(m => String(m.id) === String(movie.id)) ||
            movie;

        clearTimeout(setTimeOut_statusBanner);

        if (fav) {
            setStatus(`"${movieToAdd.title}" added to favorites.`, "add");
            setTimeOut_statusBanner = setTimeout(() => {
                if (statusBanner.textContent === `"${movieToAdd.title}" added to favorites.`) {
                    setStatus("", "info");
                }
            }, 2200);
        }
        else {
            setStatus(`"${movieToAdd.title}" removed to favorites.`, "remove");
            setTimeOut_statusBanner = setTimeout(() => {
                if (statusBanner.textContent === `"${movieToAdd.title}" removed to favorites.`) {
                    setStatus("", "info");
                }
            }, 2200);


        }



    });

    ////////
    posterImg.draggable = false;

    card.addEventListener("dragstart", event => {
        hideHoverPreview();
        draggedMovie = movie;
        card.classList.add("is-dragging");
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = "copy";
            event.dataTransfer.setData("text/plain", String(movie.id));
        }
    });

    card.addEventListener("dragend", () => {
        draggedMovie = null;
        card.classList.remove("is-dragging");
        viewFavBtn.classList.remove("drag-over");
    });
    ////////

    card.addEventListener("mouseenter", () => showHoverPreview(movie, card));
    card.addEventListener("mouseleave", hideHoverPreview);

    card.addEventListener("click", () => {
        hideHoverPreview();
        openMovieModal(movie, { pushUrl: true });
    });

    return card;
}


function syncCardFavoriteButton(button, movieId) {
    const fav = isFavoriteMovie(movieId);
    button.classList.toggle("is-favorite", fav);
    button.textContent = fav ? "♥" : "♡";
    button.title = fav ? "Remove from Favorites" : "Add to Favorites";


}



function showHoverPreview(movie, cardElement) {
    previewTitle.textContent = movie.title;
    previewRating.textContent = movie.rating.toFixed(1);
    previewVotes.textContent = `${movie.voteCount.toLocaleString()} votes`;
    previewOverview.textContent = movie.description;
    previewGenres.textContent = movie.genre;
    previewCategory.textContent = movie.category;

    hoverPreview.hidden = false;
    const rect = cardElement.getBoundingClientRect();
    positionHoverPreview({ clientX: rect.right + 12, clientY: rect.top }, cardElement);
}


function positionHoverPreview(event, cardElement) {
    if (hoverPreview.hidden) return;
    const cardRect = cardElement.getBoundingClientRect();
    const previewRect = hoverPreview.getBoundingClientRect();
    const gap = 12;

    let left = cardRect.right + gap;
    if (left + previewRect.width > window.innerWidth - 12) {
        left = Math.max(12, cardRect.left - previewRect.width - gap);
    }

    let top = event.clientY - 20;
    if (top + previewRect.height > window.innerHeight - 12) {
        top = Math.max(12, window.innerHeight - previewRect.height - 12);
    }
    if (top < 12) top = 12;

    hoverPreview.style.left = `${left}px`;
    hoverPreview.style.top = `${top}px`;
}



function hideHoverPreview() {
    hoverPreview.hidden = true;
}


async function openMovieModal(movie, { pushUrl = true } = {}) {
    activeModalMovie = movie;

    document.querySelector("#dialog-title").textContent = movie.title;
    document.querySelector("#dialog-poster").src = movie.poster;
    document.querySelector("#dialog-poster").alt = movie.title;
    document.querySelector("#dialog-date").textContent = movie.date;
    document.querySelector("#dialog-rating").textContent = movie.rating.toFixed(1);
    document.querySelector("#dialog-votes").textContent = movie.voteCount;
    document.querySelector("#dialog-genres").textContent = movie.genre;
    document.querySelector("#dialog-description").textContent = movie.description;

    syncDialogFavoriteButton();
    addRecentlyViewed(movie);
    renderRecentlyViewed();

    trailerBox.hidden = true;
    trailerPlayer.src = "";
    trailerExternalLink.href = "#";

    try {
        const res = await fetch(`${base_URL}/movie/${movie.id}/videos?api_key=${api_Key}&language=en-US`);

        if (res.ok) {
            const videoData = await res.json();
            const trailer = (videoData.results || []).find(
                v => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser")
            );
            if (trailer) {
                trailerPlayer.src = `https://www.youtube.com/embed/${trailer.key}`;
                trailerExternalLink.href = `https://www.youtube.com/watch?v=${trailer.key}`;
                trailerBox.hidden = false;
            }
        }
    } catch {

    }

    if (pushUrl && !isSyncingHistory) {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set("movie", movie.id);
        window.history.pushState({ movieId: movie.id }, "", nextUrl.toString());
    }

    if (!dialog.open) {
        dialog.showModal();
    }
}


function syncDialogFavoriteButton() {
    if (!activeModalMovie) return;
    const fav = isFavoriteMovie(activeModalMovie.id);
    dialogFavBtn.classList.toggle("is-favorite", fav);
    dialogFavBtn.textContent = fav ? "♥ Remove from Favorites" : "♡ Add to Favorites";

}



function closeMovieModal({ syncUrl = true } = {}) {
    trailerPlayer.src = "";
    trailerBox.hidden = true;

    if (dialog.open) {
        dialog.close();
    }
    activeModalMovie = null;

    if (syncUrl && !isSyncingHistory) {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.delete("movie");
        window.history.pushState({}, "", nextUrl.toString());
    }
}


function renderRecentlyViewed() {
    const items = getRecentlyViewed();
    recentList.replaceChildren();

    if (items.length === 0) {
        recentSection.hidden = true;
        return;
    }

    recentSection.hidden = false;
    const chips = items.map(movie => {
        const fragment = recentTemplate.content.cloneNode(true);
        const chip = fragment.querySelector(".recent-chip");
        chip.textContent = `${movie.title} (${movie.date})`;
        chip.addEventListener("click", () => openMovieModal(movie, { pushUrl: true }));
        return chip;
    });

    recentList.append(...chips);
}


searchForm.addEventListener("submit", event => {
    event.preventDefault();
    const val = searchInput.value.trim();

    if (val.length === 1) {
        setStatus("Search requires at least 2 characters.", "empty");
        return;
    }

    activeView = "all";
    viewAllBtn.classList.add("active-view");
    viewFavBtn.classList.remove("active-view");
    fetchMovies({ page: 1, query: val, append: false });
});


searchInput.addEventListener("input", () => {
    const val = searchInput.value.trim();
    if (val === "") {
        setStatus("", "info");
        if (activeView === "all") {
            fetchMovies({ page: 1, query: "", append: false });
        } else {
            applyFiltersAndRender();
        }
    }
});


clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    genreFilter.value = "";
    sortSelect.value = "default";
    setStatus("", "info");
    if (activeView === "all") {
        fetchMovies({ page: 1, query: "", append: false });
    } else {
        applyFiltersAndRender();
    }
});


genreFilter.addEventListener("change", applyFiltersAndRender);
sortSelect.addEventListener("change", applyFiltersAndRender);


viewAllBtn.addEventListener("click", () => {
    activeView = "all";
    viewAllBtn.classList.add("active-view");
    viewFavBtn.classList.remove("active-view");
    applyFiltersAndRender();
});


viewFavBtn.addEventListener("click", () => {
    activeView = "favorites";
    viewFavBtn.classList.add("active-view");
    viewAllBtn.classList.remove("active-view");
    applyFiltersAndRender();
});


////////
viewFavBtn.addEventListener("dragenter", event => {
    event.preventDefault();
    viewFavBtn.classList.add("drag-over");
});


viewFavBtn.addEventListener("dragover", event => {
    event.preventDefault();
    if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy";
    }
    viewFavBtn.classList.add("drag-over");
});



viewFavBtn.addEventListener("dragleave", () => {
    viewFavBtn.classList.remove("drag-over");
});


viewFavBtn.addEventListener("drop", event => {
    event.preventDefault();
    viewFavBtn.classList.remove("drag-over");

    const draggedId = event.dataTransfer ? event.dataTransfer.getData("text/plain") : "";
    const movieToAdd =
        draggedMovie ||
        allMovies.find(m => String(m.id) === String(draggedId)) ||
        getFavorites().find(m => String(m.id) === String(draggedId));

    if (!movieToAdd) return;

    if (isFavoriteMovie(movieToAdd.id)) {
        setStatus("This movie has already been added to favorites.", "empty");
        setTimeout(() => {
            if (statusBanner.textContent === "This movie has already been added to favorites.") {
                setStatus("", "info");
            }
        }, 2500);
        return;
    }

    const updatedFavorites = [...getFavorites(), new Movie(movieToAdd)];
    saveFavorites(updatedFavorites);
    updateFavBadge();

    const targetCard = moviesGrid.querySelector(`.movie-card[data-id="${movieToAdd.id}"]`);
    if (targetCard) {
        const cardFavBtn = targetCard.querySelector(".card-fav-btn");
        if (cardFavBtn) {
            syncCardFavoriteButton(cardFavBtn, movieToAdd.id);
        }
    }

    if (activeView === "favorites") {
        applyFiltersAndRender();
    }

    setStatus(`"${movieToAdd.title}" added to favorites.`, "add");
    setTimeout(() => {
        if (statusBanner.textContent === `"${movieToAdd.title}" added to favorites.`) {
            setStatus("", "info");
        }
    }, 2200);
});


loadMoreBtn.addEventListener("click", () => {
    fetchMovies({ page: currentPage + 1, query: searchInput.value.trim(), append: true });
});


dialogFavBtn.addEventListener("click", () => {
    if (!activeModalMovie) return;
    toggleFavoriteMovie(activeModalMovie);
    updateFavBadge();
    syncDialogFavoriteButton();
    applyFiltersAndRender();

    const fav = isFavoriteMovie(activeModalMovie.id);
    const movieToAdd =
        allMovies.find(m => String(m.id) === String(activeModalMovie.id)) ||
        getFavorites().find(m => String(m.id) === String(activeModalMovie.id)) ||
        activeModalMovie;

    clearTimeout(setTimeOut_statusBanner);

    if (fav) {
        setStatus(`"${movieToAdd.title}" added to favorites.`, "add");
        setTimeOut_statusBanner = setTimeout(() => {
            if (statusBanner.textContent === `"${movieToAdd.title}" added to favorites.`) {
                setStatus("", "info");
            }
        }, 2200);
    }
    else {
        setStatus(`"${movieToAdd.title}" removed to favorites.`, "remove");
        setTimeOut_statusBanner = setTimeout(() => {
            if (statusBanner.textContent === `"${movieToAdd.title}" removed to favorites.`) {
                setStatus("", "info");
            }
        }, 2200);


    }

});


closeDialogBtn.addEventListener("click", () => closeMovieModal({ syncUrl: true }));
dialogCloseBtn.addEventListener("click", () => closeMovieModal({ syncUrl: true }));
dialog.addEventListener("cancel", () => closeMovieModal({ syncUrl: true }));

clearRecentBtn.addEventListener("click", () => {
    clearRecentlyViewed();
    renderRecentlyViewed();
});

window.addEventListener("popstate", async () => {
    isSyncingHistory = true;
    const params = new URLSearchParams(window.location.search);
    const movieId = params.get("movie");

    if (!movieId) {
        closeMovieModal({ syncUrl: false });
        isSyncingHistory = false;
        return;
    }

    let target =
        allMovies.find(m => String(m.id) === String(movieId)) ||
        getFavorites().find(m => String(m.id) === String(movieId));

    if (!target) {
        try {
            const res = await fetch(`${base_URL}/movie/${movieId}?api_key=${api_Key}&language=en-US`);
            if (res.ok) {
                const raw = await res.json();
                target = new Movie({
                    id: raw.id,
                    title: raw.title,
                    date: raw.release_date ? raw.release_date.slice(0, 4) : "H/N/A",
                    genreIds: (raw.genres || []).map(g => g.id),
                    genre: formatGenres((raw.genres || []).map(g => g.id)),
                    rating: raw.vote_average,
                    voteCount: raw.vote_count,
                    poster: raw.poster_path ? `${img_URL}${raw.poster_path}` : fallback_Poster,
                    description: raw.overview
                });
            }
        } catch {
        }
    }

    if (target) {
        await openMovieModal(target, { pushUrl: false });
    }
    isSyncingHistory = false;
});


updateFavBadge();
renderRecentlyViewed();
fetchMovies({ page: 1 }).then(() => {
    const params = new URLSearchParams(window.location.search);
    const initialMovieId = params.get("movie");
    if (initialMovieId) {
        const found = allMovies.find(m => String(m.id) === String(initialMovieId));
        if (found) {
            openMovieModal(found, { pushUrl: false });
        }
    }
});

async function saveMoviesToJson(moviesArray, local_URL) {
    const response = await fetch(local_URL, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ list: moviesArray })
    });
    return await response.json();
}
function getMoviesFromJson(local_URL) {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", local_URL, false);
    xhr.send();

    if (xhr.status < 200 || xhr.status >= 300) {
        throw new Error(`HTTP ${xhr.status}`);
    }

    const data = JSON.parse(xhr.responseText);
    return JSON.stringify(data.list ?? []);
}