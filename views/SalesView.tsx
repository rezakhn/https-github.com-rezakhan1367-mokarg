import React, { useState, useMemo, useEffect } from 'react';
import { SalesOrder, Payment, Contact, Product, SalesOrderItem } from '../types';
import { formatDate, formatCurrency, getOrderShortages } from '../utils/helpers';
import { StatusBadge } from '../components/common';

// --- KANBAN SPECIFIC ---
type KanbanStatus = 'pending' | 'fulfilled' | 'delivered';

interface KanbanCardProps {
    order: SalesOrder;
    db: any;
    setModal: (modal: any) => void;
}

const KanbanCard: React.FC<KanbanCardProps> = ({ order, db, setModal }) => {
    const customer = db.contacts.find((c: Contact) => c.id === order.customerId);
    const total = order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0);
    const shortages = getOrderShortages(order, db);

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
        e.dataTransfer.setData('orderId', order.id);
        e.currentTarget.classList.add('dragging');
    };

    const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
        e.currentTarget.classList.remove('dragging');
    };
    
    return (
        <div 
            className="kanban-card" 
            draggable 
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="kanban-card-header">
                <span className="order-id">سفارش #{order.id.slice(-6)}</span>
                 <div className="d-flex align-items-center">
                    {order.notes && <span className="icon" style={{fontSize: '20px', color: 'var(--text-light-color)'}} title={`یادداشت: ${order.notes}`}>note_alt</span>}
                    {shortages.length > 0 && <span className="icon text-danger" style={{fontSize: '20px'}} title={`کمبود موجودی: ${shortages.map(s => `${s.name} (${s.shortage})`).join(', ')}`}>warning</span>}
                    <button className="btn btn-sm" title="جزئیات و سود و زیان" onClick={() => setModal({ type: 'salesOrderPnl', data: order })}>
                        <span className="icon" style={{fontSize: '20px'}}>visibility</span>
                    </button>
                 </div>
            </div>
            <div className="kanban-card-body">
                <div className="customer-name">
                    <span className="icon" style={{fontSize: '18px'}}>person</span>
                    <span>{customer?.name || 'N/A'}</span>
                </div>
            </div>
            <div className="kanban-card-footer">
                <span>{formatDate(order.orderDate)}</span>
                <span className="total-amount">{formatCurrency(total)}</span>
            </div>
        </div>
    );
};


// --- TABLE SPECIFIC ---
const QuickLookTooltip = ({ order, db }: { order: SalesOrder, db: any }) => {
    const customer = db.contacts.find((c: Contact) => c.id === order.customerId);
    const total = order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0);

    return (
        <>
            <h5>سفارش #{order.id.slice(-6)}</h5>
            <p className="text-light" style={{marginBottom: '8px'}}>مشتری: {customer?.name || 'N/A'}</p>
            <ul>
                {order.items.map((item: SalesOrderItem, index: number) => {
                    const product = db.products.find((p: Product) => p.id === item.productId);
                    return <li key={index}>{product?.name || 'محصول'} - {item.quantity} عدد</li>;
                })}
            </ul>
            {order.notes && <p className="text-light" style={{borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '8px', marginBottom: '8px', fontStyle: 'italic'}}>{order.notes}</p>}
            <div className="total">جمع کل: {formatCurrency(total)}</div>
        </>
    );
};

// --- MAIN UNIFIED COMPONENT ---
interface SalesViewProps {
    db: any;
    setModal: (modal: any) => void;
    onFulfill: (id: string) => void;
    onSetDelivery: (id: string, status: 'delivered' | 'undelivered') => void;
    onUpdateStatus: (orderId: string, status: KanbanStatus) => void;
    activeListFilter: string | null;
}

export const SalesView = ({ db, setModal, onFulfill, onSetDelivery, onUpdateStatus, activeListFilter }: SalesViewProps) => {
    const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
    
    // Table state
    const [paymentFilter, setPaymentFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [tooltipData, setTooltipData] = useState<{ active: boolean, order: SalesOrder | null, x: number, y: number }>({ active: false, order: null, x: 0, y: 0 });

    useEffect(() => {
        if (activeListFilter) {
            setViewMode('table');
            // Reset filters before applying
            setPaymentFilter('all');
            setStatusFilter('all');
            
            if (['unpaid', 'partially_paid', 'paid'].includes(activeListFilter)) {
                setPaymentFilter(activeListFilter);
            } else if (['pending', 'fulfilled', 'delivered'].includes(activeListFilter)) {
                setStatusFilter(activeListFilter);
            }
        }
    }, [activeListFilter]);

    // --- TABLE LOGIC ---
    const handleMouseEnterRow = (e: React.MouseEvent, order: SalesOrder) => {
        setTooltipData({ active: true, order, x: e.clientX, y: e.clientY });
    };
    const handleMouseLeaveRow = () => {
        setTooltipData({ active: false, order: null, x: 0, y: 0 });
    };

    const filteredOrders = useMemo(() => {
        return db.salesOrders
            .filter((order: SalesOrder) => {
                // Payment Status Filter
                const paymentMatch = paymentFilter === 'all' || order.paymentStatus === paymentFilter;
                
                // Order Status Filter
                const statusMatch = (() => {
                    switch (statusFilter) {
                        case 'all':
                            return true;
                        case 'pending':
                            return order.fulfillmentStatus === 'pending';
                        case 'fulfilled':
                            return order.fulfillmentStatus === 'fulfilled' && order.deliveryStatus === 'undelivered';
                        case 'delivered':
                            return order.deliveryStatus === 'delivered';
                        default:
                            return true;
                    }
                })();
                
                // Search Filter
                let searchMatch = true;
                if (searchTerm) {
                    const term = searchTerm.toLowerCase();
                    const customer = db.contacts.find((c: Contact) => c.id === order.customerId);
                    const customerNameMatch = customer ? customer.name.toLowerCase().includes(term) : false;
                    const orderIdMatch = order.id.toLowerCase().includes(term) || order.id.slice(-6).includes(term);
                    searchMatch = customerNameMatch || orderIdMatch;
                }

                return paymentMatch && statusMatch && searchMatch;
            })
            .sort((a:SalesOrder, b:SalesOrder) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
    }, [db, paymentFilter, statusFilter, searchTerm]);
    
    
    // --- KANBAN LOGIC ---
    const kanbanColumns: { id: KanbanStatus, title: string }[] = [
        { id: 'pending', title: 'در انتظار آماده‌سازی' },
        { id: 'fulfilled', title: 'آماده تحویل' },
        { id: 'delivered', title: 'تحویل شده' },
    ];
    
    const ordersByStatus = useMemo(() => {
        const grouped: Record<KanbanStatus, SalesOrder[]> = {
            pending: [],
            fulfilled: [],
            delivered: [],
        };
        db.salesOrders.forEach((order: SalesOrder) => {
            if (order.deliveryStatus === 'delivered') {
                grouped.delivered.push(order);
            } else if (order.fulfillmentStatus === 'fulfilled') {
                grouped.fulfilled.push(order);
            } else {
                grouped.pending.push(order);
            }
        });
        return grouped;
    }, [db.salesOrders]);

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.currentTarget.classList.add('drag-over');
    };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.currentTarget.classList.remove('drag-over');
    };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetStatus: KanbanStatus) => {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');
        const orderId = e.dataTransfer.getData('orderId');
        if (orderId) {
            onUpdateStatus(orderId, targetStatus);
        }
    };

    // --- RENDER LOGIC ---
    if (db.salesOrders.length === 0) {
        return (
            <div className="empty-state">
                <span className="icon">point_of_sale</span>
                <h3>هنوز سفارشی ثبت نشده است</h3>
                <p>با ثبت اولین سفارش، می‌توانید فرآیند فروش، آماده‌سازی و پرداخت را مدیریت کنید.</p>
                <button className="btn btn-primary" onClick={() => setModal({ type: 'salesOrderForm', data: null })}>
                    <span className="icon">add</span> ثبت اولین سفارش
                </button>
            </div>
        );
    }
    
    return (
        <div className="card">
            <div className="d-flex justify-content-between align-items-center mb-4">
                 <div className="d-flex align-items-center gap-2">
                    <button 
                        className={`btn ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`} 
                        onClick={() => setViewMode('table')}>
                        <span className="icon">table_rows</span> نمایش جدولی
                    </button>
                    <button 
                        className={`btn ${viewMode === 'kanban' ? 'btn-primary' : 'btn-secondary'}`} 
                        onClick={() => setViewMode('kanban')}>
                         <span className="icon">view_kanban</span> نمایش بورد
                    </button>
                </div>
                 <button className="btn btn-primary" onClick={() => setModal({type: 'salesOrderForm'})}>
                    <span className="icon">add</span> افزودن سفارش
                </button>
            </div>
        
            {viewMode === 'table' ? (
                <>
                    <div className="d-flex align-items-end flex-wrap" style={{gap: '16px', marginBottom: '16px'}}>
                        <div className="form-group" style={{flexGrow: 1, minWidth: '300px', marginBottom: 0}}>
                             <label>جستجو</label>
                            <input
                                id="sales-search-input"
                                type="text"
                                placeholder="بر اساس نام مشتری یا شماره سفارش..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="form-group" style={{marginBottom: 0}}>
                            <label>وضعیت سفارش</label>
                            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                                <option value="all">همه</option>
                                <option value="pending">در انتظار آماده‌سازی</option>
                                <option value="fulfilled">آماده تحویل</option>
                                <option value="delivered">تحویل شده</option>
                            </select>
                        </div>
                        <div className="form-group" style={{marginBottom: 0}}>
                            <label>وضعیت پرداخت</label>
                            <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
                                <option value="all">همه</option>
                                <option value="unpaid">پرداخت نشده</option>
                                <option value="partially_paid">پرداخت ناقص</option>
                                <option value="paid">پرداخت شده</option>
                            </select>
                        </div>
                    </div>

                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th style={{width: '50px'}}></th>
                                    <th>شماره سفارش</th>
                                    <th>مشتری</th>
                                    <th>تاریخ</th>
                                    <th>مبلغ کل</th>
                                    <th>وضعیت پرداخت</th>
                                    <th>وضعیت آماده‌سازی</th>
                                    <th>وضعیت تحویل</th>
                                    <th>عملیات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.length > 0 ? (
                                    filteredOrders.map((order: SalesOrder) => {
                                        const total = order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0);
                                        const customer = db.contacts.find((c: Contact) => c.id === order.customerId);
                                        const shortages = getOrderShortages(order, db);
                                        const isExpanded = expandedOrderId === order.id;

                                        return (
                                            <React.Fragment key={order.id}>
                                                <tr onMouseEnter={(e) => handleMouseEnterRow(e, order)} onMouseLeave={handleMouseLeaveRow}>
                                                    <td>
                                                        <button className="btn btn-sm" title="نمایش جزئیات" onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}>
                                                            <span className="icon" style={{ transition: 'transform 0.2s ease-in-out', transform: isExpanded ? 'rotate(90deg)' : 'none' }}>chevron_right</span>
                                                        </button>
                                                    </td>
                                                    <td>{order.id.slice(-6)}</td>
                                                    <td>{customer?.name || 'N/A'}</td>
                                                    <td>{formatDate(order.orderDate)}</td>
                                                    <td>{formatCurrency(total)}</td>
                                                    <td><StatusBadge type={order.paymentStatus} /></td>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <StatusBadge type={order.fulfillmentStatus} />
                                                            {shortages.length > 0 && <span className="icon text-danger" title={`کمبود موجودی: ${shortages.map(s => `${s.name} (${s.shortage})`).join(', ')}`}>warning</span>}
                                                        </div>
                                                    </td>
                                                    <td><StatusBadge type={order.deliveryStatus} /></td>
                                                    <td>
                                                        <button className="btn btn-sm" title="گزارش سود و زیان" onClick={() => setModal({ type: 'salesOrderPnl', data: order })}>
                                                            <span className="icon">query_stats</span>
                                                        </button>
                                                        {order.paymentStatus !== 'paid' && <button className="btn btn-sm" title="ثبت پرداخت" onClick={() => setModal({ type: 'paymentForm', data: order })}><span className="icon">payment</span></button>}
                                                        {order.fulfillmentStatus === 'pending' && <button className="btn btn-sm btn-success" title={shortages.length > 0 ? `کمبود موجودی` : "تکمیل سفارش"} onClick={() => onFulfill(order.id)} disabled={shortages.length > 0}><span className="icon">task_alt</span></button>}
                                                        {order.deliveryStatus === 'undelivered' && <button className="btn btn-sm" title="ثبت تحویل" onClick={() => onSetDelivery(order.id, 'delivered')}><span className="icon">local_shipping</span></button>}
                                                        {order.deliveryStatus === 'delivered' && <button className="btn btn-sm btn-danger" title="لغو تحویل" onClick={() => onSetDelivery(order.id, 'undelivered')}><span className="icon">undo</span></button>}
                                                        <button className="btn btn-sm" title="ویرایش" onClick={() => setModal({ type: 'salesOrderForm', data: order })}><span className="icon">edit</span></button>
                                                    </td>
                                                </tr>
                                                {isExpanded && (
                                                    <tr>
                                                        <td colSpan={10} style={{ padding: '0', background: 'var(--background-color)' }}>
                                                            <div style={{ padding: '16px', margin: '8px 16px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--card-background-color)' }}>
                                                                <h5 style={{marginBottom: '12px'}}>اقلام سفارش</h5>
                                                                <div className="table-wrapper">
                                                                    <table style={{ background: 'transparent' }}>
                                                                        <thead style={{ background: 'var(--background-color)'}}>
                                                                            <tr>
                                                                                <th>نام محصول</th>
                                                                                <th>تعداد</th>
                                                                                <th>قیمت واحد</th>
                                                                                <th style={{textAlign: 'left'}}>قیمت کل</th>
                                                                            </tr>
                                                                        </thead>
                                                                        <tbody>
                                                                            {order.items.map((item, index) => {
                                                                                const product = db.products.find((p: Product) => p.id === item.productId);
                                                                                return (
                                                                                    <tr key={index} style={{background: 'transparent'}}>
                                                                                        <td>{product?.name || 'محصول یافت نشد'}</td>
                                                                                        <td>{item.quantity}</td>
                                                                                        <td>{formatCurrency(item.salePrice)}</td>
                                                                                        <td style={{textAlign: 'left'}}>{formatCurrency(item.quantity * item.salePrice)}</td>
                                                                                    </tr>
                                                                                );
                                                                            })}
                                                                        </tbody>
                                                                    </table>
                                                                </div>
                                                                {order.notes && (
                                                                    <div style={{marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed var(--border-color)'}}>
                                                                        <h5 style={{marginBottom: '8px'}}>یادداشت‌ها</h5>
                                                                        <p style={{whiteSpace: 'pre-wrap', marginBottom: 0}}>{order.notes}</p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })
                                ) : (
                                    <tr className="table-empty-row">
                                        <td colSpan={9}>هیچ سفارشی با این مشخصات یافت نشد.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {tooltipData.active && tooltipData.order && (
                        <div className="quick-look-tooltip" style={{ left: tooltipData.x + 15, top: tooltipData.y + 15 }}>
                            <QuickLookTooltip order={tooltipData.order} db={db} />
                        </div>
                    )}
                </>
            ) : (
                <div className="kanban-board">
                    {kanbanColumns.map(column => (
                        <div 
                            key={column.id} 
                            className="kanban-column"
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={(e) => handleDrop(e, column.id)}
                        >
                            <div className="kanban-column-header">
                                <span>{column.title}</span>
                                <span className="count-badge">{ordersByStatus[column.id].length}</span>
                            </div>
                            <div className="kanban-cards-container">
                                {ordersByStatus[column.id].sort((a,b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()).map(order => (
                                    <KanbanCard key={order.id} order={order} db={db} setModal={setModal} />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};