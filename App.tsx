

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';

// Data and helpers
import { createMockData } from './data/mockData';
import { generateId, calculateRecipeCost, calculateOptimalStockLevels, getOrderShortages, showNotification } from './utils/helpers';

// Types
import { View, ModalType, Contact, Employee, SalesOrder, Purchase, InventoryItem, Product, Part, Expense, WorkLog, AssemblyOrder, Payment, SalaryPayment, InventoryTransaction, RecipeItem, SalesOrderItem, Asset, MaintenanceLog, AppSettings } from './types';

// Views
import {
    AssetsView,
    ContactsView,
    DashboardView,
    EmployeesView,
    FinancialsView,
    HelpView,
    InventoryView,
    InventoryReportView,
    ProductionView,
    SalesView,
    SettingsView
} from './views';

// Modals
import {
    AssemblyOrderCostModal,
    AssemblyOrderFormModal,
    AssetDetailModal,
    AssetFormModal,
    ConfirmDeleteModal,
    ContactDetailModal,
    ContactFormModal,
    EmployeeFormModal,
    EmployeeSalaryHistoryModal,
    ExpenseFormModal,
    // GlobalSearchModal is now implemented inline
    InventoryItemFormModal,
    InventoryLedgerModal,
    InventoryOptimizationModal,
    MaintenanceLogFormModal,
    OnboardingModal,
    PartFormModal,
    PaymentFormModal,
    PnlDrillDownModal,
    ProductFormModal,
    ProductionPlannerModal,
    PurchaseFormModal,
    SalesOrderFormModal,
    SalesOrderPnlModal,
    WorkLogCalendarModal,
    WorkLogFormModal
} from './components/modals';

// --- BREADCRUMBS COMPONENT ---
interface BreadcrumbItem {
    label: string;
    view: View;
}
interface BreadcrumbsProps {
    path: BreadcrumbItem[];
    onNavigate: (view: View) => void;
}
const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ path, onNavigate }) => {
    if (!path || path.length <= 1) { // Don't show if only on dashboard
        return null;
    }

    return (
        <nav aria-label="breadcrumb" className="breadcrumbs-container">
            <ol>
                {path.map((item, index) => {
                    const isLast = index === path.length - 1;
                    return (
                        <React.Fragment key={item.view}>
                            <li className={`breadcrumb-item ${isLast ? 'active' : ''}`}>
                                {isLast ? (
                                    <span aria-current="page">{item.label}</span>
                                ) : (
                                    <a href="#" onClick={(e) => { e.preventDefault(); onNavigate(item.view); }}>
                                        {item.label}
                                    </a>
                                )}
                            </li>
                            {!isLast && <li className="breadcrumb-separator" aria-hidden="true">&rsaquo;</li>}
                        </React.Fragment>
                    );
                })}
            </ol>
        </nav>
    );
};
// --- END BREADCRUMBS COMPONENT ---

const App: React.FC = () => {
    const [db, setDb] = useState(() => {
        try {
            const savedDb = localStorage.getItem('mokargDb');
            if (savedDb) {
                const parsed = JSON.parse(savedDb);
                // For backward compatibility, remove settings from db if they exist
                if (parsed.settings) {
                    // eslint-disable-next-line @typescript-eslint/no-unused-vars
                    const { settings, ...dbData } = parsed;
                    return dbData;
                }
                return parsed;
            }
            const mockData = createMockData();
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { settings, ...dbData } = mockData;
            return dbData;
        } catch (error) {
            console.error("Error loading data from localStorage", error);
            const mockData = createMockData();
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { settings, ...dbData } = mockData;
            return dbData;
        }
    });

    const [settings, setSettings] = useState<AppSettings>(() => {
        try {
            const savedSettings = localStorage.getItem('mokargSettings');
            if (savedSettings) return JSON.parse(savedSettings);
            
            // Check if settings are in old db for migration
            const savedDb = localStorage.getItem('mokargDb');
            if(savedDb){
                const parsedDb = JSON.parse(savedDb);
                if(parsedDb.settings) return parsedDb.settings;
            }

            return createMockData().settings;
        } catch (error) {
            console.error("Error loading settings", error);
            return createMockData().settings;
        }
    });

    const [view, setView] = useState<View>('dashboard');
    const [modal, setModal] = useState<{ type: ModalType | 'globalSearch', data?: any }>({ type: null });
    const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem('mokargOnboardingComplete'));
    const [globalSearchTerm, setGlobalSearchTerm] = useState('');
    const [activeListFilter, setActiveListFilter] = useState<string | null>(null);
    const notifiedOverdueOrdersRef = useRef<Set<string>>(new Set());

    // --- EFFECTS ---
    useEffect(() => {
        try {
            localStorage.setItem('mokargDb', JSON.stringify(db));
        } catch (error) {
            console.error("Error saving data to localStorage", error);
        }
    }, [db]);

    useEffect(() => {
        try {
            localStorage.setItem('mokargSettings', JSON.stringify(settings));
            document.body.setAttribute('data-theme', settings.theme);
        } catch (error) {
            console.error("Error saving settings data", error);
        }
        // Hide loader once the app is ready
        const loader = document.getElementById('app-loader');
        if (loader) {
            loader.classList.add('is-hidden');
        }
    }, [settings]);

    // Effect for checking overdue payments on load
    useEffect(() => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const overdueOrders = db.salesOrders.filter((order: SalesOrder) => 
            order.paymentStatus !== 'paid' && 
            new Date(order.orderDate) < thirtyDaysAgo &&
            !notifiedOverdueOrdersRef.current.has(order.id)
        );

        if (overdueOrders.length > 0) {
            overdueOrders.forEach((order: SalesOrder) => {
                const customer = db.contacts.find((c: Contact) => c.id === order.customerId);
                showNotification('یادآوری پرداخت', {
                    body: `سفارش #${order.id.slice(-6)} برای ${customer?.name || 'N/A'} بیش از ۳۰ روز است که پرداخت نشده.`
                });
                notifiedOverdueOrdersRef.current.add(order.id);
            });
        }
    }, [db.salesOrders, db.contacts]);
    
    const handleSetDbAndSettings = (fullData: any): boolean => {
         const { settings: restoredSettings, ...restoredDb } = fullData;
         if (restoredDb && restoredDb.contacts && restoredSettings) {
            setDb(restoredDb);
            setSettings(restoredSettings);
            return true;
         }
         return false;
    };
    
    const handleReset = () => {
        const mock = createMockData();
        const { settings: defaultSettings, ...defaultDb } = mock;
        setDb(defaultDb);
        setSettings(defaultSettings);
    };

    const handleNavigate = (view: View, filter: string | null = null) => {
        setView(view);
        setActiveListFilter(filter);
    };
    
    // --- DATA HANDLERS ---
    const handleSave = useCallback((collection: keyof typeof db, item: any) => {
        setDb((prevDb: any) => {
            const newDb = { ...prevDb };
            const list = [...newDb[collection]];
            const index = list.findIndex(i => i.id === item.id);
            if (index > -1) {
                list[index] = item;
            } else {
                list.push({ ...item, id: item.id || generateId() });
            }
            newDb[collection] = list.sort((a:any, b:any) => (a.name || '').localeCompare(b.name || ''));
            return newDb;
        });
        setModal({ type: null });
    }, []);

    const handleDelete = useCallback((collection: keyof typeof db, id: string) => {
        setDb((prevDb: any) => {
            const newDb = { ...prevDb };
            newDb[collection] = newDb[collection].filter((item: any) => item.id !== id);
            return newDb;
        });
        setModal({ type: null });
    }, []);

    const handleUpdateSettings = useCallback((newSettings: AppSettings) => {
        setSettings(newSettings);
    }, []);

    const handleSaveInventoryItem = (item: InventoryItem) => {
        if (!item.id) { // New item
            const newItem = { ...item, id: generateId() };
            setDb((prevDb: any) => {
                const newDb = { ...prevDb };
                newDb.inventoryItems = [...newDb.inventoryItems, newItem];
                if (newItem.quantity > 0) {
                     newDb.inventoryTransactions = [...newDb.inventoryTransactions, {
                        id: generateId(),
                        itemId: newItem.id,
                        date: new Date().toISOString().split('T')[0],
                        type: 'initial_stock',
                        quantityChange: newItem.quantity,
                        costContext: newItem.averageCost,
                    }];
                }
                return newDb;
            });
        } else { // Update existing
             handleSave('inventoryItems', item);
        }
        setModal({ type: null });
    };

    const handleSavePurchase = (purchase: Purchase) => {
        const newPurchase = { ...purchase, id: generateId() };
        setDb((prevDb: any) => {
            const newDb = { ...prevDb };
            const inventoryItems = [...newDb.inventoryItems];
            const transactions: InventoryTransaction[] = [...newDb.inventoryTransactions];

            newPurchase.items.forEach(item => {
                const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
                if (invItem) {
                    const totalCost = invItem.averageCost * invItem.quantity + item.cost * item.quantity;
                    const totalQuantity = invItem.quantity + item.quantity;
                    invItem.averageCost = totalCost / totalQuantity;
                    invItem.quantity = totalQuantity;
                    
                    transactions.push({
                        id: generateId(),
                        itemId: invItem.id,
                        date: newPurchase.purchaseDate,
                        type: 'purchase',
                        quantityChange: item.quantity,
                        costContext: item.cost,
                        relatedId: newPurchase.id
                    });
                }
            });
            return { ...newDb, purchases: [...newDb.purchases, newPurchase], inventoryItems, inventoryTransactions: transactions };
        });
        setModal({ type: null });
    };

    const handleSaveSalesOrder = (order: SalesOrder) => handleSave('salesOrders', order);

    const handleSavePayment = (payment: Payment) => {
        const paymentWithId = { ...payment, id: generateId() };
        setDb((prevDb: any) => {
            const newDb = { ...prevDb };
            const payments = [...newDb.payments, paymentWithId];
            const salesOrders = [...newDb.salesOrders];
            const orderIndex = salesOrders.findIndex(o => o.id === payment.salesOrderId);

            if (orderIndex > -1) {
                const order = { ...salesOrders[orderIndex] };
                const orderTotal = order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0);
                const totalPaid = payments
                    .filter(p => p.salesOrderId === order.id)
                    .reduce((sum, p) => sum + p.amount, 0);

                if (totalPaid >= orderTotal) order.paymentStatus = 'paid';
                else if (totalPaid > 0) order.paymentStatus = 'partially_paid';
                else order.paymentStatus = 'unpaid';
                salesOrders[orderIndex] = order;
            }
            return { ...newDb, payments, salesOrders };
        });
        setModal({ type: null });
    };

    const handleFulfillOrder = (orderId: string) => {
        setDb((prevDb: any) => {
            const newDb = { ...prevDb };
            const salesOrders = [...newDb.salesOrders];
            const orderIndex = salesOrders.findIndex(o => o.id === orderId);
            if (orderIndex === -1) return prevDb;
            
            const order = { ...salesOrders[orderIndex] };
            if (order.fulfillmentStatus === 'fulfilled') return prevDb;
            
            // Fix: Explicitly type oldInventoryMap to ensure oldItem is correctly typed as InventoryItem.
            const oldInventoryMap: Map<string, InventoryItem> = new Map(prevDb.inventoryItems.map((i: InventoryItem) => [i.id, i]));
            const inventoryItems = [...newDb.inventoryItems];
            const transactions = [...newDb.inventoryTransactions];
            
            const costOfGoodsSold = order.items.reduce((totalCost, orderItem) => {
                const product = newDb.products.find((p: Product) => p.id === orderItem.productId);
                if (product) {
                    return totalCost + calculateRecipeCost(product.recipe, newDb.parts, newDb.inventoryItems) * orderItem.quantity;
                }
                return totalCost;
            }, 0);

            const requiredRawItems = new Map<string, number>();
            const getRequirements = (recipe: RecipeItem[], multiplier: number) => {
                 recipe.forEach(item => {
                    const part = newDb.parts.find((p: Part) => p.id === item.partId);
                    if (!part) return;
                    if (part.type === 'raw') {
                        const current = requiredRawItems.get(part.inventoryItemId) || 0;
                        requiredRawItems.set(part.inventoryItemId, current + item.quantity * multiplier);
                    } else if (part.type === 'assembled' && part.recipe) {
                        getRequirements(part.recipe, item.quantity * multiplier);
                    }
                });
            };
            
            order.items.forEach((orderItem) => {
                 const product = newDb.products.find((p: Product) => p.id === orderItem.productId);
                 if (product) getRequirements(product.recipe, orderItem.quantity);
            });
            
            for (const [itemId, quantityToReduce] of requiredRawItems.entries()) {
                const invItemIndex = inventoryItems.findIndex(i => i.id === itemId);
                if (invItemIndex > -1) {
                    const oldItem = oldInventoryMap.get(itemId)!;
                    const invItem = {...inventoryItems[invItemIndex]};
                    invItem.quantity -= quantityToReduce;
                    inventoryItems[invItemIndex] = invItem;

                    if (oldItem.quantity >= oldItem.stockThreshold && invItem.quantity < invItem.stockThreshold) {
                         showNotification('هشدار موجودی کم', {
                            body: `موجودی کالای "${invItem.name}" به ${invItem.quantity} عدد رسید.`,
                         });
                    }

                    transactions.push({ id: generateId(), itemId, date: new Date().toISOString().split('T')[0], type: 'production_usage', quantityChange: -quantityToReduce, costContext: invItem.averageCost, relatedId: orderId });
                }
            }

            order.costOfGoodsSold = costOfGoodsSold;
            order.fulfillmentStatus = 'fulfilled';
            salesOrders[orderIndex] = order;

            return { ...newDb, salesOrders, inventoryItems, inventoryTransactions: transactions };
        });
    };

    const handleSetDeliveryStatus = (orderId: string, status: 'delivered' | 'undelivered') => {
         setDb((prevDb: any) => {
            const newDb = { ...prevDb };
            const salesOrders = [...newDb.salesOrders];
            const orderIndex = salesOrders.findIndex(o => o.id === orderId);
            if(orderIndex > -1){
                salesOrders[orderIndex] = {...salesOrders[orderIndex], deliveryStatus: status};
            }
            return {...newDb, salesOrders};
         });
    };
    
    const handleUpdateOrderStatus = (orderId: string, newStatus: 'pending' | 'fulfilled' | 'delivered') => {
        const order = db.salesOrders.find((o: SalesOrder) => o.id === orderId);
        if (!order) return;

        const currentStatus = order.deliveryStatus === 'delivered' ? 'delivered' 
                              : order.fulfillmentStatus === 'fulfilled' ? 'fulfilled' 
                              : 'pending';

        if (currentStatus === newStatus) return; // No change

        // Logic for state transitions
        if (currentStatus === 'pending' && newStatus === 'fulfilled') {
            const shortages = getOrderShortages(order, db);
            if (shortages.length > 0) {
                alert(`امکان آماده‌سازی وجود ندارد. کمبود موجودی: ${shortages.map(s => `${s.name} (${s.shortage})`).join(', ')}`);
                return;
            }
            handleFulfillOrder(orderId);
        } else if (currentStatus === 'fulfilled' && newStatus === 'delivered') {
            handleSetDeliveryStatus(orderId, 'delivered');
        } else if (currentStatus === 'delivered' && newStatus === 'fulfilled') {
            handleSetDeliveryStatus(orderId, 'undelivered');
        } else {
            // Invalid transition (e.g., fulfilled to pending, or pending to delivered)
            console.warn(`Invalid status transition from ${currentStatus} to ${newStatus}`);
        }
    };

    const handleSaveAssemblyOrder = (orderData: {partId: string, quantity: number}) => {
         const newOrder: AssemblyOrder = {
            id: generateId(),
            ...orderData,
            orderDate: new Date().toISOString().split('T')[0],
            status: 'pending',
            additionalCosts: []
        };
        handleSave('assemblyOrders', newOrder);
    };

    const handleCompleteAssembly = (orderId: string) => {
        setDb((prevDb: any) => {
            const newDb = { ...prevDb };
            const order = newDb.assemblyOrders.find((o: AssemblyOrder) => o.id === orderId);
            if (!order || order.status === 'completed') return prevDb;

            const part = newDb.parts.find((p: Part) => p.id === order.partId);
            if (!part || part.type !== 'assembled' || !part.recipe) return prevDb;
            
            // Fix: Explicitly type oldInventoryMap to ensure oldItem is correctly typed as InventoryItem.
            const oldInventoryMap: Map<string, InventoryItem> = new Map(prevDb.inventoryItems.map((i: InventoryItem) => [i.id, i]));
            const inventoryItems = [...newDb.inventoryItems];
            const transactions = [...newDb.inventoryTransactions];

            const materialCost = calculateRecipeCost(part.recipe, newDb.parts, inventoryItems) * order.quantity;
            const additionalCosts = (order.additionalCosts || []).reduce((sum, c) => sum + c.amount, 0);
            const totalCost = materialCost + additionalCosts;
            const unitCost = totalCost / order.quantity;

            const requiredRawItems = new Map<string, number>();
            const getRequirements = (recipe: RecipeItem[], multiplier: number) => {
                 recipe.forEach(item => {
                    const reqPart = newDb.parts.find((p: Part) => p.id === item.partId);
                    if (!reqPart) return;
                    if (reqPart.type === 'raw') {
                        const current = requiredRawItems.get(reqPart.inventoryItemId) || 0;
                        requiredRawItems.set(reqPart.inventoryItemId, current + item.quantity * multiplier);
                    } else if (reqPart.type === 'assembled' && reqPart.recipe) {
                        getRequirements(reqPart.recipe, item.quantity * multiplier);
                    }
                });
            };
            getRequirements(part.recipe, order.quantity);

            // Consume raw materials
            for (const [itemId, quantityToReduce] of requiredRawItems.entries()) {
                const invItemIndex = inventoryItems.findIndex(i => i.id === itemId);
                if (invItemIndex > -1) {
                    const oldItem = oldInventoryMap.get(itemId)!;
                    const invItem = {...inventoryItems[invItemIndex]};
                    invItem.quantity -= quantityToReduce;
                    inventoryItems[invItemIndex] = invItem;

                    if (oldItem.quantity >= oldItem.stockThreshold && invItem.quantity < invItem.stockThreshold) {
                         showNotification('هشدار موجودی کم', {
                            body: `موجودی کالای "${invItem.name}" به ${invItem.quantity} عدد رسید.`,
                         });
                    }

                    transactions.push({ id: generateId(), itemId, date: new Date().toISOString().split('T')[0], type: 'production_usage', quantityChange: -quantityToReduce, costContext: invItem.averageCost, relatedId: orderId });
                }
            }
            
            // Add assembled part to inventory
            const assembledItemIndex = inventoryItems.findIndex(i => i.id === part.inventoryItemId);
            if(assembledItemIndex > -1) {
                const invItem = {...inventoryItems[assembledItemIndex]};
                const oldTotalValue = invItem.averageCost * invItem.quantity;
                const newTotalValue = oldTotalValue + totalCost;
                const newTotalQuantity = invItem.quantity + order.quantity;
                invItem.quantity = newTotalQuantity;
                invItem.averageCost = newTotalValue / newTotalQuantity;
                inventoryItems[assembledItemIndex] = invItem;
                transactions.push({ id: generateId(), itemId: invItem.id, date: new Date().toISOString().split('T')[0], type: 'assembly_output', quantityChange: order.quantity, costContext: unitCost, relatedId: orderId });
            }

            order.status = 'completed';
            
            return { ...newDb, inventoryItems, inventoryTransactions: transactions };
        });
    };

    const handleSaveAssemblyCosts = (orderId: string, costs: { description: string, amount: number }[]) => {
        setDb((prevDb: any) => {
            const newDb = { ...prevDb };
            const assemblyOrders = [...newDb.assemblyOrders];
            const orderIndex = assemblyOrders.findIndex(o => o.id === orderId);
            if(orderIndex > -1){
                assemblyOrders[orderIndex] = {...assemblyOrders[orderIndex], additionalCosts: costs};
            }
            return {...newDb, assemblyOrders};
        });
        setModal({type: null});
    };
    
    const handleSaveWorkLog = (log: WorkLog) => {
        setDb((prevDb: any) => {
            const logs = [...prevDb.workLogs];
            const existingIndex = logs.findIndex(l => l.employeeId === log.employeeId && l.date === log.date);
            if (existingIndex > -1) {
                logs[existingIndex] = { ...logs[existingIndex], ...log };
            } else {
                logs.push({ ...log, id: generateId() });
            }
            return { ...prevDb, workLogs: logs };
        });
        setModal({ type: null });
    };

    const handleFinalizeSalary = (salaryPayment: SalaryPayment) => handleSave('salaryPayments', salaryPayment);

    const handleAddSalaryInstallment = (paymentId: string, installment: { date: string, amount: number }) => {
        setDb((prevDb: any) => {
            const payments = [...prevDb.salaryPayments];
            const paymentIndex = payments.findIndex(p => p.id === paymentId);
            if (paymentIndex > -1) {
                const payment = {...payments[paymentIndex]};
                payment.installments = [...(payment.installments || []), installment];
                payment.paidAmount = (payment.paidAmount || 0) + installment.amount;
                payments[paymentIndex] = payment;
            }
            return { ...prevDb, salaryPayments: payments };
        });
    };
    
    const handleSaveMaintenanceLog = (log: MaintenanceLog) => {
        handleSave('maintenanceLogs', log);
        setModal({ type: null });
    };

    const updateInventoryThreshold = (itemId: string, newThreshold: number) => {
         setDb((prevDb: any) => {
            const inventoryItems = [...prevDb.inventoryItems];
            const itemIndex = inventoryItems.findIndex(i => i.id === itemId);
            if (itemIndex > -1) {
                inventoryItems[itemIndex] = {...inventoryItems[itemIndex], stockThreshold: newThreshold};
            }
            return { ...prevDb, inventoryItems };
         });
    }

    const performSearch = (term: string) => {
        const lowerCaseTerm = term.toLowerCase();
        const results: { type: string; label: string; context: string; data: any; }[] = [];

        // Contacts
        db.contacts.forEach((contact: Contact) => {
            if (contact.name.toLowerCase().includes(lowerCaseTerm) || contact.phone?.includes(lowerCaseTerm) || contact.email?.toLowerCase().includes(lowerCaseTerm)) {
                results.push({ type: 'مخاطب', label: contact.name, context: contact.type === 'customer' ? 'مشتری' : 'تامین‌کننده', data: contact });
            }
        });

        // Employees
        db.employees.forEach((employee: Employee) => {
            if (employee.name.toLowerCase().includes(lowerCaseTerm)) {
                results.push({ type: 'کارمند', label: employee.name, context: employee.position, data: employee });
            }
        });

        // Products
        db.products.forEach((product: Product) => {
            if (product.name.toLowerCase().includes(lowerCaseTerm)) {
                results.push({ type: 'محصول', label: product.name, context: `قیمت: ${product.salePrice.toLocaleString('fa-IR')}`, data: product });
            }
        });

        // Sales Orders
        db.salesOrders.forEach((order: SalesOrder) => {
            if (order.id.toLowerCase().includes(lowerCaseTerm) || order.id.slice(-6).includes(lowerCaseTerm)) {
                const customer = db.contacts.find((c: Contact) => c.id === order.customerId);
                results.push({ type: 'سفارش فروش', label: `سفارش #${order.id.slice(-6)}`, context: `مشتری: ${customer?.name || 'N/A'}`, data: order });
            }
        });

        // Inventory Items
        db.inventoryItems.forEach((item: InventoryItem) => {
            if (item.name.toLowerCase().includes(lowerCaseTerm)) {
                results.push({ type: 'کالای انبار', label: item.name, context: `نوع: ${item.type} | موجودی: ${item.quantity}`, data: item });
            }
        });

        // Parts
        db.parts.forEach((part: Part) => {
            if (part.name.toLowerCase().includes(lowerCaseTerm)) {
                const invItem = db.inventoryItems.find((i: InventoryItem) => i.id === part.inventoryItemId);
                results.push({ type: 'قطعه', label: part.name, context: `نوع: ${part.type} | کالای مرتبط: ${invItem?.name || 'N/A'}`, data: part });
            }
        });

        // Assets
        db.assets.forEach((asset: Asset) => {
            if (asset.name.toLowerCase().includes(lowerCaseTerm) || (asset.serialNumber && asset.serialNumber.toLowerCase().includes(lowerCaseTerm))) {
                results.push({ type: 'دارایی', label: asset.name, context: `شماره سریال: ${asset.serialNumber || 'N/A'}`, data: asset });
            }
        });

        return results;
    };

    const handleGlobalSearchKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && globalSearchTerm.trim().length > 1) {
            const searchResults = performSearch(globalSearchTerm);
            setModal({ type: 'globalSearch', data: { results: searchResults, term: globalSearchTerm, onResultClick: handleSearchResultClick } });
        }
    };

    const handleSearchResultClick = (result: { type: string, data: any }) => {
        setModal({ type: null });
        setGlobalSearchTerm('');
    
        const navigateAndOpenModal = (view: View, modalType: ModalType, data: any) => {
            handleNavigate(view);
            setTimeout(() => setModal({ type: modalType, data }), 50);
        };
    
        switch (result.type) {
            case 'مخاطب':
                navigateAndOpenModal('contacts', 'contactDetail', result.data);
                break;
            case 'سفارش فروش':
                handleNavigate('sales');
                setTimeout(() => {
                    const searchInput = document.getElementById('sales-search-input') as HTMLInputElement;
                    if(searchInput) {
                        searchInput.value = result.data.id.slice(-6);
                        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                }, 50);
                break;
            case 'محصول':
                navigateAndOpenModal('production', 'productForm', result.data);
                break;
            case 'کارمند':
                navigateAndOpenModal('employees', 'employeeForm', result.data);
                break;
            case 'کالای انبار':
                navigateAndOpenModal('inventory', 'inventoryItemForm', result.data);
                break;
            case 'قطعه':
                navigateAndOpenModal('production', 'partForm', result.data);
                break;
            case 'دارایی':
                navigateAndOpenModal('assets', 'assetDetail', result.data);
                break;
        }
    };

    // --- MEMOIZED DATA ---
    const kpis = useMemo(() => {
        const totalUnpaid = db.salesOrders
            .filter((o: SalesOrder) => o.paymentStatus !== 'paid')
            .reduce((total: number, order: SalesOrder) => {
                const orderTotal = order.items.reduce((sum: number, item: SalesOrderItem) => sum + item.quantity * item.salePrice, 0);
                const paidAmount = db.payments
                    .filter((p: Payment) => p.salesOrderId === order.id)
                    .reduce((sum: number, p: Payment) => sum + p.amount, 0);
                return total + (orderTotal - paidAmount);
            }, 0);

        const grossProfit = db.salesOrders
            .filter((o: SalesOrder) => o.fulfillmentStatus === 'fulfilled')
            .reduce((total: number, order: SalesOrder) => {
                const revenue = order.items.reduce((sum: number, item: SalesOrderItem) => sum + item.quantity * item.salePrice, 0);
                return total + (revenue - order.costOfGoodsSold);
            }, 0);

        return {
            pendingOrders: db.salesOrders.filter((o: SalesOrder) => o.fulfillmentStatus === 'pending').length,
            lowStockItemsCount: db.inventoryItems.filter((i: InventoryItem) => i.quantity < i.stockThreshold).length,
            totalUnpaid,
            grossProfit
        };
    }, [db.salesOrders, db.payments, db.inventoryItems]);

    const salesChartData = useMemo(() => {
        const labels: string[] = [];
        const monthKeys: string[] = [];
        const salesByMonth: { [key: string]: number } = {};

        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setDate(1);
            d.setMonth(d.getMonth() - i);
            const month = d.toLocaleDateString('fa-IR', { month: 'short' });
            const key = `${d.getFullYear()}-${d.getMonth()}`;
            labels.push(month);
            monthKeys.push(key);
            salesByMonth[key] = 0;
        }

        db.salesOrders.forEach((order: SalesOrder) => {
            const orderDate = new Date(order.orderDate);
            const key = `${orderDate.getFullYear()}-${orderDate.getMonth()}`;
            if (key in salesByMonth) {
                salesByMonth[key] += order.items.reduce((sum, item) => sum + (item.quantity * item.salePrice), 0);
            }
        });
        
        return { labels, values: monthKeys.map(key => salesByMonth[key]) };
    }, [db.salesOrders]);
    
    const analysisData = useMemo(() => calculateOptimalStockLevels(db), [db]);
    
    // --- RENDER LOGIC ---
    const viewTitles: Record<View, string> = {
        dashboard: 'داشبورد',
        sales: 'فروش',
        inventory: 'انبار و خرید',
        inventoryReport: 'گزارش انبار',
        production: 'تولید',
        employees: 'کارکنان',
        contacts: 'مخاطبین',
        financials: 'امور مالی',
        assets: 'دارایی‌ها',
        settings: 'تنظیمات',
        help: 'راهنمای کامل'
    };

    const breadcrumbPath = useMemo(() => {
        const path = [{ label: 'داشبورد', view: 'dashboard' as View }];
        if (view !== 'dashboard') {
            path.push({ label: viewTitles[view], view: view });
        }
        return path;
    }, [view]);

    const renderView = () => {
        switch(view) {
            case 'dashboard': return <DashboardView kpis={kpis} salesChartData={salesChartData} db={db} setModal={setModal} onNavigate={handleNavigate} settings={settings} onUpdateSettings={setSettings} />;
            case 'sales': return settings.modules.sales && <SalesView db={db} setModal={setModal} onFulfill={handleFulfillOrder} onSetDelivery={handleSetDeliveryStatus} onUpdateStatus={handleUpdateOrderStatus} activeListFilter={activeListFilter} />;
            case 'inventory': return settings.modules.inventory && <InventoryView db={db} setModal={setModal} onDelete={(id, type) => handleDelete(type as any, id)} activeListFilter={activeListFilter} />;
            case 'inventoryReport': return settings.modules.inventory && <InventoryReportView db={db} setModal={setModal} />;
            case 'production': return settings.modules.production && <ProductionView db={db} setModal={setModal} onDelete={(id, type) => handleDelete(type as any, id)} onCompleteAssembly={handleCompleteAssembly}/>;
            case 'employees': return settings.modules.employees && <EmployeesView db={db} setModal={setModal} onDelete={(id) => handleDelete('employees', id)} />;
            case 'contacts': return settings.modules.contacts && <ContactsView db={db} setModal={setModal} onDelete={(id) => handleDelete('contacts', id)} />;
            case 'financials': return settings.modules.financials && <FinancialsView db={db} setModal={setModal} onSaveExpense={(exp) => handleSave('expenses', exp)} onDelete={(id, type) => handleDelete(type as any, id)} />;
            case 'assets': return settings.modules.assets && <AssetsView db={db} setModal={setModal} />;
            case 'settings': return <SettingsView db={db} settings={settings} onUpdateSettings={setSettings} setModal={setModal} onSetDbAndSettings={handleSetDbAndSettings} onReset={handleReset} />;
            case 'help': return <HelpView />;
            default: return <div>نمای انتخاب شده یافت نشد.</div>
        }
    }
    
    const renderModal = () => {
        if (!modal.type) return null;
        
        // --- INLINE GLOBAL SEARCH MODAL ---
        if (modal.type === 'globalSearch') {
            const { results, term, onResultClick } = modal.data;
            const groupedResults = results.reduce((acc: any, result: any) => {
                (acc[result.type] = acc[result.type] || []).push(result);
                return acc;
            }, {});
            return (
                 <div className="modal-overlay" onClick={() => setModal({type: null})}>
                    <div className="modal-content modal-md" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>نتایج جستجو برای: "{term}"</h2>
                            <button onClick={() => setModal({type: null})} className="close-btn"><span className="icon">close</span></button>
                        </div>
                        <div>
                            {results.length > 0 ? (
                                <ul className="search-results-list">
                                    {Object.keys(groupedResults).map(type => (
                                        <li key={type}>
                                            <h4>{type}</h4>
                                            <ul>
                                                {groupedResults[type].map((item: any, index: number) => (
                                                    <li key={`${type}-${index}`} className="search-result-item">
                                                        <a href="#" onClick={(e) => { e.preventDefault(); onResultClick(item); }}>
                                                            <div className="item-label">{item.label}</div>
                                                            <div className="item-context">{item.context}</div>
                                                        </a>
                                                    </li>
                                                ))}
                                            </ul>
                                        </li>
                                    ))}
                                </ul>
                            ) : <p className="text-center text-light">هیچ نتیجه‌ای یافت نشد.</p>}
                        </div>
                    </div>
                </div>
            );
        }
        
        switch(modal.type) {
            case 'contactForm': return <ContactFormModal contact={modal.data} onSave={(c) => handleSave('contacts', c)} onClose={() => setModal({type: null})} />;
            case 'contactDetail': return <ContactDetailModal contact={modal.data} db={db} onClose={() => setModal({type: null})} />;
            case 'employeeForm': return <EmployeeFormModal employee={modal.data} onSave={(e) => handleSave('employees', e)} onClose={() => setModal({type: null})} />;
            case 'salesOrderForm': return <SalesOrderFormModal order={modal.data} customers={db.contacts.filter((c: Contact) => c.type === 'customer')} products={db.products} onSave={handleSaveSalesOrder} onClose={() => setModal({type: null})} />;
            case 'salesOrderPnl': return <SalesOrderPnlModal order={modal.data} db={db} onClose={() => setModal({type: null})} />;
            case 'paymentForm': return <PaymentFormModal order={modal.data} onSave={handleSavePayment} onClose={() => setModal({type: null})} />;
            case 'inventoryItemForm': return <InventoryItemFormModal item={modal.data} onSave={handleSaveInventoryItem} onClose={() => setModal({type: null})} />;
            case 'purchaseForm': return <PurchaseFormModal purchase={modal.data} suppliers={db.contacts.filter((c: Contact) => c.type === 'supplier')} inventoryItems={db.inventoryItems} onSave={handleSavePurchase} onClose={() => setModal({type: null})} />;
            case 'inventoryLedger': return <InventoryLedgerModal item={modal.data} transactions={db.inventoryTransactions.filter((t: any) => t.itemId === modal.data.id)} onClose={() => setModal({type: null})} />;
            case 'expenseForm': return <ExpenseFormModal expense={modal.data} onSave={(exp) => handleSave('expenses', exp)} onClose={() => setModal({type: null})} />;
            case 'productForm': return <ProductFormModal product={modal.data} parts={db.parts} inventoryItems={db.inventoryItems} onSave={(p) => handleSave('products', p)} onClose={() => setModal({type: null})} />;
            case 'partForm': return <PartFormModal part={modal.data} parts={db.parts} inventoryItems={db.inventoryItems} onSave={(p) => handleSave('parts', p)} onClose={() => setModal({type: null})} />;
            case 'assemblyOrderForm': return <AssemblyOrderFormModal data={modal.data} parts={db.parts.filter((p: Part) => p.type === 'assembled')} onSave={handleSaveAssemblyOrder} onClose={() => setModal({type: null})} />;
            case 'assemblyOrderCost': return <AssemblyOrderCostModal order={modal.data} onSave={handleSaveAssemblyCosts} onClose={() => setModal({type: null})} />;
            case 'workLogCalendar': return <WorkLogCalendarModal employee={modal.data} workLogs={db.workLogs} onSave={handleSaveWorkLog} onClose={() => setModal({type: null})} />;
            case 'workLogForm': return <WorkLogFormModal employee={modal.data.employee} workLog={modal.data.workLog} onSave={handleSaveWorkLog} onClose={() => setModal({ type: null })} />;
            case 'salaryHistory': return <EmployeeSalaryHistoryModal employee={modal.data} workLogs={db.workLogs} salaryPayments={db.salaryPayments.filter((p: SalaryPayment) => p.employeeId === modal.data.id)} onFinalize={handleFinalizeSalary} onAddInstallment={handleAddSalaryInstallment} onClose={() => setModal({type: null})} />;
            case 'productionPlanner': return <ProductionPlannerModal db={db} onClose={() => setModal({type: null})} setModal={setModal}/>;
            case 'inventoryOptimization': return <InventoryOptimizationModal analysisData={analysisData} onUpdateThreshold={updateInventoryThreshold} onClose={() => setModal({type: null})} />;
            case 'pnlDrillDown': return <PnlDrillDownModal data={modal.data} db={db} onClose={() => setModal({type: null})} />;
            case 'assetForm': return <AssetFormModal asset={modal.data} onSave={(a) => handleSave('assets', a)} onClose={() => setModal({type: null})} />;
            case 'assetDetail': return <AssetDetailModal asset={modal.data} db={db} setModal={setModal} onClose={() => setModal({type: null})} />;
            case 'maintenanceLogForm': return <MaintenanceLogFormModal assetId={modal.data.assetId} onSave={handleSaveMaintenanceLog} onClose={() => setModal({type: null})} />;
            case 'confirmDelete': return <ConfirmDeleteModal item={modal.data.item} onConfirm={() => handleDelete(modal.data.collection, modal.data.item.id)} onClose={() => setModal({type: null})} />;
            default: return null;
        }
    }
    
    const navItems = [
        { id: 'dashboard', label: 'داشبورد', icon: 'dashboard' },
        { id: 'sales', label: 'فروش', icon: 'point_of_sale' },
        { id: 'inventory', label: 'انبار و خرید', icon: 'inventory_2' },
        { id: 'inventoryReport', label: 'گزارش انبار', icon: 'summarize' },
        { id: 'production', label: 'تولید', icon: 'precision_manufacturing' },
        { id: 'employees', label: 'کارکنان', icon: 'groups' },
        { id: 'contacts', label: 'مخاطبین', icon: 'contacts' },
        { id: 'financials', label: 'امور مالی', icon: 'assessment' },
        { id: 'assets', label: 'دارایی‌ها', icon: 'construction' },
        { id: 'help', label: 'راهنمای کامل', icon: 'help_outline' },
        { id: 'settings', label: 'تنظیمات', icon: 'settings' },
    ];

    const visibleNavItems = useMemo(() => {
        const mainModules = navItems.slice(0, -2); // All but help and settings
        const utilityModules = navItems.slice(-2); // Help and settings
        
        const visibleMain = mainModules.filter(item => {
            if (item.id === 'dashboard') return true;
            if (item.id === 'inventoryReport') {
                return settings.modules.inventory;
            }
            if (item.id in settings.modules) {
                return settings.modules[item.id as keyof AppSettings['modules']];
            }
            return false;
        });

        return [...visibleMain, ...utilityModules];
    }, [settings]);
    
    return (
        <div className="app-container">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <span className="icon">hardware</span>
                    <h1>موکارگ</h1>
                </div>
                <nav>
                    {visibleNavItems.map((v, index) => (
                        <React.Fragment key={v.id}>
                            {/* Add a divider before help/settings on desktop */}
                            {v.id === 'help' && <div style={{flexGrow: 1}}></div>}
                             <button className={`nav-item ${view === v.id ? 'active' : ''}`} onClick={() => handleNavigate(v.id as View)} title={v.label}>
                                <span className="icon">{v.icon}</span>
                                <span className="nav-item-label">{v.label}</span>
                            </button>
                        </React.Fragment>
                    ))}
                </nav>
            </aside>
            <main className="main-content">
                <header className="main-header">
                    <div className="header-title">
                        <h2>{viewTitles[view]}</h2>
                    </div>
                    <div className="header-search">
                         <span className="icon">search</span>
                         <input 
                            type="text" 
                            placeholder="جستجوی سریع در همه جا..." 
                            value={globalSearchTerm}
                            onChange={(e) => setGlobalSearchTerm(e.target.value)}
                            onKeyDown={handleGlobalSearchKeyDown}
                        />
                    </div>
                    <div className="header-actions">
                        {settings.modules.sales && (
                            <button className="btn btn-primary" onClick={() => setModal({type: 'salesOrderForm', data: null})}>
                                <span className="icon">add</span> سفارش جدید
                            </button>
                        )}
                         {settings.modules.production && (
                            <button className="btn btn-secondary" onClick={() => setModal({type: 'productionPlanner'})}>
                                <span className="icon">event_note</span> برنامه‌ریز تولید
                            </button>
                         )}
                    </div>
                </header>
                <div className="content-area">
                   <Breadcrumbs path={breadcrumbPath} onNavigate={handleNavigate} />
                   {renderView()}
                </div>
            </main>
            {showOnboarding && <OnboardingModal onComplete={() => {setShowOnboarding(false); localStorage.setItem('mokargOnboardingComplete', 'true');}} />}
            {modal.type && renderModal()}
        </div>
    );
};

export default App;