import bcrypt from 'bcryptjs';
import { UserModel, ProductModel, NoteModel } from './models.js';
export const demoProducts = [
  {
    name: 'Studio wireless headphones',
    description:
      'Find your focus. Comfortable over-ear headphones with rich sound, soft cushions, and a 30-hour battery. Includes a carrying pouch.',
    price: 4500,
    category: 'Electronics',
    quantity: 12,
    image: '/products/headphones.svg',
    featured: true,
  },
  {
    name: 'The essential study notebook',
    description:
      'A little space for big ideas. A5 dotted notebook with 160 pages of smooth, ink-friendly paper and a durable forest-green cover.',
    price: 550,
    category: 'Stationery',
    quantity: 48,
    image: '/products/notebook.svg',
    featured: true,
  },
  {
    name: 'Everyday campus backpack',
    description:
      'Built for the campus commute. Water-resistant fabric, padded 15-inch laptop sleeve, and thoughtful pockets for all your essentials.',
    price: 3200,
    category: 'Clothing',
    quantity: 8,
    image: '/products/backpack.svg',
    featured: true,
  },
  {
    name: 'Clean Code · Student edition',
    description:
      'Write code that tells a story. A gently used paperback covering readable functions, useful names, and practical software craftsmanship.',
    price: 1800,
    category: 'Books',
    quantity: 5,
    image: '/products/books.svg',
    featured: true,
  },
  {
    name: 'Mechanical keyboard · Sand',
    description:
      'Make every keystroke count. Compact 65% mechanical keyboard with quiet tactile switches, warm neutral keycaps, and USB-C connection.',
    price: 6800,
    category: 'Electronics',
    quantity: 6,
    image: '/products/keyboard.svg',
    featured: false,
  },
  {
    name: 'Keep-cool stainless bottle',
    description:
      'Hydrate between lectures. Reusable 650ml insulated stainless steel bottle in sage, with a leak-resistant cap and easy carry loop.',
    price: 1400,
    category: 'Stationery',
    quantity: 20,
    image: '/products/bottle.svg',
    featured: false,
  },
  {
    name: 'Campus comfort hoodie',
    description:
      'For early lectures and late-night study sessions. Soft cotton blend hoodie with a relaxed fit, front pocket, and embroidered campus mark.',
    price: 2800,
    category: 'Clothing',
    quantity: 14,
    image: '/products/hoodie.svg',
    featured: false,
  },
  {
    name: 'Coffee break · House blend',
    description:
      'Your next study companion. 250g of freshly roasted medium blend ground coffee with notes of chocolate and toasted nuts.',
    price: 950,
    category: 'Food',
    quantity: 18,
    image: '/products/coffee.svg',
    featured: false,
  },
  {
    name: 'Scientific calculator',
    description:
      'Ready for the next problem. A reliable scientific calculator for algebra, statistics, and engineering with a clear two-line display.',
    price: 2400,
    category: 'Electronics',
    quantity: 0,
    image: '/products/calculator.svg',
    featured: false,
  },
  {
    name: 'Linear algebra companion',
    description:
      'A practical guide to matrices, vector spaces, eigenvalues, and diagonalization with worked examples and revision exercises.',
    price: 1250,
    category: 'Books',
    quantity: 7,
    image: '/products/books.svg',
    featured: false,
  },
  {
    name: 'Lecture notes · Ocean blue',
    description:
      'Keep every lecture together. Ruled A5 notebook with 120 recycled paper pages, a stitched spine, and a soft ocean-blue cover.',
    price: 450,
    category: 'Stationery',
    quantity: 35,
    image: '/products/notebook.svg',
    featured: false,
  },
  {
    name: 'Pocket coffee · Exam pack',
    description:
      'A small pick-me-up for revision week. Six individually packed drip coffee bags made with the same campus house blend.',
    price: 650,
    category: 'Food',
    quantity: 24,
    image: '/products/coffee.svg',
    featured: false,
  },
];
export async function seedDemo() {
  // Only inserts missing demo records; never deletes, resets, or replaces existing data.
  const accounts: { name: string; email: string; password: string; role: 'student' | 'admin' }[] = [
    {
      name: 'Muhammad Raja',
      email: 'student@campuscart.local',
      password: 'CampusStudent!2026',
      role: 'student',
    },
    {
      name: 'Campus Admin',
      email: 'admin@campuscart.local',
      password: 'CampusAdmin!2026',
      role: 'admin',
    },
  ];
  let newStudent = false;
  for (const account of accounts) {
    if (!(await UserModel.exists({ email: account.email }))) {
      await UserModel.create({ ...account, password: await bcrypt.hash(account.password, 12) });
      if (account.role === 'student') newStudent = true;
    }
  }
  const admin = await UserModel.findOne({ email: accounts[1].email });
  if (!admin) return;
  for (const [index, product] of demoProducts.entries()) {
    const seedKey = `campus-pick-${index + 1}`;
    await ProductModel.updateOne(
      { seedKey },
      { $setOnInsert: { ...product, seedKey, seller: admin._id } },
      { upsert: true, runValidators: true },
    );
  }
  const student = await UserModel.findOne({ email: accounts[0].email });
  if (student && newStudent) {
    await NoteModel.insertMany([
      {
        user: student._id,
        title: 'AWT project demo checklist',
        content:
          'Show the catalog filters, add an item to the cart, place a pickup order, and open the admin inventory.',
        completed: false,
      },
      {
        user: student._id,
        title: 'Revise React hooks',
        content:
          'useState for forms; useEffect for API calls; useContext for shared state; useRef for focus; useMemo and useCallback for stable calculations and handlers.',
        completed: false,
      },
      {
        user: student._id,
        title: 'MongoDB relationships',
        content:
          'Products reference their seller. Orders reference their buyer. Mongoose populate returns readable related documents.',
        completed: true,
      },
    ]);
  }
  console.log('Demo accounts and catalog are available. Existing records preserved.');
}
