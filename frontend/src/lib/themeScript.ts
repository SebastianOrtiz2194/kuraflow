export const THEME_KEY = 'theme';
export const DARK_QUERY = '(prefers-color-scheme: dark)';

/** Runs in the page before the first paint, so the page never flashes in the other theme. */
export const themeScript = `(function(){var c=null;try{c=localStorage.getItem('${THEME_KEY}')}catch(e){}
var d=c==='dark'||(c!=='light'&&matchMedia('${DARK_QUERY}').matches);
document.documentElement.dataset.theme=d?'dark':'light'})()`;
