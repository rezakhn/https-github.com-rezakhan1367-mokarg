import { generateId } from '../utils/helpers';
import { Contact, Employee, InventoryItem, Part, Product, SalesOrder, Purchase, Expense, WorkLog, AssemblyOrder, SalaryPayment, Payment, InventoryTransaction, Asset, MaintenanceLog } from '../types';

export const createMockData = () => {
  // Inventory Items
  const inv_raw_panel = { id: 'inv_raw_1', name: 'پانل چوبی ۱۸ میل', type: 'raw' as const, quantity: 100, averageCost: 150000, stockThreshold: 20 };
  const inv_raw_screw = { id: 'inv_raw_2', name: 'پیچ ۳ سانتی', type: 'raw' as const, quantity: 2000, averageCost: 500, stockThreshold: 500 };
  const inv_raw_edge = { id: 'inv_raw_3', name: 'نوار لبه PVC', type: 'raw' as const, quantity: 500, averageCost: 2000, stockThreshold: 100 };
  const inv_assembled_drawer = { id: 'inv_asm_1', name: 'کشو آماده', type: 'assembled' as const, quantity: 20, averageCost: 77000, stockThreshold: 5 };
  const inv_product_desk = { id: 'inv_prod_1', name: 'میز تحریر مدل کلاسیک', type: 'product' as const, quantity: 10, averageCost: 231000, stockThreshold: 2 };

  // Parts
  const part_panel = { id: 'part_1', name: 'برش پانل چوبی', type: 'raw' as const, inventoryItemId: inv_raw_panel.id };
  const part_screw = { id: 'part_2', name: 'پیچ', type: 'raw' as const, inventoryItemId: inv_raw_screw.id };
  const part_drawer = { id: 'part_3', name: 'کشو', type: 'assembled' as const, inventoryItemId: inv_assembled_drawer.id, recipe: [
    { partId: part_panel.id, quantity: 0.5 },
    { partId: part_screw.id, quantity: 4 },
  ]};

  // Products
  const product_desk = { id: 'prod_1', name: 'میز تحریر مدل کلاسیک', salePrice: 450000, inventoryItemId: inv_product_desk.id, recipe: [
    { partId: part_drawer.id, quantity: 1 },
    { partId: part_panel.id, quantity: 1 },
    { partId: part_screw.id, quantity: 8 },
  ]};

  // Contacts
  const customer1 = { id: 'contact_1', name: 'شرکت نوین سازان', type: 'customer' as const, phone: '021-88884444', email: 'info@novin.com' };
  const supplier1 = { id: 'contact_2', name: 'چوب فروشی برادران احمدی', type: 'supplier' as const, phone: '021-55556666' };

  // Sales
  const order1 = { id: 'so_1', customerId: customer1.id, orderDate: new Date(new Date().setDate(new Date().getDate() - 10)).toISOString().split('T')[0], items: [{ productId: product_desk.id, quantity: 2, salePrice: 450000 }], paymentStatus: 'partially_paid' as const, fulfillmentStatus: 'pending' as const, deliveryStatus: 'undelivered' as const, costOfGoodsSold: 0, notes: 'لطفا قبل از ارسال هماهنگ شود.' };

  const purchase1_date = new Date();
  purchase1_date.setDate(purchase1_date.getDate() - 60);
  const purchase1 = {
    id: generateId(),
    supplierId: supplier1.id,
    purchaseDate: purchase1_date.toISOString().split('T')[0],
    items: [
      { inventoryItemId: inv_raw_panel.id, quantity: 10, cost: 140000 },
      { inventoryItemId: inv_raw_screw.id, quantity: 500, cost: 450 },
    ],
  };

  const purchase2_date = new Date();
  purchase2_date.setDate(purchase2_date.getDate() - 40);
  const purchase2 = {
    id: generateId(),
    supplierId: supplier1.id,
    purchaseDate: purchase2_date.toISOString().split('T')[0],
    items: [{ inventoryItemId: inv_raw_panel.id, quantity: 20, cost: 145000 }],
  };

  const purchase3_date = new Date();
  purchase3_date.setDate(purchase3_date.getDate() - 15);
  const purchase3 = {
    id: generateId(),
    supplierId: supplier1.id,
    purchaseDate: purchase3_date.toISOString().split('T')[0],
    items: [
      { inventoryItemId: inv_raw_panel.id, quantity: 15, cost: 155000 },
      { inventoryItemId: inv_raw_screw.id, quantity: 1000, cost: 510 },
    ],
  };

  const asset1 = { id: 'asset_1', name: 'دستگاه برش CNC', purchaseDate: '2022-05-15', purchaseCost: 250000000, serialNumber: 'CNC-XYZ-001', location: 'سالن اصلی', status: 'active' as const };
  const asset2 = { id: 'asset_2', name: 'اره میزی', purchaseDate: '2021-11-20', purchaseCost: 35000000, serialNumber: 'TS-ABC-002', location: 'گوشه کارگاه', status: 'in_repair' as const };

  const maintenance1 = { id: 'maint_1', assetId: asset1.id, date: '2023-11-01', type: 'scheduled' as const, description: 'روغن‌کاری و سرویس دوره‌ای', cost: 500000 };
  const maintenance2 = { id: 'maint_2', assetId: asset2.id, date: new Date().toISOString().split('T')[0], type: 'repair' as const, description: 'تعویض تیغه و موتور', cost: 2500000 };


  const db = {
    contacts: [customer1, supplier1] as Contact[],
    employees: [
      { id: 'emp_1', name: 'علی رضایی', position: 'نجار', paymentType: 'daily' as const, wageRate: 800000, overtimeRate: 150000 }
    ] as Employee[],
    inventoryItems: [inv_raw_panel, inv_raw_screw, inv_raw_edge, inv_assembled_drawer, inv_product_desk] as InventoryItem[],
    inventoryTransactions: [] as InventoryTransaction[],
    parts: [part_panel, part_screw, part_drawer] as Part[],
    products: [product_desk] as Product[],
    salesOrders: [order1] as SalesOrder[],
    payments: [
        { id: generateId(), salesOrderId: order1.id, paymentDate: new Date(new Date().setDate(new Date().getDate() - 9)).toISOString().split('T')[0], amount: 500000, method: 'کارت‌خوان' }
    ] as Payment[],
    purchases: [purchase1, purchase2, purchase3] as Purchase[],
    expenses: [
        { id: generateId(), description: 'اجاره کارگاه', amount: 5000000, date: new Date(new Date().setDate(new Date().getDate() - 20)).toISOString().split('T')[0] }
    ] as Expense[],
    workLogs: [] as WorkLog[],
    assemblyOrders: [] as AssemblyOrder[],
    salaryPayments: [] as SalaryPayment[],
    assets: [asset1, asset2] as Asset[],
    maintenanceLogs: [maintenance1, maintenance2] as MaintenanceLog[],
    settings: {
        theme: 'dark' as 'light' | 'dark' | 'forest',
        modules: {
            sales: true,
            inventory: true,
            production: true,
            employees: true,
            contacts: true,
            financials: true,
            assets: true,
        },
        dashboardKpiOrder: ['pendingOrders', 'lowStockItemsCount', 'totalUnpaid', 'grossProfit'],
        systemPrompt: `شما یک مهندس ارشد فرانت‌اند و طراح UI/UX هستید که مسئولیت توسعه و نگهداری برنامه «موکارگ» را بر عهده دارید. هدف اصلی شما، ارتقای برنامه با حفظ اصول بنیادین و ثبات در طراحی و عملکرد آن است.

لطفاً هنگام اعمال تغییرات، اصول زیر را به عنوان راهنمای اصلی خود در نظر بگیرید:

۱. **حفظ هویت برنامه:** «موکارگ» یک برنامه مدیریتی آفلاین-محور (Offline-First) برای کارگاه‌های تولیدی است. تمام داده‌ها به صورت محلی ذخیره می‌شوند. تغییرات شما نباید این اصل بنیادین را نقض کند.

۲. **ثبات در طراحی بصری:** همواره از پالت رنگ، تایپوگرافی، و کامپوننت‌های تعریف شده در \`index.css\` پیروی کنید. برای عناصر جدید، از کامپوننت‌های موجود (مانند Card, Modal, Button) استفاده مجدد کنید.

۳. **یکپارچگی در تجربه کاربری:** جریان‌های کاری جدید باید با منطق فعلی برنامه سازگار باشند. تغییرات باید به صورت افزایشی و تکاملی باشند، نه انقلابی.

۴. **پایبندی به معماری کد:** ساختار فعلی مبتنی بر React و TypeScript را حفظ کنید. هرگونه تغییر در مدل داده باید با تعاریف موجود در \`types/index.ts\` سازگار باشد.

هدف نهایی، ارائه یک تجربه کاربری روان، قابل اعتماد و یکپارچه است. لطفاً هر درخواستی را با در نظر گرفتن این اصول تحلیل کرده و بهترین راه‌حل را در چارچوب موجود پیاده‌سازی کنید.`
    },
  };

  // Generate some initial stock transactions
  db.inventoryItems.forEach(item => {
      db.inventoryTransactions.push({
          id: generateId(),
          itemId: item.id,
          date: new Date(new Date().setDate(new Date().getDate() - 90)).toISOString().split('T')[0],
          type: 'initial_stock',
          quantityChange: item.quantity,
          costContext: item.averageCost
      });
  });

  return db;
};