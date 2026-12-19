# CampusCart installed on this Windows PC

Open http://localhost:3100 in your browser.
Start again using the CampusCart desktop shortcut.
Keep the CampusCart application window open while using the app.
Press Ctrl+C in that application window to stop it; data is preserved.

Project source: C:\ProgramData\SentinelX\workspace\CampusCart
Frontend: localhost:3100
Backend: localhost:4100
CampusCart database: localhost:27117
Database files: .data\mongo within the project folder.
The earlier MongoDB service on localhost:27017 was preserved.

Student: student@campuscart.local / CampusStudent!2026
Administrator: admin@campuscart.local / CampusAdmin!2026
The sign-in page has buttons to fill either demo account.

Windows verification: production build passed; 20 automated tests passed.
The tests use temporary databases and do not replace application data.
Native Node.js 24.15.0 and a separate instance of the existing MongoDB 8.2.4 binary are used.

Development: npm run dev
Compiled application: npm run start:windows
See README.md and docs/ for the complete lab coverage and API guide.