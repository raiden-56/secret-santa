export const THEME_KEY = 'ss-theme'

/** Runs before first paint so dark mode never flashes. */
export const themeScript = `try{if(localStorage.getItem('${THEME_KEY}')==='dark')document.documentElement.classList.add('dark')}catch(e){}`
