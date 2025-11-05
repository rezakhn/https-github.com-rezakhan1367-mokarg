export type View = 'dashboard' | 'sales' | 'inventory' | 'production' | 'employees' | 'contacts' | 'financials' | 'assets' | 'settings' | 'help' | 'inventoryReport';

export type ModalType =
    | 'contactForm'
    | 'contactDetail'
    | 'employeeForm'
    | 'salesOrderForm'
    | 'salesOrderPnl'
    | 'paymentForm'
    | 'confirmDelete'
    | 'inventoryItemForm'
    | 'purchaseForm'
    | 'inventoryLedger'
    | 'expenseForm'
    | 'productForm'
    | 'partForm'
    | 'assemblyOrderForm'
    | 'assemblyOrderCost'
    | 'workLogCalendar'
    | 'salaryHistory'
    | 'productionPlanner'
    | 'inventoryOptimization'
    | 'onboarding'
    | 'assetForm'
    | 'assetDetail'
    | 'maintenanceLogForm'
    | 'workLogForm'
    | 'pnlDrillDown'
    | null;

export interface AppSettings {
    theme: 'light' | 'dark' | 'forest';
    modules: {
        sales: boolean;
        inventory: boolean;
        production: boolean;
        employees: boolean;
        contacts: boolean;
        financials: boolean;
        assets: boolean;
    };
    dashboardKpiOrder?: string[];
    systemPrompt?: string;
}

export interface Contact {
    id: string;
    name: string;
    type: 'customer' | 'supplier';
    phone?: string;
    email?: string;
    address?: string;
    notes?: string;
}

export interface Employee {
    id: string;
    name: string;
    position: string;
    paymentType: 'daily' | 'hourly';
    wageRate: number; // per day or per hour
    overtimeRate: number; // per hour
}

export interface WorkLog {
    id: string;
    employeeId: string;
    date: string; // YYYY-MM-DD
    hoursWorked: number;
    overtimeHours: number;
}

export interface SalaryPayment {
    id: string;
    employeeId: string;
    periodStartDate: string;
    periodEndDate: string;
    totalSalary: number;
    paidAmount: number;
    paymentDate: string;
    installments: { date: string, amount: number }[];
}


export interface SalesOrderItem {
    productId: string;
    quantity: number;
    salePrice: number;
}

export interface SalesOrder {
    id: string;
    customerId: string;
    orderDate: string; // YYYY-MM-DD
    items: SalesOrderItem[];
    paymentStatus: 'unpaid' | 'partially_paid' | 'paid';
    fulfillmentStatus: 'pending' | 'fulfilled';
    deliveryStatus: 'undelivered' | 'delivered';
    costOfGoodsSold: number;
    notes?: string;
}

export interface Payment {
    id: string;
    salesOrderId: string;
    paymentDate: string; // YYYY-MM-DD
    amount: number;
    method: string;
}

export interface PurchaseItem {
    inventoryItemId: string;
    quantity: number;
    cost: number;
}

export interface Purchase {
    id: string;
    supplierId: string;
    purchaseDate: string; // YYYY-MM-DD
    items: PurchaseItem[];
}

export interface Expense {
    id: string;
    description: string;
    amount: number;
    date: string; // YYYY-MM-DD
}

export interface InventoryItem {
    id: string;
    name: string;
    type: 'raw' | 'assembled' | 'product';
    quantity: number;
    averageCost: number;
    stockThreshold: number;
}

export interface InventoryTransaction {
    id: string;
    itemId: string;
    date: string; // YYYY-MM-DD
    type: 'purchase' | 'sale' | 'production_usage' | 'assembly_output' | 'adjustment' | 'initial_stock';
    quantityChange: number;
    costContext: number; // cost at the time of transaction
    relatedId?: string; // purchaseId, salesOrderId, etc.
}

export interface RecipeItem {
    partId: string;
    quantity: number;
}

export interface Part {
    id: string;
    name: string;
    type: 'raw' | 'assembled';
    inventoryItemId: string; // links to an inventory item
    recipe?: RecipeItem[]; // only for 'assembled' type
}

export interface Product {
    id: string;
    name: string;
    salePrice: number;
    inventoryItemId: string; // links to an inventory item of type 'product'
    recipe: RecipeItem[];
}

export interface AssemblyOrder {
    id: string;
    partId: string; // part to assemble
    quantity: number;
    orderDate: string; // YYYY-MM-DD
    status: 'pending' | 'completed';
    additionalCosts: { description: string, amount: number }[];
}

export interface Asset {
    id: string;
    name: string;
    purchaseDate: string;
    purchaseCost: number;
    serialNumber?: string;
    location?: string;
    status: 'active' | 'in_repair' | 'decommissioned';
}

export interface MaintenanceLog {
    id: string;
    assetId: string;
    date: string;
    type: 'scheduled' | 'repair' | 'inspection';
    description: string;
    cost: number;
}