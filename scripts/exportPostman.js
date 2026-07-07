import * as dotenv from 'dotenv';
dotenv.config();

import { swaggerSpec } from '../src/config/swagger.js';
import fs from 'fs';

// Export OpenAPI spec as JSON
fs.writeFileSync('./sillix-academy-api.json', JSON.stringify(swaggerSpec, null, 2));
console.log('✅ sillix-academy-api.json exported successfully');
console.log('Import this file into Postman:');
console.log('  File → Import → Upload Files → select sillix-academy-api.json');
