export interface Movie {
  value?: MovieResponse;
  adult: boolean;
  backdrop_path: string;
  id: number;
  title: string;
  original_language: string;
  original_title: string;
  overview: string;
  poster_path: string;
  media_type: string;
  genre_ids: number[];
  popularity: number;
  release_date: string;
  video: boolean;
  vote_average: number;
  vote_count: number;
}

export interface MovieResponse {
  page: number;
  results: Movie[];
  total_pages: number;
  total_results: number;
}

export interface Genre {
  id: number;
  name: string;
}

export type MediaType = 'movie' | 'tv';

export interface MovieDetails {
  adult: boolean;
  backdrop_path: string;
  belongs_to_collection: null | {
    id: number;
    name: string;
    poster_path: string | null;
    backdrop_path: string | null;
  };
  budget: number;
  genres: Genre[];
  homepage: string;
  id: number;
  imdb_id: string;
  original_language: string;
  original_title: string;
  overview: string;
  popularity: number;
  poster_path: string;
  production_companies: {
    id: number;
    logo_path: string;
    name: string;
    origin_country: string;
  }[];
  production_countries: {
    iso_3166_1: string;
    name: string;
  }[];
  release_date: string;
  revenue: number;
  runtime: number;
  spoken_languages: {
    english_name: string;
    iso_639_1: string;
    name: string;
  }[];
  status: string;
  tagline: string;
  title: string;
  video: boolean;
  vote_average: number;
  vote_count: number;
}

export interface Actor {
  adult: boolean;
  gender: number;
  id: number;
  known_for: Movie[];
  known_for_department: string;
  name: string;
  popularity: number;
  profile_path: string;
}

export interface ActorDetails extends Actor {
  also_known_as: string[];
  biography: string;
  birthday: string;
  deathday: string;
  homepage: string;
  imdb_id: string;
  place_of_birth: string;
}

export interface ActorImages {
  profiles: {
    aspect_ratio: number;
    file_path: string;
    height: number;
    iso_639_1: string;
    vote_average: number;
    vote_count: number;
    width: number;
  }[];
  id: number;
}

export interface ActorResponse {
  page: number;
  results: Actor[];
  total_pages: number;
  total_results: number;
}

export interface ActorCombinedCredits {
  cast: (Movie | TVShowType)[];
  crew: (TVShowType | Movie)[];
}

export interface Cast extends Actor {
  character: string;
  credit_id: string;
  order: number;
}

export interface Crew extends Actor {
  character: string;
  credit_id: string;
  job: string;
}

export interface MovieCredit {
  id: number;
  cast: Cast[];
  crew: Crew[];
}

export interface Image {
  aspect_ratio: number;
  height: number;
  iso_639_1: null | string;
  file_path: string;
  vote_average: number;
  vote_count: number;
  width: number;
}

export interface MovieImages {
  backdrops: Image[];
  id: number;
  logos: Image[];
  posters: Image[];
}

export interface MovieVideo {
  id: string;
  iso_639_1: string;
  iso_3166_1: string;
  key: string;
  name: string;
  site: string;
  size: number;
  type: string;
  official?: boolean;
}

export interface TrailerVideo {
  id: string;
  key: string;
  name: string;
  type: string;
  site: string;
  size: number;
  official: boolean;
}

export interface TVShowType {
  adult: boolean;
  backdrop_path: string;
  id: number;
  name: string;
  original_language: string;
  original_title: string;
  overview: string;
  poster_path: string;
  media_type: string;
  genre_ids: number[];
  popularity: number;
  release_date: string;
  first_air_date?: string;
  video: boolean;
  vote_average: number;
  vote_count: number;
}

export interface TVShowDetails {
  external_ids?: { imdb_id?: string | null };
  backdrop_path: string;
  created_by: {
    id: number;
    credit_id: string;
    name: string;
    gender: number;
    profile_path: string;
  }[];
  episode_run_time: number[];
  first_air_date: string;
  genres: Genre[];
  homepage: string;
  id: number;
  in_production: boolean;
  languages: string[];
  last_air_date: string;
  last_episode_to_air: {
    air_date: string;
    episode_number: number;
    id: number;
    name: string;
    overview: string;
    production_code: string;
    season_number: number;
    still_path: string;
    vote_average: number;
    vote_count: number;
    runtime: number;
    show_id: number;
  };
  name: string;
  next_episode_to_air: null | object;
  networks: {
    name: string;
    id: number;
    logo_path: string;
    origin_country: string;
  }[];
  number_of_episodes: number;
  number_of_seasons: number;
  origin_country: string[];
  original_language: string;
  original_name: string;
  overview: string;
  popularity: number;
  poster_path: string;
  production_companies: {
    id: number;
    logo_path: string;
    name: string;
    origin_country: string;
  }[];
  production_countries: {
    iso_3166_1: string;
    name: string;
  }[];
  seasons: {
    air_date: string;
    episode_count: number;
    id: number;
    name: string;
    overview: string;
    poster_path: string;
    season_number: number;
  }[];
  spoken_languages: {
    english_name: string;
    iso_639_1: string;
    name: string;
  }[];
  status: string;
  tagline: string;
  type: string;
  vote_average: number;
  vote_count: number;
}

export interface TVShowResponse {
  page: number;
  results: TVShowType[];
  total_pages: number;
  total_results: number;
}

export interface Episode {
  air_date: string;
  crew: {
    id: number;
    credit_id: string;
    name: string;
    department: string;
    job: string;
    profile_path: string;
  }[];
  episode_number: number;
  runtime: number;
  guest_stars: {
    id: number;
    name: string;
    credit_id: string;
    character: string;
    order: number;
    profile_path: string;
  }[];
  name: string;
  overview: string;
  id: number;
  production_code: string;
  season_number: number;
  still_path: string;
  vote_average: number;
  vote_count: number;
}

export interface TVShowSeasonDetails {
  _id: string;
  air_date: string;
  episodes: Episode[];
  name: string;
  overview: string;
  id: number;
  poster_path: string;
  season_number: number;
}

export interface SearchMovie {
  id: number;
  title?: string;
  original_title?: string;
  poster_path: string | null;
  original_language?: string;
  vote_average?: number;
  release_date?: string;
  genre_ids?: number[];
  adult?: boolean;
  media_type?: string;
}

export interface SearchShow {
  id: number;
  name?: string;
  original_name?: string;
  poster_path: string | null;
  original_language?: string;
  vote_average?: number;
  first_air_date?: string;
  genre_ids?: number[];
  media_type?: string;
}

export interface SearchPerson {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department?: string;
  media_type?: string;
}
