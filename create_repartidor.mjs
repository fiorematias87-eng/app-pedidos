import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const envFile = readFileSync(resolve(process.cwd(), '.env.local'), 'utf8');
const env = Object.fromEntries(
  envFile
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [key, ...rest] = line.split('=');
      return [key.trim(), rest.join('=')];
    })
);

const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error('Missing VITE environment variables');
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const usuario = 'delivery_test';
const pin = '1234';
const nombre = 'Test Repartidor';
const telefono = '+5491123456789';

const main = async () => {
  const { data: existingData, error: existingError } = await supabase
    .from('repartidores')
    .select('*')
    .eq('usuario', usuario)
    .maybeSingle();

  if (existingError) {
    console.error('Error querying repartidor:', existingError);
    process.exit(1);
  }

  let repartidor;
  if (existingData) {
    const { data, error } = await supabase
      .from('repartidores')
      .update({ nombre, telefono, estado: 'disponible', activo: true, pin })
      .eq('id', existingData.id)
      .select()
      .single();

    if (error) {
      console.error('Error updating repartidor:', error);
      process.exit(1);
    }

    repartidor = data;
    console.log('Updated existing repartidor:', repartidor);
  } else {
    const { data, error } = await supabase
      .from('repartidores')
      .insert({ usuario, pin, nombre, telefono, estado: 'disponible', activo: true })
      .select()
      .single();

    if (error) {
      console.error('Error inserting repartidor:', error);
      process.exit(1);
    }

    repartidor = data;
    console.log('Created repartidor:', repartidor);
  }
};

main().catch((error) => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
