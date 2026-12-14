import {
  getProviderCategories,
  getProviderCountries,
  getProviderList,
  getProviderMovieDetail,
  getProviderMovieDetailWithHls,
  getProviderMovies,
  getProviderMoviesByCategory,
  getProviderMoviesByCountry,
  getProviderMoviesByYear,
  getProviderRelatedMovies,
  primeMovieDetailCache,
  searchProviderMovies,
} from "./movieProvider";

export { primeMovieDetailCache };

export async function getMovies(page = 1) {
  return getProviderMovies(page);
}

export async function getMovieDetail(slug, preferredProvider = null, options) {
  return getProviderMovieDetail(slug, preferredProvider, options);
}

export async function getMovieDetailWithHls(slug, movieName = "", preferredProvider = null, options) {
  return getProviderMovieDetailWithHls(slug, movieName, preferredProvider, options);
}

export async function getMovieList(typeList, page = 1) {
  return getProviderList(typeList, page);
}

export async function searchMovies(keyword, page = 1, options) {
  return searchProviderMovies(keyword, page, options);
}

export async function getMoviesByCategory(slug, page = 1, type = "", options) {
  return getProviderMoviesByCategory(slug, page, type, options);
}

export async function getMoviesByCountry(slug, page = 1, type = "") {
  return getProviderMoviesByCountry(slug, page, type);
}

export async function getMoviesByYear(slug, page = 1) {
  return getProviderMoviesByYear(slug, page);
}

export async function getCategories() {
  return getProviderCategories();
}

export async function getCountries() {
  return getProviderCountries();
}

export async function getRelatedMovies(categorySlug, limit = 8) {
  return getProviderRelatedMovies(categorySlug, limit);
}
