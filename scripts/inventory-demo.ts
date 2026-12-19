import { Inventory, isCategory, type InventoryItem } from '@campuscart/shared';
const inventory = new Inventory<InventoryItem>();
const items: InventoryItem[] = [
  {
    id: 1,
    name: 'Keyboard',
    category: 'Electronics',
    price: 6800,
    quantity: 6,
    description: 'Compact mechanical keyboard',
  },
  { id: 2, name: 'Clean Code', category: 'Books', price: 1800, quantity: 5 },
  { id: 3, name: 'Hoodie', category: 'Clothing', price: 2800, quantity: 14 },
  { id: 4, name: 'Coffee', category: 'Food', price: 950, quantity: 18 },
  { id: 5, name: 'Notebook', category: 'Stationery', price: 550, quantity: 48 },
];
for (const item of items) inventory.addItem(item);
console.log('Items:', inventory.listAllItems());
console.log('Duplicate rejected:', !inventory.addItem(items[0]));
console.log('Find ID 2:', inventory.getItemById(2));
console.log('Update stock:', inventory.updateItemQuantity(1, 12));
console.log('Invalid quantity rejected:', !inventory.updateItemQuantity(1, -1));
console.log('Missing ID rejected:', !inventory.updateItemQuantity(999, 2));
console.log('Books:', inventory.listItemsByCategory('Books'));
console.log('Type guard:', isCategory('Electronics'), isCategory('Unknown'));
console.log('Remove ID 5:', inventory.removeItem(5));
console.log('Remove missing ID:', inventory.removeItem(999));
