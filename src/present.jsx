import AppVersion from './components/AppVersion';
import PwaStatus from './components/PwaControls';
import React,{StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import PresentationPage from './components/PresentationPage';
import './index.css';
import './presenter.css';

createRoot(document.getElementById('root')).render(<StrictMode><PresentationPage/><PwaStatus/><AppVersion/></StrictMode>);
