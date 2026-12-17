import { createApp } from './server/app.js';
import { getDatabase } from './server/database.js';

export default createApp(getDatabase);
