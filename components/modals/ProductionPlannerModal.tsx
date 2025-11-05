import React, { useState } from 'react';
import { Product, Part, RecipeItem, InventoryItem, Purchase } from '../../types';
import { Modal } from '../common';

interface ProductionPlannerModalProps {
    db: any;
    onClose: () => void;
    setModal: (modal: any) => void;
}

export const ProductionPlannerModal = ({ db, onClose, setModal }: ProductionPlannerModalProps) => {
    const [plan, setPlan] = useState<{ productId: string, quantity: number }[]>([]);
    const [shortages, setShortages] = useState<any[] | null>(null);

    const handlePlanChange = (index: number, field: 'productId' | 'quantity', value: any) => {
        const newPlan = [...plan];
        newPlan[index] = { ...newPlan[index], [field]: value };
        setPlan(newPlan);
        setShortages(null); // Reset shortages on plan change
    };

    const addProductToPlan = () => setPlan([...plan, { productId: '', quantity: 1 }]);
    const removeProductFromPlan = (index: number) => {
        setPlan(plan.filter((_, i) => i !== index));
        setShortages(null);
    }

    const calculateRequirements = () => {
        const requiredRawItems: { [itemId: string]: number } = {};

        const getRequirements = (recipe: RecipeItem[], multiplier: number) => {
            recipe.forEach(item => {
                const part = db.parts.find((p: Part) => p.id === item.partId);
                if (!part) return;

                if (part.type === 'raw') {
                    if (!requiredRawItems[part.inventoryItemId]) requiredRawItems[part.inventoryItemId] = 0;
                    requiredRawItems[part.inventoryItemId] += item.quantity * multiplier;
                } else if (part.type === 'assembled' && part.recipe) {
                    getRequirements(part.recipe, item.quantity * multiplier);
                }
            });
        };

        plan.forEach(planItem => {
            const product = db.products.find((p: Product) => p.id === planItem.productId);
            if (product && planItem.quantity > 0) {
                getRequirements(product.recipe, planItem.quantity);
            }
        });

        const finalShortages: any[] = [];
        for (const itemId in requiredRawItems) {
            const invItem = db.inventoryItems.find((i: InventoryItem) => i.id === itemId);
            const required = requiredRawItems[itemId];
            const inStock = invItem?.quantity || 0;
            if (inStock < required) {
                finalShortages.push({
                    itemId,
                    name: invItem?.name || 'Unknown Item',
                    required,
                    inStock,
                    shortage: required - inStock,
                });
            }
        }
        setShortages(finalShortages);
    };

    const createPurchaseOrder = () => {
        if (!shortages || shortages.length === 0) return;
        const purchaseItems = shortages.map(s => ({
            inventoryItemId: s.itemId,
            quantity: Math.ceil(s.shortage), // Round up to whole numbers
            cost: db.inventoryItems.find((i: InventoryItem) => i.id === s.itemId)?.averageCost || 0,
        }));
        
        const newPurchase: Partial<Purchase> = {
            supplierId: '',
            purchaseDate: new Date().toISOString().split('T')[0],
            items: purchaseItems,
        };

        onClose(); // Close planner modal
        // Use a timeout to ensure the modal has time to close before the new one opens
        setTimeout(() => {
            setModal({ type: 'purchaseForm', data: newPurchase });
        }, 150);
    };


    return (
        <Modal title="برنامه‌ریز تولید" onClose={onClose} size="xl">
            <div className="grid grid-cols-2">
                <div>
                    <h4>برنامه تولید</h4>
                    {plan.map((item, index) => (
                        <div key={index} className="grid" style={{ gridTemplateColumns: '3fr 1fr 1fr', alignItems: 'flex-end', gap: '8px', marginBottom: '8px' }}>
                            <select value={item.productId} onChange={e => handlePlanChange(index, 'productId', e.target.value)}>
                                <option value="">انتخاب محصول</option>
                                {db.products.map((p: Product) => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                            <input type="number" value={item.quantity} onChange={e => handlePlanChange(index, 'quantity', parseInt(e.target.value))} min="1" />
                            <button type="button" className="btn btn-danger btn-sm" title="حذف محصول" onClick={() => removeProductFromPlan(index)}><span className="icon">delete</span></button>
                        </div>
                    ))}
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addProductToPlan}><span className="icon">add</span> افزودن محصول</button>
                    <button className="btn btn-primary mt-4" onClick={calculateRequirements} disabled={plan.length === 0 || plan.some(p => !p.productId)}>محاسبه نیازمندی‌ها</button>
                </div>
                <div>
                    <h4>کمبود مواد اولیه</h4>
                    {shortages === null && <p>برای مشاهده کمبودها، ابتدا برنامه را مشخص کرده و دکمه محاسبه را بزنید.</p>}
                    {shortages !== null && shortages.length === 0 && <p className="text-success">موجودی انبار برای این برنامه تولید کافی است!</p>}
                    {shortages !== null && shortages.length > 0 && (
                        <>
                            <div className="table-wrapper" style={{maxHeight: '300px'}}>
                                <table>
                                    <thead><tr><th>نام کالا</th><th>مورد نیاز</th><th>موجودی</th><th>کمبود</th></tr></thead>
                                    <tbody>
                                        {shortages.map(s => (
                                            <tr key={s.itemId}>
                                                <td>{s.name}</td>
                                                <td>{s.required}</td>
                                                <td>{s.inStock}</td>
                                                <td className="text-danger fw-bold">{s.shortage}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <button className="btn btn-secondary mt-4" onClick={createPurchaseOrder}>
                                <span className="icon">add_shopping_cart</span> ایجاد فاکتور خرید برای کمبودها
                            </button>
                        </>
                    )}
                </div>
            </div>
        </Modal>
    );
};