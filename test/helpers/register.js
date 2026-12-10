// Swaps the transfer libraries for fakes (preloaded with --import for the CLI).
import { register } from 'module';

register('./hooks.js', import.meta.url);
