import React, { useState, useMemo, useEffect } from 'react';
import { InventoryItem, Purchase, Contact } from '../types';
import { formatDate, formatCurrency, calculateInventoryForecast } from '../utils/helpers';

interface InventoryViewProps {
    db: any;
    setModal: (modal: any) => void;
    onDelete: (id: string, type: string) => void;
    activeListFilter: string | null;
}

export const InventoryView = ({ db, setModal, onDelete, activeListFilter }: InventoryViewProps) => {
    const [activeTab, setActiveTab] = useState('status');
    const [stockFilter, setStockFilter] = useState('all');

    useEffect(() => {
        if (activeListFilter === 'low_stock') {
            setActiveTab('status');
            setStockFilter('low_stock');
        }
    }, [activeListFilter]);


    const filteredInventory = useMemo(() => {
        if (stockFilter === 'low_stock') {
            return db.inventoryItems.filter((item: InventoryItem) => item.quantity < item.stockThreshold);
        }
        return db.inventoryItems;
    }, [db.inventoryItems, stockFilter]);

    const inventoryForecast = useMemo(() => calculateInventoryForecast(db), [db]);

    const handleCreatePurchaseOrder = (item: any) => {
        const purchaseItem = {
            inventoryItemId: item.itemId,
            quantity: Math.ceil(-item.balance),
            cost: db.inventoryItems.find((i: InventoryItem) => i.id === item.itemId)?.averageCost || 0,
        };
        const newPurchase = {
            supplierId: '',
            purchaseDate: new Date().toISOString().split('T')[0],
            items: [purchaseItem],
        };
        setModal({ type: 'purchaseForm', data: newPurchase });
    };

    const handleCreateAssemblyOrder = (item: any) => {
        setModal({
            type: 'assemblyOrderForm',
            data: {
                partId: item.partId,
                quantity: Math.ceil(-item.balance)
            }
        });
    };

    return (
        <>
            <div className="tabs">
                <button className={`tab-button ${activeTab === 'status' ? 'active' : ''}`} onClick={() => setActiveTab('status')}>وضعیت انبار</button>
                <button className={`tab-button ${activeTab === 'purchases' ? 'active' : ''}`} onClick={() => setActiveTab('purchases')}>تاریخچه خرید</button>
                <button className={`tab-button ${activeTab === 'forecast' ? 'active' : ''}`} onClick={() => setActiveTab('forecast')}>پیش‌بینی موجودی</button>
            </div>

            {activeTab === 'status' && (
                db.inventoryItems.length === 0 ? (
                    <div className="empty-state">
                        <span className="icon">inventory</span>
                        <h3>انبار شما خالی است</h3>
                        <p>برای مدیریت موجودی، ابتدا باید کالاها (مواد اولیه، قطعات مونتاژی یا محصولات نهایی) را تعریف کنید.</p>
                        <button className="btn btn-primary" onClick={() => setModal({ type: 'inventoryItemForm', data: null })}>
                            <span className="icon">add</span> افزودن اولین کالا
                        </button>
                    </div>
                ) : (
                <div className="card">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <div className="d-flex gap-2">
                             <button className={`btn btn-sm ${stockFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setStockFilter('all')}>همه</button>
                             <button className={`btn btn-sm ${stockFilter === 'low_stock' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setStockFilter('low_stock')}>موجودی در خطر</button>
                        </div>
                        <button className="btn btn-primary" onClick={() => setModal({type: 'inventoryItemForm'})}>
                            <span className="icon">add</span> افزودن کالای جدید
                        </button>
                    </div>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>نام کالا</th>
                                    <th>نوع</th>
                                    <th>تعداد</th>
                                    <th>میانگین هزینه</th>
                                    <th>ارزش کل</th>
                                    <th>عملیات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredInventory.length > 0 ? (
                                    filteredInventory.map((item: InventoryItem) => (
                                        <tr 
                                            key={item.id} 
                                            className={item.quantity < item.stockThreshold ? 'low-stock-row' : ''}
                                            title={item.quantity < item.stockThreshold ? `موجودی کم! موجودی فعلی (${item.quantity}) کمتر از حد آستانه (${item.stockThreshold}) است.` : ''}
                                        >
                                            <td>{item.name}</td>
                                            <td>{item.type}</td>
                                            <td>{item.quantity}</td>
                                            <td>{formatCurrency(item.averageCost)}</td>
                                            <td>{formatCurrency(item.quantity * item.averageCost)}</td>
                                            <td>
                                                <button className="btn btn-sm" title="تاریخچه (کاردکس)" onClick={() => setModal({type: 'inventoryLedger', data: item})}>
                                                    <span className="icon">history</span>
                                                </button>
                                                <button className="btn btn-sm" title="ویرایش" onClick={() => setModal({type: 'inventoryItemForm', data: item})}>
                                                    <span className="icon">edit</span>
                                                </button>
                                                <button className="btn btn-sm btn-danger" title="حذف" onClick={() => setModal({type: 'confirmDelete', data: {item, collection: 'inventoryItems'}})}>
                                                    <span className="icon">delete</span>
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr className="table-empty-row">
                                        <td colSpan={6}>هیچ کالایی با این فیلتر یافت نشد.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                )
            )}

            {activeTab === 'purchases' && (
                 db.purchases.length === 0 ? (
                    <div className="empty-state">
                        <span className="icon">shopping_bag</span>
                        <h3>هنوز هیچ خریدی ثبت نشده است</h3>
                        <p>با ثبت فاکتورهای خرید، موجودی انبار و میانگین هزینه کالاهای خود را به طور خودکار به‌روز کنید.</p>
                        <button className="btn btn-primary" onClick={() => setModal({ type: 'purchaseForm', data: null })}>
                            <span className="icon">add</span> ثبت اولین خرید
                        </button>
                    </div>
                 ) : (
                <div className="card">
                     <div className="d-flex justify-content-end mb-4">
                        <button className="btn btn-primary" onClick={() => setModal({type: 'purchaseForm'})}>
                            <span className="icon">add</span> ثبت خرید جدید
                        </button>
                    </div>
                     <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>شماره خرید</th>
                                    <th>تامین‌کننده</th>
                                    <th>تاریخ</th>
                                    <th>مبلغ کل</th>
                                    <th>عملیات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {db.purchases.map((purchase: Purchase) => {
                                    const total = purchase.items.reduce((sum, item) => sum + item.quantity * item.cost, 0);
                                    const supplier = db.contacts.find((c: Contact) => c.id === purchase.supplierId);
                                    return (
                                        <tr key={purchase.id}>
                                            <td>{purchase.id.slice(-6)}</td>
                                            <td>{supplier?.name || 'N/A'}</td>
                                            <td>{formatDate(purchase.purchaseDate)}</td>
                                            <td>{formatCurrency(total)}</td>
                                            <td>
                                                <button className="btn btn-sm" disabled title="ویرایش خرید ممکن نیست"><span className="icon">edit_off</span></button>
                                                <button className="btn btn-sm btn-danger" disabled title="حذف خرید ممکن نیست"><span className="icon">delete_off</span></button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
                )
            )}

            {activeTab === 'forecast' && (
                inventoryForecast.length === 0 ? (
                    <div className="empty-state">
                        <span className="icon">analytics</span>
                        <h3>نیازمندی برای پیش‌بینی وجود ندارد</h3>
                        <p>برای مشاهده پیش‌بینی نیازهای انبار، ابتدا باید چند سفارش فروش در حالت "در انتظار" ثبت کنید.</p>
                    </div>
                ) : (
                <div className="card">
                    <p className="text-light mb-4">این جدول نیازمندی‌های مواد اولیه و قطعات مونتاژی را بر اساس تمام سفارشات فروش در انتظار شما محاسبه می‌کند.</p>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>نام کالا</th>
                                    <th>نوع</th>
                                    <th>مورد نیاز (سفارشات)</th>
                                    <th>موجودی فعلی</th>
                                    <th>موجودی نهایی</th>
                                    <th>عملیات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {inventoryForecast.map((item) => (
                                    <tr key={item.itemId}>
                                        <td>{item.itemName}</td>
                                        <td>{item.itemType}</td>
                                        <td>{item.required.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                                        <td>{item.inStock.toLocaleString()}</td>
                                        <td className={`fw-bold ${item.balance >= 0 ? 'text-success' : 'text-danger'}`}>
                                            {item.balance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                        </td>
                                        <td>
                                            {item.balance < 0 && item.itemType === 'raw' && (
                                                <button className="btn btn-sm btn-secondary" onClick={() => handleCreatePurchaseOrder(item)}>
                                                     <span className="icon">shopping_bag</span> خرید
                                                </button>
                                            )}
                                            {item.balance < 0 && item.itemType === 'assembled' && (
                                                <button className="btn btn-sm btn-secondary" onClick={() => handleCreateAssemblyOrder(item)}>
                                                     <span className="icon">precision_manufacturing</span> مونتاژ
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                )
            )}
        </>
    );
};