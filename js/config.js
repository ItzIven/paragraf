// Zentrale Einstellungen. Nach dem Anlegen des Supabase-Projekts hier eintragen
// (Project Settings → API). Der "anon"-Schlüssel ist für den Browser gedacht und
// darf öffentlich sein; geschützt wird über Login + Row Level Security.
export const CONFIG = {
  appName: 'Paragraf',
  version: '0.11.0',
  supabaseUrl: 'https://trycnqallazglihkkbfy.supabase.co',      // z. B. 'https://abcdefgh.supabase.co'
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRyeWNucWFsbGF6Z2xpaGtrYmZ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3OTAyNTYsImV4cCI6MjExMTM2NjI1Nn0.WfCD7plMzpUeuP9WPX2PnBWAOQ3wpnlCVNA92ZcG7nI',  // langer Schlüssel "anon public"
  faecher: [
    { id: 'AO',   name: 'Abgabenordnung' },
    { id: 'ESt',  name: 'Einkommensteuer' },
    { id: 'USt',  name: 'Umsatzsteuer' },
    { id: 'BdG',  name: 'Besteuerung der Gesellschaften' },
    { id: 'BilR', name: 'Bilanzsteuerrecht' },
  ],
  // Gebündelte (öffentliche) Inhalte. Echte Inhalte aus Skripten/Klausuren
  // kommen nur über Supabase nach dem Login (siehe docs/INHALTE.md).
  // Selbst geschriebene Übungsfälle (öffentlich)
  faelle: ['content/faelle/ao.json'],
  bundledContent: ['content/demo/ao.json'],
};

export const hasSync = () => Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);
