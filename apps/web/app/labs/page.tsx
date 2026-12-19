import Link from 'next/link';
import { ArrowUpRight, Code2 } from 'lucide-react';
import { PageHeading } from '@/components/ui';
export const metadata = { title: 'Lab concepts' };
const labs = [
  [
    '01',
    'Node.js HTTP & URL',
    'The Express API runs on a Node HTTP server. A separate core-module server demonstrates routes, URL query parsing, math, and catalog search.',
    'scripts/basic-server.mjs',
    '/api/health',
  ],
  [
    '02',
    'Modules, npm & file system',
    'npm workspaces organize reusable modules. The notes CLI creates, reads, appends, and deletes text files. HTTP request logs append to disk.',
    'scripts/notes.mjs; apps/api/src/utils.ts',
    '/notes',
  ],
  [
    '03',
    'React components & props',
    'Reusable product cards, page headings, modals, and navigation form a component tree with typed props and one-way data flow.',
    'apps/web/components/product-card.tsx',
    '/',
  ],
  [
    '04',
    'Events & state',
    'Controlled forms, category tabs, a quantity stepper, modal dialogs, and a persistent light/dark theme use React state and events.',
    'apps/web/components/cart-page.tsx',
    '/cart',
  ],
  [
    '05',
    'React hooks',
    'Effects fetch API data with cleanup. Context shares accounts and carts. Refs focus note inputs; memoization filters notes and totals carts.',
    'apps/web/components/providers.tsx; notes-page.tsx',
    '/notes',
  ],
  [
    '06',
    'MongoDB & Mongoose',
    'Schemas, models, validation, timestamps, indexes, virtual inStock, filtering, sorting, limits, and references power real persistence.',
    'apps/api/src/models.ts',
    '/api/products',
  ],
  [
    '07',
    'Express servers',
    'Express serves dynamic JSON, parses request bodies, and serves a static API landing page. Routers separate feature responsibilities.',
    'apps/api/src/app.ts',
    '/api/health',
  ],
  [
    '09',
    'Routes & middleware',
    'Query strings filter the catalog; route IDs select resources. Logging, CORS, error handling, cookies, and authentication run as middleware.',
    'apps/api/src/middleware.ts; routes/products.ts',
    '/?category=Electronics',
  ],
  [
    '10',
    'REST APIs & relationships',
    'Product and note CRUD connect REST routes to MongoDB. populate resolves product sellers and order buyers. Checkout uses a database transaction.',
    'apps/api/src/routes/orders.ts',
    '/orders',
  ],
  [
    '11',
    'Authentication & roles',
    'bcrypt hashes passwords. Expiring JWTs use HttpOnly cookies and revocable sessions. Roles protect inventory, while ownership protects notes and orders.',
    'apps/api/src/routes/auth.ts',
    '/login',
  ],
  [
    '12',
    'TypeScript',
    'Interfaces, optional fields, literal unions, role enums, generics, a type guard, and an Inventory class make domain rules explicit.',
    'packages/shared/src/index.ts; scripts/inventory-demo.ts',
    '/admin',
  ],
  [
    '13',
    'Angular components & binding',
    'A real Angular companion uses standalone components, interpolation, property and event binding, ngModel, and component styles.',
    'apps/angular-lab/src/main.ts',
    '/angular-lab/index.html',
  ],
  [
    '14',
    'Angular communication & directives',
    'Input and Output connect product cards to a cart. ngIf, ngFor, ngClass, ngStyle, and an injected shared cart service cover the final labs.',
    'apps/angular-lab/src/main.ts',
    '/angular-lab/index.html',
  ],
];
export default function Page() {
  return (
    <div className="page">
      <PageHeading
        eyebrow="BUILT TO BE UNDERSTOOD"
        title="One project. A semester of concepts."
        description="A practical guide to where the CSC337 lab manual comes to life."
      />
      <section className="labs-intro">
        <div>
          <h2>Next.js at the heart. Real tools throughout.</h2>
          <p>
            The main application is built with Next.js and React, backed by Express and MongoDB. A
            separate Angular companion covers the Angular-specific labs against the same catalog
            API. Labs 08 and 15 are examinations.
          </p>
        </div>
        <a className="button" href="/angular-lab/index.html">
          <Code2 size={17} />
          Open Angular catalog
          <ArrowUpRight size={15} />
        </a>
      </section>
      <div className="lab-grid">
        {labs.map(([num, title, description, file, href]) => (
          <article className="panel lab-card" key={num}>
            <span>LAB {num}</span>
            <h2>{title}</h2>
            <p>{description}</p>
            <code>{file}</code>
            <Link className="text-link" href={href}>
              See it in action
              <ArrowUpRight size={14} />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
