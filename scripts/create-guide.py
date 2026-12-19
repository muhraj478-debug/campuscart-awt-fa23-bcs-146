"""Create the optional PDF companion. Requires reportlab; runtime app stays Node-only."""
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Preformatted, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
root=Path(__file__).resolve().parents[1]
out=root/'output';out.mkdir(exist_ok=True)
# Portable fallback to standard PDF fonts if DejaVu is unavailable.
fontdir=Path('/usr/share/fonts/truetype/dejavu')
if fontdir.exists():
 for name,file in [('CCSans','DejaVuSans.ttf'),('CCBold','DejaVuSans-Bold.ttf'),('CCSerif','DejaVuSerif.ttf'),('CCMono','DejaVuSansMono.ttf')]:pdfmetrics.registerFont(TTFont(name,str(fontdir/file)))
 pdfmetrics.registerFontFamily('CCSans',normal='CCSans',bold='CCBold',italic='CCSans',boldItalic='CCBold')
else:
 CCSans='Helvetica'
 for name,base in [('CCSans','Helvetica'),('CCBold','Helvetica-Bold'),('CCSerif','Times-Roman'),('CCMono','Courier')]:pdfmetrics.registerFont(pdfmetrics.Font(name,base,'WinAnsiEncoding'))
 pdfmetrics.registerFontFamily('CCSans',normal='CCSans',bold='CCBold',italic='CCSans',boldItalic='CCBold')
green=colors.HexColor('#245e45');dark=colors.HexColor('#263d32');muted=colors.HexColor('#73836e');pale=colors.HexColor('#eef3e8');line=colors.HexColor('#dfe6d7')
styles={
 'body':ParagraphStyle('Body',fontName='CCSans',fontSize=9,leading=14,textColor=dark,spaceAfter=10),
 'small':ParagraphStyle('Small',fontName='CCSans',fontSize=8,leading=12,textColor=muted,spaceAfter=8),
 'h1':ParagraphStyle('Heading1',fontName='CCSerif',fontSize=28,leading=34,textColor=green,spaceAfter=15),
 'h2':ParagraphStyle('Heading2',fontName='CCBold',fontSize=12,leading=18,textColor=green,spaceBefore=10,spaceAfter=7),
 'label':ParagraphStyle('Label',fontName='CCBold',fontSize=8,leading=12,textColor=muted,spaceAfter=12),
 'cell':ParagraphStyle('Cell',fontName='CCSans',fontSize=8,leading=11.5,textColor=dark),
 'headcell':ParagraphStyle('HeadCell',fontName='CCBold',fontSize=8,leading=12,textColor=green),
 'code':ParagraphStyle('Code',fontName='CCMono',fontSize=9,leading=17,textColor=green,backColor=pale,borderPadding=10,spaceBefore=7,spaceAfter=15),
}
W,H=A4;usable=W-88
story=[]
def p(text,kind='body'):return Paragraph(text,styles[kind])
def add(text,kind='body'):story.append(p(text,kind))
def heading(kicker,title):add(kicker.upper(),'label');add(title,'h1')
def table(rows,widths,headers=True):
 data=[[p(escape(str(c)).replace('\n','<br/>'),'headcell' if headers and i==0 else 'cell') for c in row] for i,row in enumerate(rows)]
 t=Table(data,colWidths=widths,repeatRows=1 if headers else 0,hAlign='LEFT');cmd=[('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7),('LINEBELOW',(0,0),(-1,-1),.4,line)]
 if headers:cmd+=[('BACKGROUND',(0,0),(-1,0),pale)]
 t.setStyle(TableStyle(cmd));story.append(t);story.append(Spacer(1,11))
def page():story.append(PageBreak())
def code(text):story.append(Preformatted(text,styles['code']))
heading('CSC337 · Advanced Web Technologies','CampusCart')
add('Good finds. Better campus days.','h2')
add('A complete Next.js campus marketplace with an Express backend, MongoDB database, personal study notes, and a real Angular companion. Built around the concepts in your supplied lab manual.')
add('Muhammad bin Imran Raja · FA23-BCS-146<br/>Project guide · 19 December 2026','small')
add('Start on Windows','h2')
add('Install <b>Node.js 24 LTS</b>, extract the ZIP into its own folder, and double-click <b>START-WINDOWS.cmd</b>. You can also open PowerShell in the project folder and run:')
code('npm ci\nnpm run setup\nnpm run dev')
add('Open <b>http://localhost:3100</b> when the web app and API are ready. The first run downloads MongoDB. No paid account, separate database installer, or Docker is required for this local option. Stop with Ctrl+C; restart with npm run dev.')
table([['Role','Email','Password'],['Student','student@campuscart.local','CampusStudent!2026'],['Admin','admin@campuscart.local','CampusAdmin!2026']],[65,237,usable-302])
add('The login page can fill the demo accounts for you. These accounts are for local demonstrations. Registration creates student accounts only.','small')
add('Your project stays separate','h2')
add('Web: <b>3100</b> · API: <b>4100</b> · MongoDB: <b>27017</b> · optional Node demo: <b>4200</b>. Keep .env and .data to preserve the same configuration and database. The frontend/backend ports are separate from the usual TrackSense development ports.','small')
page()
heading('Your main workflows','From a good find to a campus pickup.')
table([['Student workspace','Administrator workspace'],['Browse and search products; filter by category, price, availability, and sort order. Open any product for details.','Add products, edit names/prices/descriptions, manage stock, choose illustrations, and remove listings.'],['Register or sign in. Add products to the persisted cart, change quantities, and choose a campus pickup point.','View campus orders. Move a placed order to Ready, then Complete after the pickup.'],['Place a pay-at-pickup order and follow its progress. Cancel your own placed order before it becomes ready.','Cancel a placed/ready order when needed; its quantities return to stock. Completed orders remain final.'],['Create, edit, complete, search, filter, export, and delete private study notes.','Export inventory CSV and inspect database-derived dashboard counts, stock categories, and recent orders.']],[usable/2,usable/2])
add('A short demonstration','h2')
for text in ['1. Browse the catalog; try Books, search, price sorting, and the theme toggle.','2. Sign in as student; add headphones, adjust quantity, and place a library pickup order.','3. Create and complete a study note, then export your notes.','4. Sign in as admin; add/edit a product and mark the student order Ready and Completed.','5. Open the Angular catalog; search, add twice, clear its cart, and toggle study status.','6. Open Lab concepts to explain where each topic appears in the source.']:add(text)
add('Angular companion','h2')
add('Open <b>/angular-lab/index.html</b> from the sidebar. This is a real Angular application using the same catalog API. Its independent learning cart demonstrates Angular component communication and shared services; use the Next.js cart to place actual pickup orders.')
add('Where to read next','h2')
add('README.md gives startup instructions. docs/DEMO.md gives a viva walkthrough. docs/API.md and docs/campuscart.http provide API requests. docs/TROUBLESHOOTING.md covers ports, database downloads, external MongoDB, Docker, and deployment settings.','small')
page()
heading('Lab-by-lab coverage','A semester of concepts in one project.')
add('All 13 teaching labs are represented. Labs 08 and 15 are examinations. This integrates the main concepts; it does not repeat every unrelated standalone classroom exercise.','small')
rows=[['Lab / manual pages','Concepts in CampusCart','Source to inspect'],['01 / 4–11','Node HTTP, URL/query parsing, routes, JSON, math, filtered search','scripts/basic-server.mjs'],['02 / 12–19','npm, modules, filesystem create/read/append/delete, logs, CLI arguments','scripts/notes.mjs; API utils'],['03 / 20–28','React components, JSX, typed props, mapped lists, one-way data flow','product-card.tsx; shell.tsx'],['04 / 29–32','State, events, controlled forms, quantities, conditional UI, theme','auth-form.tsx; cart-page.tsx'],['05 / 33–40','Effects/cleanup, refs, context, localStorage, memo, callbacks','providers.tsx; notes-page.tsx'],['06 / 41–48','Mongoose models, validation, CRUD, refs, populate, query helpers','API models.ts; product routes'],['07 / 49–54','Express startup, GET/POST, parsing, static content, errors','API app.ts; server.ts'],['09 / 55–65','Routers, params, middleware, cookies, logs, REST and errors','API middleware.ts; routes'],['10 / 66–70','REST + database, relationships, timestamps, virtuals','Product, order, and note routes'],['11 / 71–77','Registration, bcrypt, JWT, expiry, protected routes, roles','API auth.ts; Session model'],['12 / 78–94','Interfaces, unions, enums, generics, classes, guards, optional fields','packages/shared/src/index.ts'],['13 / 95–102','Actual Angular components, templates/styles, binding, ngModel','apps/angular-lab/src/main.ts'],['14 / 103–114','Input/Output, ngIf/ngFor, ngClass/ngStyle, services and DI','Angular Product/Cart/Status']]
table(rows,[74,249,usable-323])
add('Next.js replaces the manual’s CRA/Vite scaffolding and supplies the main routing. Express and MongoDB remain real backend technologies. The Angular companion uses esbuild and Angular JIT rather than the Angular CLI/AOT pipeline. See docs/LAB_COVERAGE.md for the full mapping.','small')
page()
heading('How it works','One interface. A real backend underneath.')
add('A browser request reaches a Next.js page or its same-origin API gateway. The gateway preserves the original browser Origin, forwards bounded requests to Express, and streams the result. Express validates input, checks the active session and permissions, and queries MongoDB through Mongoose.')
table([['Layer','Responsibility'],['Next.js + React','Routes, reusable components, forms, account/cart/theme context, responsive UI.'],['Express + TypeScript','REST routers, validation, authentication, roles/ownership, request logs and exports.'],['MongoDB + Mongoose','Users, revocable sessions, products, carts, orders, notes, indexes and references.'],['Node filesystem','Private server logs, text note exports, and the standalone CLI exercise.'],['Angular','Real companion catalog, typed components, binding, directives and injected shared state.']],[136,usable-136])
add('Checkout stays consistent','h2')
add('The client supplies a pickup point and a UUID idempotency key. The API uses database prices, checks stock, and adjusts inventory while creating the order and clearing the cart in one transaction. An unavailable item rolls everything back. Repeating the key returns the existing order.')
add('Roles and privacy','h2')
add('bcrypt hashes passwords; expiring JWTs use HttpOnly cookies. MongoDB sessions allow logout to revoke access. The API loads the current role from the user record, protects admin inventory routes, scopes notes and orders to their owners, and checks the configured browser Origin on cookie-based mutations.')
add('Persistence','h2')
add('The local launcher runs a real MongoDB process with WiredTiger storage at .data/mongo. It stops without deleting that directory. Demo seeding inserts missing records with stable keys and preserves edits and archived products. Tests use separate databases.')
add('Order status rules','h2')
add('Placed → Ready or Cancelled. Ready → Completed or Cancelled. Admins manage fulfillment; students may cancel only their own placed orders. Completed and cancelled orders are final.','small')
page()
heading('Working with the source','Explore, verify, and explain.')
table([['Folder','What you will find'],['apps/web','Next.js App Router, React screens, API gateway, local SVG assets.'],['apps/api/src','Mongoose schemas, feature routers, middleware, configuration and seed logic.'],['apps/angular-lab','Real Angular source and its esbuild build script.'],['packages/shared','Domain types, formatting, type guard, generic Inventory class.'],['scripts / tests / docs','Setup and lab utilities; automated checks; API and project documentation.']],[146,usable-146])
add('Useful commands','h2')
code('npm run typecheck\nnpm test\nnpm run build\nnpm run inventory-demo\nnpm run basic-server')
add('The core Node server runs on port 4200. Try /greet?name=Muhammad, /math?a=5&amp;b=10, and /search?q=notebook&amp;maxPrice=1000.','small')
code('npm run notes -- create revision "Review React hooks"\nnpm run notes -- view revision\nnpm run notes -- append revision "Review middleware"\nnpm run notes -- delete revision')
add('API essentials','h2')
add('API base: <b>http://localhost:4100/api</b>, also available through <b>http://localhost:3100/api</b>. Explore /products, /auth/me, /cart, /orders, /notes, and /dashboard. The OpenAPI description at /api/openapi.json can be imported into Postman. Cookie-authenticated mutations need Origin: http://localhost:3100.','small')
add('For the full endpoint list and runnable requests, use docs/API.md, docs/openapi.json, and docs/campuscart.http.','small')
page()
heading('Verification and boundaries','Built, tested, and ready to run locally.')
table([['Check','Observed result'],['TypeScript and production build','Passed for shared package, API, Next.js, and Angular.'],['Automated Node tests','20 passed, 0 failed: API, domains, core HTTP, filesystem CLI, and database persistence.'],['Browser workflows','7 passed, with zero browser runtime errors.'],['Responsive check','390 × 844 mobile layout and working sidebar; no horizontal marketplace overflow.'],['Database restart','WiredTiger record remained after database stop/restart without cleanup.'],['Docker / Windows execution','Files provided; not runtime-tested in this Linux environment.']],[159,usable-159])
add('Browser checks exercised real behavior','h2')
add('Catalog filtering, sorting, and theme persistence; student login/cart/checkout; note create/edit/complete/delete and role restrictions; admin inventory and order fulfillment; actual Angular search/cart/directives; mobile navigation and the 13-lab guide; and new student registration.')
add('Re-run browser checks','h2')
code('npm run build\nnpx playwright install chromium\nnpm run test:e2e')
add('Stop ordinary development servers first so the test runner can use ports 3100 and 4100. Tests launch their own temporary MongoDB replica set. A serverless Chromium executable was used for verification here because the ordinary Playwright browser CDN was blocked.','small')
add('What this project includes—and its practical scope','h2')
add('This is a complete local coursework application with pay-at-pickup fulfillment. It does not process online payments, send email/SMS, or connect to university records. The admin list loads up to 100 catalog records; order history shows the most recent 200 visible orders. No public host or paid service has been provisioned.')
add('For public hosting, use HTTPS, secure cookies, no demo seeding, a secured database, real administrator provisioning, and backups. The supplied Compose configuration is for local demonstrations. More detail is in docs/TROUBLESHOOTING.md and docs/VERIFICATION.md.','small')

def frame(canvas,doc):
 canvas.saveState();canvas.setStrokeColor(line);canvas.setLineWidth(.5);canvas.line(44,H-32,W-44,H-32);canvas.setFont('CCBold',7);canvas.setFillColor(green);canvas.drawString(44,H-23,'CAMPUSCART');canvas.setFont('CCSans',7);canvas.setFillColor(muted);canvas.drawRightString(W-44,H-23,'CSC337 / PROJECT GUIDE');canvas.line(44,35,W-44,35);canvas.drawString(44,23,'Next.js · Express · MongoDB · TypeScript · Angular');canvas.drawRightString(W-44,23,str(doc.page));canvas.restoreState()
doc=SimpleDocTemplate(str(out/'CampusCart_Project_Guide.pdf'),pagesize=A4,leftMargin=44,rightMargin=44,topMargin=52,bottomMargin=48,title='CampusCart — Full-stack Next.js Project Guide',author='Muhammad bin Imran Raja',pageCompression=1)
doc.build(story,onFirstPage=frame,onLaterPages=frame)
print(out/'CampusCart_Project_Guide.pdf')
