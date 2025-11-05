import React, { useState, useMemo } from 'react';
import { Part, RecipeItem, InventoryItem } from '../../types';
import { calculateRecipeCost } from '../../utils/helpers';
import { Modal } from '../common';

const RecipeBuilder = ({ recipe, setRecipe, parts }: { recipe: RecipeItem[], setRecipe: (recipe: RecipeItem[]) => void, parts: Part[] }) => {
    const handleItemChange = (index: number, field: string, value: any) => {
        const newItems = [...recipe];
        newItems[index] = { ...newItems[index], [field]: value };
        setRecipe(newItems);
    };
    const addItem = () => setRecipe([...recipe, { partId: '', quantity: 1 }]);
    const removeItem = (index: number) => setRecipe(recipe.filter((_, i) => i !== index));

    return (
        <div className="mt-4">
            <h4>دستور ساخت</h4>
            {recipe.map((item, index) => (
                <div key={index} className="grid" style={{ gridTemplateColumns: '3fr 1fr 1fr', alignItems: 'flex-end', gap: '8px', marginBottom: '8px' }}>
                    <div className="form-group">
                        {index === 0 && <label>قطعه</label>}
                        <select value={item.partId} onChange={e => handleItemChange(index, 'partId', e.target.value)} required>
                            <option value="">انتخاب قطعه</option>
                            {parts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        {index === 0 && <label>تعداد</label>}
                        <input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', parseFloat(e.target.value))} min="0.01" step="0.01" required />
                    </div>
                    <button type="button" className="btn btn-danger btn-sm" title="حذف قطعه" onClick={() => removeItem(index)}><span className="icon">delete</span></button>
                </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}><span className="icon">add</span> افزودن قطعه</button>
        </div>
    );
};
interface BomNodeProps {
    item: RecipeItem;
    db: { parts: Part[] };
    level: number;
}
const BomNode: React.FC<BomNodeProps> = ({ item, db, level }) => {
    const part = db.parts.find(p => p.id === item.partId);
    if (!part) return <li className="bom-tree-node">قطعه یافت نشد</li>;

    return (
        <li className="bom-tree-node">
            <div className="bom-node-content">
                {part.name} <span className="quantity">x {item.quantity}</span>
            </div>
            {part.type === 'assembled' && part.recipe && part.recipe.length > 0 && (
                <ul className="bom-tree">
                    {part.recipe.map((childItem, index) => (
                        <BomNode key={index} item={childItem} db={db} level={level + 1} />
                    ))}
                </ul>
            )}
        </li>
    );
};


interface PartFormModalProps {
    part?: Part | null;
    onSave: (p: Part) => void;
    parts: Part[];
    inventoryItems: InventoryItem[];
    onClose: () => void;
}

export const PartFormModal = ({ part, onSave, parts, inventoryItems, onClose }: PartFormModalProps) => {
    const [formData, setFormData] = useState(part || { name: '', type: 'raw', inventoryItemId: '', recipe: [] });
    const [viewMode, setViewMode] = useState('edit');
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as Part);
    };
    
    return (
        <Modal title={part ? "ویرایش قطعه" : "افزودن قطعه"} onClose={onClose} size="lg">
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>نام قطعه</label>
                    <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required/>
                </div>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>نوع قطعه</label>
                        <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any, recipe: e.target.value === 'raw' ? [] : formData.recipe })}>
                           <option value="raw">ماده اولیه</option>
                           <option value="assembled">قطعه مونتاژی</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>کالای انبار متناظر</label>
                         <select value={formData.inventoryItemId} onChange={e => setFormData({...formData, inventoryItemId: e.target.value})} required>
                            <option value="">انتخاب کالا</option>
                            {inventoryItems.filter(i => i.type === formData.type).map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                        </select>
                    </div>
                </div>

                {formData.type === 'assembled' && (
                    <>
                        <hr style={{margin: '16px 0', border: 'none', borderTop: '1px solid var(--border-color)'}}/>
                        <div className="d-flex justify-content-between align-items-center">
                            <h4>دستور ساخت</h4>
                            <div className="d-flex gap-2">
                                <button type="button" className={`btn btn-sm ${viewMode === 'edit' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('edit')}><span className="icon">edit</span> ویرایش</button>
                                <button type="button" className={`btn btn-sm ${viewMode === 'visual' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('visual')}><span className="icon">account_tree</span> نمایش درختی</button>
                            </div>
                        </div>

                        {viewMode === 'edit' ? (
                            <RecipeBuilder recipe={formData.recipe || []} setRecipe={recipe => setFormData({...formData, recipe})} parts={parts} />
                        ) : (
                            <div className="bom-tree-container">
                                {formData.recipe && formData.recipe.length > 0 ? (
                                    <ul className="bom-tree">
                                        {formData.recipe.map((item, index) => <BomNode key={index} item={item} db={{ parts }} level={0} />)}
                                    </ul>
                                ) : (
                                    <p className="text-light text-center">هنوز دستور ساختی برای این قطعه تعریف نشده است.</p>
                                )}
                            </div>
                        )}
                    </>
                )}
                
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="submit" className="btn btn-primary">ذخیره</button>
                </div>
            </form>
        </Modal>
    );
};