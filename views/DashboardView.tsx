import React, { useMemo, useState, useRef } from 'react';
import { SalesOrder, InventoryItem, Employee, WorkLog, Purchase, Contact, Payment, View, AppSettings } from '../types';
import { KpiCard, BarChart } from '../components/common';
import { formatCurrency, formatDate, getFulfillableOrders, getRequiredAssembliesForPendingOrders } from '../utils/helpers';
import { createMockData } from '../data/mockData';

interface DashboardViewProps {
    kpis: any;
    salesChartData: { values: number[]; labels: string[] };
    db: any;
    setModal: (modal: any) => void;
    onNavigate: (view: View, filter?: string) => void;
    settings: AppSettings;
    onUpdateSettings: (settings: AppSettings) => void;
}

export const DashboardView = ({ kpis, salesChartData, db, setModal, onNavigate, settings, onUpdateSettings }: DashboardViewProps) => {
    
    const defaultKpiOrder = ['pendingOrders', 'lowStockItemsCount', 'totalUnpaid', 'grossProfit'];
    const [kpiOrder, setKpiOrder] = useState(settings.dashboardKpiOrder || defaultKpiOrder);
    const draggedItem = useRef<string | null>(null);
    const dragOverItem = useRef<string | null>(null);

    const kpiDataMap: { [key: string]: { label: string, value: string, icon: string, isClickable: boolean, onClick: () => void, module: keyof AppSettings['modules'] | 'financials' } } = {
        pendingOrders: { label: "سفارشات در انتظار", value: kpis.pendingOrders.toString(), icon: "pending_actions", isClickable: true, onClick: () => onNavigate('sales', 'pending'), module: 'sales' },
        lowStockItemsCount: { label: "موجودی در خطر", value: kpis.lowStockItemsCount.toString(), icon: "warning", isClickable: true, onClick: () => onNavigate('inventory', 'low_stock'), module: 'inventory' },
        totalUnpaid: { label: "جمع بدهی مشتریان", value: formatCurrency(kpis.totalUnpaid), icon: "account_balance_wallet", isClickable: true, onClick: () => onNavigate('sales', 'unpaid'), module: 'sales' },
        grossProfit: { label: "سود ناخالص", value: formatCurrency(kpis.grossProfit), icon: "trending_up", isClickable: true, onClick: () => onNavigate('financials'), module: 'financials' }
    };

    const handleDragSort = () => {
        if (draggedItem.current === null || dragOverItem.current === null) return;

        const newKpiOrder = [...kpiOrder];
        const draggedItemIndex = newKpiOrder.indexOf(draggedItem.current);
        const dragOverItemIndex = newKpiOrder.indexOf(dragOverItem.current);
        
        // Swap items
        const [removed] = newKpiOrder.splice(draggedItemIndex, 1);
        newKpiOrder.splice(dragOverItemIndex, 0, removed);
        
        draggedItem.current = null;
        dragOverItem.current = null;

        setKpiOrder(newKpiOrder);
        onUpdateSettings({ ...settings, dashboardKpiOrder: newKpiOrder });
    };

    const alerts = useMemo(() => {
        const lowStockItems = db.inventoryItems.filter((item: InventoryItem) => item.quantity < item.stockThreshold);

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const paymentsByOrderId = db.payments.reduce((acc: {[key: string]: number}, p: Payment) => {
            if (!acc[p.salesOrderId]) {
                acc[p.salesOrderId] = 0;
            }
            acc[p.salesOrderId] += p.amount;
            return acc;
        }, {});
        const customersById = new Map(db.contacts.map((c: Contact) => [c.id, c]));

        const unpaidOldOrders = db.salesOrders
            .filter((order: SalesOrder) => 
                order.paymentStatus !== 'paid' && new Date(order.orderDate) < thirtyDaysAgo
            )
            .map((order: SalesOrder) => {
                const customer = customersById.get(order.customerId);
                const orderTotal = order.items.reduce((sum, item) => sum + (item.quantity * item.salePrice), 0);
                const paidAmount = paymentsByOrderId[order.id] || 0;
                const balance = orderTotal - paidAmount;
                return { ...order, customer, balance };
            });

        const todayStr = new Date().toISOString().split('T')[0];
        const employeesWithWorkLogToday = new Set(
            db.workLogs.filter((wl: WorkLog) => wl.date === todayStr).map((wl: WorkLog) => wl.employeeId)
        );
        const missingWorkLogs = db.employees.filter((emp: Employee) => !employeesWithWorkLogToday.has(emp.id));

        return { lowStockItems, unpaidOldOrders, missingWorkLogs };
    }, [db]);

    const recentActivity = useMemo(() => {
        const sales = db.salesOrders.map((o: SalesOrder) => ({...o, type: 'sale', date: o.orderDate}));
        const purchases = db.purchases.map((p: Purchase) => ({...p, type: 'purchase', date: p.purchaseDate}));
        
        return [...sales, ...purchases]
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 5);
    }, [db.salesOrders, db.purchases]);
    
    // --- SMART SUGGESTIONS LOGIC ---
    const fulfillableOrders = useMemo(() => getFulfillableOrders(db), [db]);
    const lowStockItemsForRestock = useMemo(() => db.inventoryItems.filter((item: InventoryItem) => item.quantity < item.stockThreshold && item.type === 'raw'), [db.inventoryItems]);
    const requiredAssemblies = useMemo(() => getRequiredAssembliesForPendingOrders(db), [db]);

    const handleCreateRestockOrder = () => {
        const purchaseItems = lowStockItemsForRestock.map((item: InventoryItem) => ({
            inventoryItemId: item.id,
            quantity: Math.ceil((item.stockThreshold * 2) - item.quantity),
            cost: item.averageCost
        }));
        if (purchaseItems.length === 0) return;
        const newPurchase = {
            supplierId: '',
            purchaseDate: new Date().toISOString().split('T')[0],
            items: purchaseItems
        };
        setModal({ type: 'purchaseForm', data: newPurchase });
    };

    const handleCreateAssemblyOrder = (partId: string, quantity: number) => {
        setModal({ type: 'assemblyOrderForm', data: { partId, quantity: Math.ceil(quantity) } });
    };


    const hasAlerts = (settings.modules.inventory && alerts.lowStockItems.length > 0) || 
                      (settings.modules.sales && alerts.unpaidOldOrders.length > 0) || 
                      (settings.modules.employees && alerts.missingWorkLogs.length > 0);
    
    const hasSuggestions = (settings.modules.sales && fulfillableOrders.length > 0) ||
                           (settings.modules.inventory && lowStockItemsForRestock.length > 0) ||
                           (settings.modules.production && requiredAssemblies.length > 0);

    const handleSendReminder = (order: SalesOrder, balance: number, customer: Contact | undefined) => {
        const email = customer?.email || '[ایمیل یافت نشد]';
        const message = `
            ارسال ایمیل یادآوری به: ${email}
            ===================================
            موضوع: یادآوری پرداخت برای سفارش شماره ${order.id.slice(-6)}

            سلام ${customer?.name || 'مشتری گرامی'},

            این یک یادآوری دوستانه در مورد فاکتور پرداخت نشده شما برای سفارش شماره ${order.id.slice(-6)} به مبلغ ${formatCurrency(balance)} است.
            
            لطفا در اسرع وقت نسبت به تسویه حساب اقدام فرمایید.

            با تشکر,
            تیم موکارگ
        `;
        alert(message.trim().replace(/^\s+/gm, ''));
    };


    return (
        <>
            <div className="card">
                <h3>اقدامات سریع</h3>
                <div className="quick-actions mt-4">
                    {settings.modules.sales && (
                        <button className="btn btn-primary" onClick={() => setModal({type: 'salesOrderForm', data: null})}>
                            <span className="icon">add_shopping_cart</span> سفارش جدید
                        </button>
                    )}
                    {settings.modules.inventory && (
                        <button className="btn btn-primary" onClick={() => setModal({type: 'purchaseForm', data: null})}>
                            <span className="icon">shopping_bag</span> خرید جدید
                        </button>
                    )}
                    {settings.modules.employees && (
                        <button className="btn btn-primary" onClick={() => setModal({type: 'workLogCalendar', data: db.employees[0]})} disabled={db.employees.length === 0}>
                            <span className="icon">edit_calendar</span> ثبت کارکرد
                        </button>
                    )}
                </div>
            </div>

            {hasAlerts && (
                <div className="alerts-panel">
                    <h3><span className="icon">warning</span> هشدارهای حیاتی</h3>
                    <ul>
                        {settings.modules.inventory && alerts.lowStockItems.length > 0 && (
                            <li>
                                <div className="w-100">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="d-flex align-items-center gap-2">
                                            <span className="icon">inventory_2</span>
                                            <span>
                                                <strong>{alerts.lowStockItems.length} کالا</strong> با موجودی کم: {alerts.lowStockItems.slice(0, 3).map((item: InventoryItem) => item.name).join('، ')}{alerts.lowStockItems.length > 3 ? '...' : ''}
                                            </span>
                                        </div>
                                        <button className="btn btn-sm btn-secondary" onClick={() => onNavigate('inventory', 'low_stock')}>مشاهده همه</button>
                                    </div>
                                    <ul className="alert-item-list">
                                        {alerts.lowStockItems.slice(0, 3).map((item: InventoryItem) => (
                                            <li key={item.id}>
                                                <span>{item.name}</span>
                                                <span className="text-light">
                                                    موجودی: <strong className="text-danger">{item.quantity}</strong> (آستانه: {item.stockThreshold})
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </li>
                        )}
                        {settings.modules.sales && alerts.unpaidOldOrders.map((order: any) => {
                            return (
                                <li key={order.id}>
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="icon">request_quote</span>
                                        <span>
                                            سفارش <strong>{order.id.slice(-6)}</strong> ({order.customer?.name || 'N/A'}) به مبلغ <strong>{formatCurrency(order.balance)}</strong> پرداخت نشده.
                                        </span>
                                    </div>
                                    <button className="btn btn-sm btn-secondary" onClick={() => handleSendReminder(order, order.balance, order.customer)}>ارسال یادآوری</button>
                                </li>
                            );
                        })}

                        {settings.modules.employees && alerts.missingWorkLogs.length > 0 && (
                             <li>
                                <div className="d-flex align-items-center gap-2">
                                    <span className="icon">person_off</span>
                                    <strong>{alerts.missingWorkLogs.length} کارمند</strong> کارکرد امروز خود را ثبت نکرده‌اند: {alerts.missingWorkLogs.map((e: Employee) => e.name).join(', ')}.
                                </div>
                             </li>
                        )}
                    </ul>
                </div>
            )}
            
            {hasSuggestions && (
                 <div className="card">
                    <h3><span className="icon" style={{color: 'var(--primary-color)'}}>auto_awesome</span> پیشنهادات هوشمند</h3>
                     <ul className="suggestions-list">
                        {settings.modules.sales && fulfillableOrders.length > 0 && (
                            <li className="suggestion-item">
                                <div className="suggestion-item-info">
                                    <span className="icon">task_alt</span>
                                    <span>شما <strong>{fulfillableOrders.length} سفارش</strong> آماده برای تکمیل دارید.</span>
                                </div>
                                <button className="btn btn-sm btn-secondary" onClick={() => onNavigate('sales', 'fulfillable')}>مشاهده سفارشات</button>
                            </li>
                        )}
                         {settings.modules.inventory && lowStockItemsForRestock.length > 0 && (
                            <li className="suggestion-item">
                                <div className="suggestion-item-info">
                                    <span className="icon">add_shopping_cart</span>
                                    <span><strong>{lowStockItemsForRestock.length} ماده اولیه</strong> زیر آستانه موجودی است.</span>
                                </div>
                                <button className="btn btn-sm btn-secondary" onClick={handleCreateRestockOrder}>ایجاد سفارش خرید</button>
                            </li>
                        )}
                        {settings.modules.production && requiredAssemblies.length > 0 && (
                             <li className="suggestion-item">
                                <div className="suggestion-item-info">
                                    <span className="icon">precision_manufacturing</span>
                                    <span>برای سفارشات فعلی به <strong>{Math.ceil(requiredAssemblies[0].shortage)} عدد {requiredAssemblies[0].part.name}</strong> نیاز است.</span>
                                </div>
                                <button className="btn btn-sm btn-secondary" onClick={() => handleCreateAssemblyOrder(requiredAssemblies[0].part.id, requiredAssemblies[0].shortage)}>ایجاد دستور مونتاژ</button>
                            </li>
                        )}
                     </ul>
                </div>
            )}


            <div className="grid grid-cols-4">
                {kpiOrder.map(key => {
                    const kpi = kpiDataMap[key];
                    if (!kpi || (kpi.module !== 'financials' && !settings.modules[kpi.module])) return null;
                    
                    return (
                        <div
                            key={key}
                            className={`kpi-card-wrapper ${draggedItem.current === key ? 'dragging' : ''} ${dragOverItem.current === key ? 'drag-over' : ''}`}
                            draggable
                            onDragStart={() => (draggedItem.current = key)}
                            onDragEnter={() => (dragOverItem.current = key)}
                            onDragEnd={handleDragSort}
                            onDragOver={(e) => e.preventDefault()}
                        >
                            <KpiCard {...kpi} />
                        </div>
                    );
                })}
            </div>
            
            <div className="grid grid-cols-3">
                <div className="card col-span-2">
                    <h3>فروش ۶ ماه اخیر</h3>
                    <BarChart data={salesChartData.values} labels={salesChartData.labels} formatter={formatCurrency} />
                </div>
                 <div className="card">
                    <h3>فعالیت‌های اخیر</h3>
                    {recentActivity.length > 0 ? (
                        <ul className="activity-list">
                            {recentActivity.map((activity: any) => (
                                <li key={`${activity.type}-${activity.id}`}>
                                    <span>
                                        {activity.type === 'sale' 
                                            ? `سفارش جدید ${activity.id.slice(-4)} برای ${db.contacts.find((c:Contact) => c.id === activity.customerId)?.name || 'N/A'}`
                                            : `خرید جدید ${activity.id.slice(-4)} از ${db.contacts.find((c:Contact) => c.id === activity.supplierId)?.name || 'N/A'}`
                                        }
                                    </span>
                                    <span className="date">{formatDate(activity.date)}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                         <div className="text-center text-light" style={{ padding: '32px 0' }}>
                            <span className="icon" style={{ fontSize: '36px', marginBottom: '8px', display: 'block' }}>history_toggle_off</span>
                            <p style={{ marginBottom: 0 }}>هنوز فعالیتی برای نمایش وجود ندارد.</p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};