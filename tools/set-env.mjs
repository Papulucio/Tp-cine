import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/environments/environment.ts';
const url = process.env['SUPABASE_URL'];
const key = process.env['SUPABASE_ANON_KEY'];

if (url || key) {
  let source = readFileSync(file, 'utf8');
  if (url) source = source.replace(/supabaseUrl: '[^']*'/, `supabaseUrl: '${url}'`);
  if (key) source = source.replace(/supabaseAnonKey: '[^']*'/, `supabaseAnonKey: '${key}'`);
  writeFileSync(file, source);
}
