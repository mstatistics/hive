import { createContext } from 'svelte';

// Whether this is kiosk mode, for pages and components. The root layout sets it, so don't
// work it out anywhere else. It's read through a getter because `?frame` changes it after
// the page loads.
export const [getKiosk, setKiosk] = createContext<{ readonly current: boolean }>();
