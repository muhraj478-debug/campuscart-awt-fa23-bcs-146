// Labs 13–14: actual Angular components, not React emulation.
import 'zone.js';
import '@angular/compiler';
import {
  Component,
  Injectable,
  Input,
  Output,
  EventEmitter,
  inject,
  ChangeDetectorRef,
  type OnInit,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { money, type Product } from '@campuscart/shared';
@Injectable({ providedIn: 'root' })
class CatalogService {
  async list(): Promise<Product[]> {
    const response = await fetch('/api/products?limit=100');
    if (!response.ok)
      throw new Error('The catalog is unavailable. Check that the API and database are running.');
    return (await response.json()).data;
  }
}
@Injectable({ providedIn: 'root' })
class CartService {
  items: { product: Product; quantity: number }[] = [];
  add(product: Product) {
    const line = this.items.find((i) => i.product._id === product._id);
    if (line) {
      if (line.quantity < Math.min(20, product.quantity)) line.quantity++;
    } else this.items.push({ product, quantity: 1 });
  }
  remove(id: string) {
    this.items = this.items.filter((i) => i.product._id !== id);
  }
  clear() {
    this.items = [];
  }
  get count() {
    return this.items.reduce((s, i) => s + i.quantity, 0);
  }
  get total() {
    return this.items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  }
}
@Component({
  selector: 'campus-status',
  standalone: true,
  imports: [CommonModule],
  template: `<div class="status">
    <span class="dot" [ngStyle]="{ background: isOnline ? '#729663' : '#b9816b' }"></span
    ><b [ngClass]="{ online: isOnline, offline: !isOnline }">{{
      isOnline ? 'Study mode: online' : 'Taking a break'
    }}</b
    ><small *ngIf="!isOnline">Last seen {{ lastSeen | date: 'shortTime' }}</small
    ><button (click)="toggle()">{{ isOnline ? 'Take a break' : 'Back to study' }}</button>
  </div>`,
  styles: [
    `
      .status {
        display: flex;
        align-items: center;
        gap: 9px;
        flex-wrap: wrap;
        font-size: 10px;
      }
      .dot {
        height: 7px;
        width: 7px;
        border-radius: 50%;
      }
      .status b {
        font-weight: 400;
      }
      .online {
        color: #517444;
      }
      .offline {
        color: #a26d57;
      }
      .status small {
        color: #8b9780;
      }
      .status button {
        border: 1px solid #dce4d4;
        border-radius: 5px;
        background: white;
        font-size: 9px;
        padding: 5px 9px;
        color: #66795c;
      }
    `,
  ],
})
class StatusComponent {
  isOnline = true;
  lastSeen = new Date();
  toggle() {
    this.isOnline = !this.isOnline;
    if (!this.isOnline) this.lastSeen = new Date();
  }
}
@Component({
  selector: 'campus-cart-count',
  standalone: true,
  template: `<span
    >{{ cart.count }} {{ cart.count === 1 ? 'item' : 'items' }} in your learning cart</span
  >`,
  styles: [
    `
      span {
        font-size: 11px;
        color: #788b6a;
      }
    `,
  ],
})
class CartCountComponent {
  cart = inject(CartService);
}
@Component({
  selector: 'campus-product',
  standalone: true,
  imports: [CommonModule],
  template: `<article>
    <div class="image">
      <img [src]="product.image" [alt]="product.name" /><span *ngIf="product.featured"
        >CAMPUS PICK</span
      >
    </div>
    <section>
      <small>{{ product.category }}</small>
      <h2>{{ product.name }}</h2>
      <p>{{ product.description }}</p>
      <div class="bottom">
        <strong>{{ format(product.price) }}</strong
        ><button [disabled]="!product.inStock" (click)="add.emit(product)">
          {{ product.inStock ? 'Add +' : 'Sold out' }}
        </button>
      </div>
    </section>
  </article>`,
  styles: [
    `
      article {
        border: 1px solid #e0e6d8;
        border-radius: 10px;
        background: white;
        overflow: hidden;
        height: 100%;
      }
      .image {
        position: relative;
        background: #eaf0e2;
        aspect-ratio: 1.25;
      }
      .image img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        padding: 18px;
      }
      .image span {
        position: absolute;
        top: 12px;
        left: 12px;
        font-size: 7px;
        letter-spacing: 1px;
        padding: 4px 7px;
        border-radius: 4px;
        background: #ffffffe0;
        color: #6e805d;
      }
      section {
        padding: 19px;
      }
      small {
        font-size: 8px;
        text-transform: uppercase;
        letter-spacing: 1.3px;
        color: #91a07e;
      }
      h2 {
        font-size: 14px;
        font-weight: 500;
        line-height: 1.4;
        margin: 8px 0;
      }
      p {
        font-size: 10px;
        color: #8b9780;
        line-height: 1.7;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        min-height: 34px;
      }
      .bottom {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 15px;
      }
      .bottom strong {
        font-size: 13px;
        font-weight: 500;
      }
      button {
        border: 1px solid #d5e1c9;
        background: #edf4e6;
        color: #426437;
        border-radius: 6px;
        font-size: 10px;
        padding: 7px 10px;
      }
    `,
  ],
})
class ProductComponent {
  @Input({ required: true }) product!: Product;
  @Output() add = new EventEmitter<Product>();
  format = money;
}
@Component({
  selector: 'campus-cart',
  standalone: true,
  imports: [CommonModule, CartCountComponent],
  template: `<aside>
    <div class="title">
      <h2>A cart for learning.</h2>
      <campus-cart-count />
    </div>
    <p class="hint">
      This independent Angular cart demonstrates shared services. Place real pickup orders in the
      Next.js marketplace.
    </p>
    <p *ngIf="cart.items.length === 0" class="empty">
      A little room for a good find. Add a product to get started.
    </p>
    <div *ngFor="let item of cart.items" class="line">
      <img [src]="item.product.image" [alt]="item.product.name" /><span
        ><b>{{ item.product.name }}</b
        ><small
          >Qty {{ item.quantity }} · {{ format(item.product.price * item.quantity) }}</small
        ></span
      ><button
        (click)="cart.remove(item.product._id)"
        [attr.aria-label]="'Remove ' + item.product.name"
      >
        ×
      </button>
    </div>
    <div *ngIf="cart.items.length > 0">
      <div class="total">
        <span>Total</span><strong>{{ format(cart.total) }}</strong>
      </div>
      <button class="clear" (click)="cart.clear()">Clear learning cart</button>
    </div>
    <a href="/">Open Next.js marketplace ↗</a>
  </aside>`,
  styles: [
    `
      aside {
        padding: 25px;
        border: 1px solid #e0e6d8;
        border-radius: 10px;
        background: white;
        position: sticky;
        top: 22px;
      }
      .title h2 {
        font:
          25px Georgia,
          serif;
        font-weight: 400;
        letter-spacing: -0.7px;
        margin: 0 0 10px;
      }
      .hint,
      .empty {
        font-size: 11px;
        color: #89967e;
        line-height: 1.8;
      }
      .hint {
        margin-top: 20px;
        padding-bottom: 18px;
        border-bottom: 1px solid #e4e9dc;
      }
      .empty {
        padding: 20px 0;
      }
      .line {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 16px 0;
        border-bottom: 1px solid #e4e9dc;
      }
      .line img {
        width: 42px;
        height: 45px;
        background: #edf2e7;
        object-fit: contain;
        border-radius: 4px;
      }
      .line span {
        flex: 1;
      }
      .line b {
        font-size: 10px;
        font-weight: 500;
        display: block;
      }
      .line small {
        font-size: 9px;
        color: #8b9780;
        display: block;
        margin-top: 5px;
      }
      .line button {
        border: 0;
        background: none;
        color: #a27662;
        font-size: 20px;
      }
      .total {
        display: flex;
        justify-content: space-between;
        margin: 23px 0;
        font-size: 14px;
      }
      .total strong {
        font-weight: 500;
      }
      .clear {
        width: 100%;
        padding: 9px;
        border: 1px solid #dce5d3;
        border-radius: 6px;
        color: #557449;
        background: #f1f5eb;
        font-size: 11px;
      }
      a {
        display: block;
        font-size: 10px;
        margin-top: 24px;
        text-align: center;
      }
    `,
  ],
})
class CartComponent {
  cart = inject(CartService);
  format = money;
}
@Component({
  selector: 'campus-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    StatusComponent,
    ProductComponent,
    CartComponent,
    CartCountComponent,
  ],
  template: `<div class="container">
    <header>
      <a href="/" class="brand">CampusCart<span> / Angular companion</span></a
      ><campus-status />
    </header>
    <main>
      <div class="intro">
        <div class="eyebrow">CSC337 · LABS 13 & 14</div>
        <h1>The same good finds.<br /><em>A new way to build.</em></h1>
        <p>
          An Angular catalog using the same Express API and MongoDB database as our Next.js
          marketplace.
        </p>
      </div>
      <div class="layout">
        <section>
          <div class="toolbar">
            <input
              [(ngModel)]="query"
              placeholder="Search the campus collection…"
              aria-label="Search Angular catalog"
            /><campus-cart-count />
          </div>
          <p *ngIf="loading" role="status">Loading campus finds…</p>
          <div class="error" *ngIf="error" role="alert">
            {{ error }} <button (click)="load()">Try again</button>
          </div>
          <div class="grid">
            <campus-product
              *ngFor="let product of filtered"
              [product]="product"
              (add)="cart.add($event)"
            />
          </div>
          <p *ngIf="!loading && !error && filtered.length === 0">No finds match your search.</p>
        </section>
        <campus-cart />
      </div>
      <footer>
        <b>What you’re seeing:</b> components · interpolation · property binding · event binding ·
        ngModel · Input / Output · ngIf / ngFor · ngClass / ngStyle · services & dependency
        injection
      </footer>
    </main>
  </div>`,
  styles: [
    `
      .container {
        max-width: 1400px;
        margin: auto;
        padding: 0 40px;
      }
      header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid #e0e6d8;
        padding: 27px 0;
        gap: 20px;
      }
      .brand {
        font-size: 21px;
        font-weight: 600;
        text-decoration: none;
        letter-spacing: -0.7px;
        color: #2b4d35;
      }
      .brand span {
        font-size: 11px;
        font-weight: 400;
        color: #8a9a7d;
        letter-spacing: 0;
        margin-left: 10px;
      }
      main {
        padding: 38px 0;
      }
      .intro {
        background: #eaf0e0;
        border: 1px solid #e0e8d5;
        border-radius: 12px;
        padding: 35px;
        margin-bottom: 30px;
      }
      .eyebrow {
        font-size: 9px;
        letter-spacing: 2px;
        color: #799366;
      }
      h1 {
        font:
          43px/1.1 Georgia,
          serif;
        font-weight: 400;
        letter-spacing: -1.5px;
        margin: 20px 0;
      }
      h1 em {
        color: #7c9467;
      }
      .intro p {
        font-size: 12px;
        color: #8a997b;
        max-width: 530px;
        line-height: 1.8;
      }
      .layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 300px;
        gap: 28px;
        align-items: start;
      }
      .toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 22px;
      }
      .toolbar input {
        border: 1px solid #dce5d2;
        border-radius: 7px;
        background: #fff;
        padding: 12px 15px;
        max-width: 360px;
        width: 100%;
        font-size: 11px;
        color: #34512b;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 17px;
      }
      footer {
        font-size: 10px;
        line-height: 2;
        color: #8a997b;
        border-top: 1px solid #dfe6d7;
        margin-top: 35px;
        padding-top: 25px;
      }
      .error {
        padding: 20px;
        background: #f4e7db;
        border-radius: 7px;
        margin-bottom: 20px;
        color: #a37053;
      }
      @media (max-width: 1100px) {
        .layout {
          grid-template-columns: minmax(0, 1fr) 270px;
        }
        .grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .container {
          padding: 0 25px;
        }
        .toolbar campus-cart-count {
          display: none;
        }
      }
      @media (max-width: 760px) {
        .layout {
          grid-template-columns: 1fr;
        }
        header {
          align-items: flex-start;
          flex-direction: column;
          gap: 15px;
        }
        .container {
          padding: 0 18px;
        }
        .intro {
          padding: 26px;
        }
        h1 {
          font-size: 36px;
        }
        .intro p {
          font-size: 11px;
        }
        .grid {
          gap: 13px;
        }
        .brand {
          font-size: 19px;
        }
        .brand span {
          font-size: 10px;
        }
        main {
          padding-top: 25px;
        }
      }
    `,
  ],
})
class AppComponent implements OnInit {
  private catalog = inject(CatalogService);
  private cd = inject(ChangeDetectorRef);
  cart = inject(CartService);
  products: Product[] = [];
  query = '';
  loading = true;
  error = '';
  ngOnInit() {
    void this.load();
  }
  async load() {
    this.error = '';
    this.loading = true;
    try {
      this.products = await this.catalog.list();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load catalog';
    } finally {
      this.loading = false;
      this.cd.markForCheck();
    }
  }
  get filtered() {
    return this.products.filter((p) =>
      (p.name + ' ' + p.category + ' ' + p.description)
        .toLowerCase()
        .includes(this.query.toLowerCase()),
    );
  }
}
bootstrapApplication(AppComponent).catch((error) => {
  console.error(error);
  document.body.textContent =
    'The Angular companion could not start. See the browser console and rebuild with npm run build:angular.';
});
