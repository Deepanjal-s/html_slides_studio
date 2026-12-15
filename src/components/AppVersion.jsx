import './app-version.css';
export default function AppVersion(){
  return <span className="app-version" aria-label={`Slide Studio version ${__APP_VERSION__}`} title="App build · date and time in India Standard Time">v{__APP_VERSION__}</span>;
}
