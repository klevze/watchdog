// Preloaded with --import so the spawned CLI gets the fake SFTP client.
import { register } from 'module';

register('./hooks.js', import.meta.url);
