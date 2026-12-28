import { redirect } from 'next/navigation';

// Actors section replaced by Anime (Dec 2026). Keep old links/bookmarks
// working by sending /actors to the new section; individual /actor/[id]
// profile pages remain reachable from cast lists.
export default function ActorsPage() {
  redirect('/anime');
}
