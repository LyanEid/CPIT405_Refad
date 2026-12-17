# Refad | رِفاد

Made By:
Dan Alghamdi
_Lyan albalwei
_Shaden Alzahrani
_Alaa Aljohani

Refad is our CPIT405 project and a preview of our future graduation project. It helps people decide what
kind of business Jeddah's neighborhoods need. Residents suggest businesses for their neighborhood and
support each other's suggestions. Investors use those suggestions,along with example cost and
competition figures, to find and evaluate business opportunities and to look for partners.

The front end is a React single page app (`react-app/`).It talks to a PHP JSON API (`Refad/api/`),
and the data is stored in MySQL (`database/`).

## Features

- **Neighborhoods map**: every Jeddah district with its business needs,resident interest and (for
  investors) estimated startup cost. Districts can be searched by their English or Arabic name.
- **Resident suggestions**: residents and guests suggest a business for a neighborhood, support other
  people's suggestions (one vote each),and can edit or delete the suggestions they made.
- **Business (investors)**: *Discover* finds businesses that match a budget, neighborhood, category and
  competition level. *Evaluate* compares locations, calculates startup cost and profit,or lists the
  matching resident suggestions. Every evaluation is saved in *Evaluation history*.
- **Co-Investment (investors)**: publish an opportunity, send partnership requests, and accept or reject
  the requests you receive.Contact details are only shown to accepted partners.
- **Chatbot**: a preview of the assistant screen with example messages.

## Folders

```
CPIT405_Refad_Project/
├── README.md
├── .gitignore
├── database/
│   ├── refad_db.sql
│   └── demo_data.sql
├── Refad/
│   ├── index.html
│   ├── router.php
│   ├── .htaccess
│   ├── api/
│   │   ├── account.php
│   │   ├── suggestions.php
│   │   ├── lists.php
│   │   ├── business.php
│   │   └── opportunities.php
│   ├── includes/
│   │   ├── api.php
│   │   ├── catalog.php
│   │   └── database.php
│   ├── data/
│   │   └── jeddah-neighborhoods.php
│   ├── build/
│   └── assets/
└── react-app/
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    ├── public/assets/
    │   ├── data/jeddah-boundaries.json
    │   ├── fonts/
    │   └── images/
    └── src/
        ├── main.jsx
        ├── auth.jsx
        ├── utils.js
        ├── styles.css
        ├── components/
        │   ├── Cards.jsx
        │   ├── Fields.jsx
        │   ├── Layout.jsx
        │   ├── Maps.jsx
        │   └── PulseHeart.jsx
        └── pages/
            ├── Home.jsx
            ├── Account.jsx
            ├── Residents.jsx
            ├── Business.jsx
            └── CoInvestment.jsx
```

`npm run build` writes `Refad/index.html`, `Refad/build/` and `Refad/assets/`, so do not edit those by hand.

## Requirements

- PHP 8.1 or later with the `pdo_mysql` and `mbstring` extensions (XAMPP has both turned on)
- MySQL (XAMPP includes both PHP and MySQL)
- Node.js 20 or later (only needed to change or rebuild the React app)

## 1. Set up the database

1. Start MySQL (in XAMPP, click Start next to "MySQL").
2. From the project folder, create the database and its tables:

       mysql -u root -p < database/refad_db.sql

3. Optional:load the demo data. This empties all tables first.

       mysql -u root -p < database/demo_data.sql

   With XAMPP, leave out `-p` (root has no password) and run `C:\xampp\mysql\bin\mysql.exe` if `mysql` is
   not on your PATH. You can also import both files from phpMyAdmin.

4. The API connects as `root` with no password to `refad_db` on `localhost:3306`. To use other settings,
   set the environment variables `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and `DB_PASSWORD`, or change
   the defaults at the top of `Refad/includes/database.php`.

### Demo accounts

All demo accounts use the password `Demo@1234`.

| Role | Email |
|---|---|
| Investor | `faisal.investor@example.com`, `noura.investor@example.com`, `khalid.investor@example.com` |
| Resident | `sara.resident@example.com`, `abdullah.resident@example.com`, `reem.resident@example.com`, `mohammed.resident@example.com`, `lama.resident@example.com` |

You can also create a new account from the Sign up page

## 2. Run the site

The React app is already built into `Refad/`, so only PHP is needed:

    cd Refad
    php -S localhost:8000 router.php

Open http://localhost:8000. `router.php` runs the files in `api/` and sends every other address (for
example `/business/discover`) to `index.html`, so React Router can show the right page.

## 3. Work on the React code

Keep the PHP server from step 2 running, then in a second terminal:

    cd react-app
    npm install
    npm run dev

Open http://localhost:5173. Vite forwards `/api/...` requests to the PHP server on port 8000, and your
changes show right away.

When you are done,build the app into `Refad/` (this replaces `Refad/index.html` and `Refad/build/`):

    npm run build

## 4. Deploy

We deployed Refad on one PHP host (XAMPP or any PHP host with MySQL):

1. Run `npm run build` in `react-app/`.
2. Copy the `Refad/` folder to the server (with XAMPP: `C:\xampp\htdocs\Refad`) and set up the database
   (step 1).
3. Apache reads `Refad/.htaccess`, which does the same job as `router.php` (`mod_rewrite` must be on).
   If the site lives in a sub-folder such as `http://localhost/Refad/`,set `base: '/Refad/'` in
   `react-app/vite.config.js` and build again.

## API

All responses are JSON. Each file handles several requests, chosen by the `action` parameter

| Request | Purpose |
|---|---|
| `GET account.php` | The signed-in user, or `null` |
| `POST account.php?action=login` / `register` / `logout` | Sign in, create an account, sign out |
| `PUT account.php?action=profile` | Change your name and email |
| `GET, POST, PUT, DELETE suggestions.php` | List, add, edit and delete suggestions |
| `POST suggestions.php?action=support` | Support a suggestion |
| `GET lists.php` | Neighborhoods, categories and other form options |
| `GET lists.php?action=map` / `neighborhoods` | Data for the map and the neighborhood cards |
| `business.php?action=discover` / `saved` / `evaluate` / `history` | Investor tools (investors only) |
| `GET, POST, PUT, DELETE opportunities.php` | Co-investment opportunities (investors only) |
| `GET, POST, PUT opportunities.php?action=requests` | Partnership requests and decisions |

## Credits and data sources

- Neighborhood list: [Saudi Arabia Regions, Cities and Districts](https://github.com/homaily/Saudi-Arabia-Regions-Cities-and-Districts),
  checked against the [National Address district lookup](https://api.address.gov.sa/Districts) and the
  [Jeddah Municipality GIS](https://geo.jeddah.gov.sa/). It covers the 170 districts listed under Jeddah
  (city ID 18).Map outlines are approximate.
- Demand, competition and cost figures are example data for the demo. No live government or business data
  is used.
- Al-Balad photo (Beit Nassif):[Visit Saudi](https://scth.scene7.com/is/image/scth/beit-nassif%3Acrop-760x570?defaultImage=beit-nassif).
- Jeddah Waterfront and Jeddah Waterfront Promenade photos: Saudi Press Agency, Free Content for All
  ([1](https://cc.spa.gov.sa/en/news/2644745),[2](https://cc.spa.gov.sa/en/news/2582187)).
- Maps: [Leaflet](https://leafletjs.com) with [OpenStreetMap](https://www.openstreetmap.org/copyright)
  tiles. The map needs an internet connection.
- Logo font: Aref Ruqaa, under the SIL Open Font License (`assets/fonts/OFL-Aref-Ruqaa.txt`).
- Support button: [Pulse Heart](https://reactbits.dev/micro/pulse-heart) from React Bits.
