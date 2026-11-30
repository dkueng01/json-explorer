# JSON Explorer

JSON Explorer zeigt Arrays mit JSON-Objekten als filter- und sortierbare Tabelle an. Die Verarbeitung läuft im Browser.

## Lokal starten

```bash
npm ci
npm run dev
```

Öffne [localhost:3000](http://localhost:3000).

## Benutzung

1. Füge JSON in **Input JSON** ein oder lade das **Beispiel**. Der Explorer erkennt auch Arrays in verschachtelten API-Antworten wie `$.data.users`.
2. Wähle bei **Array** die gewünschte Liste aus. Die Tabelle bildet aus den Feldern aller Objekte die Spalten. Ein Strich kennzeichnet ein fehlendes Feld, `null` einen expliziten Nullwert.
3. Klicke zum Sortieren auf einen Spaltenkopf und öffne das Filtersymbol für Textsuche, Zahlenvergleiche oder eine Auswahl einzelner Werte. Mehrere Spaltenfilter lassen sich kombinieren.
4. Klicke auf eine Zeilennummer oder eine verschachtelte Zelle, um den JSON-Wert und seinen Pfad zu sehen. Größere Tabellen sind in Seiten mit je 50 Zeilen aufgeteilt.

Über **Ansicht** lassen sich Layout und Sichtbarkeit der Fenster einstellen. Der Browser speichert diese Ansichtseinstellungen.

## Stack

Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Monaco Editor und TanStack Table.

`npm run build` erstellt den Produktionsbuild. `npm start` startet ihn lokal.
