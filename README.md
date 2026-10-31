# Peace Faith Tabernacle Church Website

The Peace Faith Tabernacle Church website is a responsive, multi-page site for sharing church information, ministries, events, and sermons. A Flask backend serves the website, provides APIs for events and editable page text, and loads recent videos from the church's YouTube channel.

## Website pages

- **Home** (`index.html`): welcome, pastor, service information, and featured content.
- **About** (`about.html`): church story, leadership, and values.
- **Ministries** (`ministries.html`): ministry information.
- **Events** (`events.html`): upcoming events.
- **Sermons** (`sermons.html`): recent YouTube videos, with saved sermon cards as a fallback.
- **Contact** (`contact.html`): church contact information.
- **Admin** (`admin.html`): dashboard for managing events and supported page text.

The frontend is built with HTML, CSS, and vanilla JavaScript; there is no frontend build step or npm dependency installation. `style.css` contains the shared styles, while `script.js` and `admin.js` provide the site and dashboard behavior.

## Run locally

You need Python 3.9 or later. From the project root, create and activate a virtual environment, then install the backend requirements:

```powershell
py -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
```

Set credentials and a stable secret key for the admin dashboard, then start the Flask server:

```powershell
$env:ADMIN_USERNAME = "admin"
$env:ADMIN_PASSWORD = "choose-a-strong-password"
$env:SECRET_KEY = "set-a-long-random-secret"
python backend\app.py
```

Open [http://127.0.0.1:5000/](http://127.0.0.1:5000/) to view the site or [http://127.0.0.1:5000/admin](http://127.0.0.1:5000/admin) to sign in to the dashboard. Admin login is disabled until `ADMIN_PASSWORD` is set. Keep the development server bound to localhost.

## Configuration and data

The backend uses SQLite and creates `backend/site.db` on first run. The database is ignored by Git. It seeds default upcoming events when initialized. The YouTube feed is fetched from the configured channel and cached for five minutes; no YouTube API key is required.

| Environment variable | Purpose |
| --- | --- |
| `ADMIN_USERNAME` | Dashboard username; defaults to `admin`. |
| `ADMIN_PASSWORD` | Dashboard password; unset disables admin login. |
| `SECRET_KEY` | Flask session signing key. Set a stable, long random value. |
| `SITE_DATABASE` | Optional path to the SQLite database. |
| `YOUTUBE_CHANNEL_ID` | Optional YouTube channel ID override. |
| `YOUTUBE_CACHE_SECONDS` | YouTube feed cache duration in seconds; defaults to `300` (minimum `60`). |
| `HOST` | Server bind address; defaults to `127.0.0.1`. |
| `PORT` | Server port; defaults to `5000`. |
| `COOKIE_SECURE` | Set to `1` to mark session cookies secure when deployed over HTTPS. |
| `FLASK_DEBUG` | Set to `1` to enable Flask debug mode for local development only. |

The dashboard supports event management and editable text on the Home, About, Ministries, and Contact pages. Event announcements, gallery images, and ministry photos are not managed from the dashboard. If YouTube is unavailable, the Sermons page keeps its saved sermon cards.

## Project layout

```text
.
├── about.html
├── admin.html
├── admin.js
├── contact.html
├── events.html
├── images/                 # Website photographs and logos
├── index.html
├── ministries.html
├── script.js
├── sermons.html
├── style.css
└── backend/
    ├── app.py              # Flask application, APIs, and static site serving
    ├── requirements.txt
    └── README.md           # Backend setup, API, and deployment notes
```

For the API endpoint list, admin security details, database options, and production deployment guidance, see [backend/README.md](backend/README.md).

## Deployment

Do not use Flask's development server for a public deployment. Use a production WSGI server behind HTTPS, configure a stable `SECRET_KEY` and strong admin password, and set `COOKIE_SECURE=1`. Keep the SQLite database and environment files outside any public asset directory. See [backend/README.md](backend/README.md) for additional deployment notes.
