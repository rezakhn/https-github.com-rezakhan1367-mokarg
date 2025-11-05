import React, { useState } from 'react';
import { Part, Product, AssemblyOrder, InventoryItem } from '../types';
import { formatDate, formatCurrency, calculateRecipeCost } from '../utils/helpers';
import { StatusBadge } from '../components/common';

interface ProductionViewProps {
    db: any;
    setModal: (modal: any) => void;
    onCompleteAssembly: (id: string) => void;
    onDelete: (id: string, type: string) => void;
}

export const ProductionView = ({ db, setModal, onCompleteAssembly, onDelete }: ProductionViewProps) => {
    const [activeTab, setActiveTab] = useState('products');
    
    const renderContent = () => {
        switch(activeTab) {
            case 'products':
                if (db.products.length === 0) {
                     return (
                        <div className="empty-state">
                            <span className="icon">sell</span>
                            <h3>هنوز محصولی تعریف نشده است</h3>
                            <p>محصولات، کالاهای نهایی هستند که به مشتریان می‌فروشید. برای تعریف محصول، ابتدا باید قطعات آن را در تب "قطعات" بسازید.</p>
                            <button className="btn btn-primary" onClick={() => setModal({ type: 'productForm', data: null })}>
                                <span className="icon">add</span> تعریف اولین محصول
                            </button>
                        </div>
                    );
                }
                return (
                    <div className="card">
                         <div className="d-flex justify-content-end mb-4">
                            <button className="btn btn-primary" onClick={() => setModal({type: 'productForm'})}>
                                <span className="icon">add</span> افزودن محصول
                            </button>
                        </div>
                        <div className="table-wrapper">
                            <table>
                                <thead><tr><th>نام محصول</th><th>قیمت فروش</th><th>بهای تمام شده</th><th>عملیات</th></tr></thead>
                                <tbody>
                                    {db.products.map((product: Product) => (
                                        <tr key={product.id}>
                                            <td>{product.name}</td>
                                            <td>{formatCurrency(product.salePrice)}</td>
                                            <td>{formatCurrency(calculateRecipeCost(product.recipe, db.parts, db.inventoryItems))}</td>
                                            <td>
                                                <button className="btn btn-sm" title="ویرایش" onClick={() => setModal({ type: 'productForm', data: product })}><span className="icon">edit</span></button>
                                                <button className="btn btn-sm btn-danger" title="حذف" onClick={() => setModal({ type: 'confirmDelete', data: { item: product, collection: 'products' }})}><span className="icon">delete</span></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case 'parts':
                 if (db.parts.length === 0) {
                     return (
                        <div className="empty-state">
                            <span className="icon">extension</span>
                            <h3>هنوز قطعه‌ای تعریف نشده است</h3>
                            <p>قطعات، بلوک‌های سازنده محصولات شما هستند. آن‌ها می‌توانند ماده اولیه یا یک قطعه مونتاژ شده باشند.</p>
                            <button className="btn btn-primary" onClick={() => setModal({ type: 'partForm', data: null })}>
                                <span className="icon">add</span> تعریف اولین قطعه
                            </button>
                        </div>
                    );
                }
                return (
                    <div className="card">
                         <div className="d-flex justify-content-end mb-4">
                            <button className="btn btn-primary" onClick={() => setModal({type: 'partForm'})}>
                                <span className="icon">add</span> افزودن قطعه
                            </button>
                        </div>
                         <div className="table-wrapper">
                            <table>
                                <thead><tr><th>نام قطعه</th><th>نوع</th><th>کالای انبار مرتبط</th><th>بهای تمام شده</th><th>عملیات</th></tr></thead>
                                <tbody>
                                    {db.parts.map((part: Part) => (
                                        <tr key={part.id}>
                                            <td>{part.name}</td>
                                            <td>{part.type === 'raw' ? 'ماده اولیه' : 'مونتاژی'}</td>
                                            <td>{db.inventoryItems.find((i: InventoryItem) => i.id === part.inventoryItemId)?.name || 'N/A'}</td>
                                            <td>{formatCurrency(part.type === 'assembled' ? calculateRecipeCost(part.recipe || [], db.parts, db.inventoryItems) : db.inventoryItems.find((i: InventoryItem) => i.id === part.inventoryItemId)?.averageCost || 0)}</td>
                                            <td>
                                                <button className="btn btn-sm" title="ویرایش" onClick={() => setModal({ type: 'partForm', data: part })}><span className="icon">edit</span></button>
                                                <button className="btn btn-sm btn-danger" title="حذف" onClick={() => setModal({ type: 'confirmDelete', data: { item: part, collection: 'parts' }})}><span className="icon">delete</span></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case 'assembly':
                 if (db.assemblyOrders.length === 0) {
                     return (
                        <div className="empty-state">
                            <span className="icon">build_circle</span>
                            <h3>هنوز دستور مونتاژی صادر نشده است</h3>
                            <p>برای تولید قطعات مونتاژی و اضافه کردن آن‌ها به انبار، یک دستور مونتاژ جدید صادر کنید.</p>
                            <button className="btn btn-primary" onClick={() => setModal({ type: 'assemblyOrderForm', data: null })}>
                                <span className="icon">add</span> صدور اولین دستور
                            </button>
                        </div>
                    );
                }
                return (
                    <div className="card">
                         <div className="d-flex justify-content-end mb-4">
                            <button className="btn btn-primary" onClick={() => setModal({type: 'assemblyOrderForm'})}>
                                <span className="icon">add</span> دستور جدید
                            </button>
                        </div>
                         <div className="table-wrapper">
                            <table>
                                <thead><tr><th>شناسه</th><th>قطعه مونتاژی</th><th>تعداد</th><th>تاریخ دستور</th><th>هزینه‌های اضافی</th><th>وضعیت</th><th>عملیات</th></tr></thead>
                                <tbody>
                                    {db.assemblyOrders.map((order: AssemblyOrder) => {
                                        const totalAdditionalCost = (order.additionalCosts || []).reduce((sum, cost) => sum + cost.amount, 0);
                                        return (
                                            <tr key={order.id}>
                                                <td>{order.id.slice(-6)}</td>
                                                <td>{db.parts.find((p: Part) => p.id === order.partId)?.name || 'N/A'}</td>
                                                <td>{order.quantity}</td>
                                                <td>{formatDate(order.orderDate)}</td>
                                                <td>{formatCurrency(totalAdditionalCost)}</td>
                                                <td><StatusBadge type={order.status} /></td>
                                                <td>
                                                    <button className="btn btn-sm" title="هزینه‌ها" onClick={() => setModal({ type: 'assemblyOrderCost', data: order })}><span className="icon">monetization_on</span></button>
                                                    {order.status === 'pending' && <button className="btn btn-sm btn-success" onClick={() => onCompleteAssembly(order.id)}>تکمیل</button>}
                                                    <button className="btn btn-sm btn-danger" title="حذف" onClick={() => setModal({ type: 'confirmDelete', data: { item: order, collection: 'assemblyOrders' }})}><span className="icon">delete</span></button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };
    
    return (
        <>
            <div className="tabs">
                <button className={`tab-button ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>محصولات</button>
                <button className={`tab-button ${activeTab === 'parts' ? 'active' : ''}`} onClick={() => setActiveTab('parts')}>قطعات</button>
                <button className={`tab-button ${activeTab === 'assembly' ? 'active' : ''}`} onClick={() => setActiveTab('assembly')}>دستورات مونتاژ</button>
            </div>
            {renderContent()}
        </>
    );
};