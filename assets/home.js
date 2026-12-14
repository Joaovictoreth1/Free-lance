import { setupMenu } from './menu.js';
import { setupScene, setupChapters } from './scene.js';
import { setupPreferences } from './preferences.js';
import { registerOffline } from './pwa.js';
import { setupServiceComparison } from './service-comparison.js';

setupMenu();
setupPreferences();
setupChapters();
setupScene();
setupServiceComparison();
registerOffline();
