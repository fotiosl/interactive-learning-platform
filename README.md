# Interactive Learning Platform

Eine moderne, ressourceneffiziente Lernplattform für interaktive Schulaufgaben, automatisierte Feedback-Schleifen, Probetests, KI-/Machine-Learning-Labore und Programmierübungen. Entwickelt mit **Next.js 16 (App Router)**, **React 19**, **TypeScript 7**, **ESLint 10** und **Tailwind CSS v4**.

---

## 🎯 Was die Plattform kann

### 💡 Interaktive Aufgabentypen
- **Freitext-Aufgaben (`input`)**: Automatische Auswertung von Antworten mit intelligenter Toleranz für Tippfehler, alternative Schreibweisen, Groß-/Kleinschreibung, Dezimaltrennzeichen (Komma und Punkt) sowie Maßeinheiten.
- **Satz- und Formelbau (`sentence_builder`)**: Wörter, Satzbausteine oder Rechenschritte als Kacheln interaktiv in die richtige Reihenfolge bringen (mit flexibler Erkennung aller gültigen grammatikalischen Satzstellungen).
- **Wortauswahl im Satz (`word_select`)**: Klickbare Satzbausteine zur schnellen Identifikation grammatikalischer Satzglieder (z. B. Prädikate, Verben, Adverbiale) oder Fehlerstellen direkt im Fließtext.
- **Multiple-Choice (`choice`)**: Auswahlabfragen mit didaktisch balancierten Optionen (strikte *Option Symmetry*), variierender Antwortverteilung und sofortiger visueller Rückmeldung.
- **Mathematische Rechnungen (`rechnung`)**: Strukturierte Berechnungsaufgaben mit Symbol-Tastatur, neutralem Rechenweg-Notizfeld inklusive allgemeinem **„Formel einfügen“-Menü**, schrittweiser Musterlösung sowie toleranter Komma-, Punkt- und Einheiten-Auswertung.
- **Interaktive KI- & Machine-Learning-Labore (`split_table`, `decision_tree`, `confusion_matrix`)**:
  - **Informationsgewinn-Split-Tabellen (`split_table`)**: Teilgruppen direkt auszählen, Fehlklassifikationen berechnen und Informationsgewinn bestimmen.
  - **Visueller Entscheidungsbaum-Baukasten (`decision_tree`)**: Komplette Entscheidungsbäume interaktiv aus Attributen und Klassen zusammenbauen (inklusive Erkennung äquivalenter Baumvarianten).
  - **2×2-Konfusionsmatrix-Werkbank (`confusion_matrix`)**: Testdaten abhaken, Matrixzellen ausfüllen und Genauigkeit flexibel (Prozent, Dezimalzahl oder Bruch) prüfen lassen.
- **Java-Code-Runner (`code`)**: Browserbasierte Java-Entwicklungsumgebung mit leichtgewichtigem Zero-Dependency-Syntax-Highlighting, integriertem Code-Editor (ohne Cursor-Drift), automatischem Klammer- und Semikolon-Check sowie isolierter **Web-Worker-Ausführung** mit hartem Endlosschleifenschutz (optional auch mit lokaler Piston-Server-Sandbox via `docker-compose.sandbox.yml`).

### 📊 Test- und Übungsfunktionen
- **Probetest-Generator**: Erstellt aus den Aufgaben ausgewählter Themengebiete einen gezielten 10-Fragen-Test mit anschließender Punktauswertung, Erfolgsquote und detaillierter Lösungsübersicht.
- **Lösungshinweise & Musterlösungen**: Zu jeder Aufgabe können gestaffelt Denkanstöße (Hints) und fertige Musterlösungen eingeblendet werden.
- **Kann-Listen**: Strukturierte Checklisten zur Selbsteinschätzung und Überprüfung des individuellen Lernstands pro Thema.
- **Demo-Lehrermodus**: Geschützter Bereich mit direkter Einsicht in alle Module, Lösungen und didaktischen Schwerpunkte (HMAC-SHA256-Session-Signatur).

---

## 📚 Enthaltene Lernmodule (21 Fachmodule)

Die Plattform umfasst 21 modulare JSON-Übungseinheiten unter `src/data/students/`:

### 🇩🇪 Deutsch
1. **Einen Bericht schreiben & W-Fragen** (`/deutsch-bericht`)
2. **Gegenstandsbeschreibung & Suchanzeige** (`/deutsch-gegenstandsbeschreibung`) — sachlicher Stil im Präsens, Reihenfolge, Fachausdrücke & Suchanzeige
3. **Literatur-Epochen & Gedichtanalyse** (`/deutsch-epochen`)
4. **Kurzgeschichten & Inhaltsangabe** (`/deutsch-kurzgeschichten`)
5. **Balladen & Gedichtanalyse** (`/deutsch-balladen`)
6. **Argumentation & Erörterung** (`/deutsch-eroerterung`)
7. **Sprachkunde, Wortarten & Wortbildung** (`/deutsch-grammatik`) — 5 Module (inkl. Zeitformen, Vorsilben, Aufforderungssätze, Mehrzahl, Steigerung & Generalprobe)
8. **Satzglieder, Wortarten & Groß-/Kleinschreibung** (`/deutsch-satzglieder`) — 3 Module (Umstellprobe, Prädikatsklammer, 4 Adverbiale, Objekte, Nominalisierungen & alle neun Wortarten)

### 🇬🇧 Englisch
9. **Fragenbildung & Satzbau** (`/englisch-fragen-satzbau`)
10. **Simple Past & Demonstrative Pronouns** (`/englisch-simple-past`)
11. **Conditional Sentences (Type 1 & 2)** (`/englisch-conditionals`)
12. **USA – New York, Midwest, High School & West Coast** (`/englisch-new-york`) — 7 Module inklusive Speaking Labs
13. **Reading Comprehension, Tenses & Questions** (`/englisch-grammatik-reading`) — 3 Module (Textverstehen, Subject/Object Questions, going-to future & Komparativ)
14. **Advanced Grammar (Gerunds, Reflexives & Inversion)** (`/englisch-advanced-grammar`) — 2 Module

### 🔢 Mathematik
15. **Zahlenraum 100.000, Vierecke & Kreise** (`/mathematik-zahlenraum-geometrie`) — 5 Module (10.000er-Raum, Nachbarzahlen, Punkt vor Strich, Geodreieck, Würfel, Symmetrie, 6 Vierecke, Zirkel & schriftliches Rechnen)
16. **Brüche & Dezimalbrüche** (`/mathematik-brueche-dezimalbrueche`) — 3 Module (Stellenwerttafel, Umwandeln, Erweitern/Kürzen & Größen)
17. **Potenzen & Zehnerpotenzen** (`/mathematik-potenzen`)
18. **Statistik, Geometrie & Algebra** (`/mathematik-statistik-geometrie`) — 3 Module inklusive `Modul 2` & `Modul 3` mit `rechnung`-Übungen (Pythagoras 2D/3D, Rationale Zahlen & Klapustri)

### 💼 Wirtschaft & 💻 Informatik
19. **BWL & Rechnungswesen** (`/rechnungswesen`)
20. **Java-Programmierung** (`/informatik-java`) — 3 Module (Grundlagen, while-Schleifen, 41-Punkte-Checkliste, Scanner, switch, Praxis-Check & Kompakt-Einstieg)
21. **Künstliche Intelligenz & Machine Learning** (`/informatik-ki`) — 7 Themen inklusive interaktivem Entscheidungsbaum-, Split-Tabellen- & Konfusionsmatrix-Labor

---

## 🛠️ Tech-Stack & Architektur

- **Framework**: Next.js 16 (App Router, Turbopack, Server-Component-First mit minimalen DTOs)
- **Datenhaltung**: Reine JSON-Module (`meta.json` + `unit-*.json`) mit On-Demand-Server-Caching (`mtimeMs`-Invalidierung)
- **Qualitätssicherung & Tests**:
  - `npm run typecheck` (TypeScript 7 Native Preview)
  - `npm run lint` (ESLint 10 + `eslint-config-next`)
  - `npm test` (Unit-Tests für Auth, Normalisierung, Java-Interpreter, Formel-Katalog, KI-Labore, Regel-Audits & DAL)
  - `npm run audit` & `npm run audit:comprehensive` (Automatisierte Regel-, Sprachniveau-, Anti-Spoiler- & DSGVO-Audits vor jedem Build)
- **Frontend**: React 19, Tailwind CSS v4, Lucide Icons
- **Code-Editor & Laufzeit**: `react-simple-code-editor`, eigener Java-Tokenizer & isolierter Browser Web Worker
- **Effekte**: Lazy-geladene `canvas-confetti`-Animationen

---

## 🚀 Installation & Lokaler Start

```bash
git clone https://github.com/fotiosl/interactive-learning-platform.git
cd interactive-learning-platform
cp .env.example .env.local
npm install
npm run dev
```

Die Plattform ist danach im Browser unter `http://localhost:3000` erreichbar (Standard-Demopasswort für den Lehrermodus: `demo2026`, anpassbar über `ADMIN_PASSWORD` und `AUTH_SECRET` in `.env.local`).

### Qualitätssicherung lokal ausführen

```bash
npm run typecheck
npm run lint
npm test
npm run audit:comprehensive
npm run build
```

---

## 📄 Lizenz
MIT
