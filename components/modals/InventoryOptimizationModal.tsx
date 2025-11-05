import React from 'react';
import { Modal } from '../common';

interface AnalysisData {
    itemId: string;
    itemName: string;
    currentStock: number;
    dailyConsumption: number;
    recommendedStock: number;
    difference: number;
}

interface InventoryOptimizationModalProps {
    analysisData: AnalysisData[];
    onUpdateThreshold: (itemId: string, newThreshold: number) => void;
    onClose: () => void;
}

export const InventoryOptimizationModal = ({ analysisData, onUpdateThreshold, onClose }: InventoryOptimizationModalProps) => {
    return (
        <Modal title="تحلیل بهینه‌سازی موجودی" onClose={onClose} size="xl">
            <div>
            <p className="text-light mb-4">
                این تحلیل بر اساس روند فروش ۹۰ روز گذشته، یک سطح موجودی بهینه برای مواد اولیه شما پیشنهاد می‌کند.
                این سطح شامل یک بافر برای زمان تامین (۱۴ روز) و یک ذخیره احتیاطی (۷ روز) است.
                می‌توانید از این پیشنهاد برای به‌روزرسانی "حد آستانه هشدار" هر کالا استفاده کنید.
            </p>
            <div className="table-wrapper" style={{ maxHeight: '60vh' }}>
                <table>
                    <thead>
                        <tr>
                            <th>نام کالا</th>
                            <th>موجودی فعلی</th>
                            <th>مصرف روزانه (میانگین)</th>
                            <th>سطح بهینه پیشنهادی</th>
                            <th>تفاوت</th>
                            <th>عملیات</th>
                        </tr>
                    </thead>
                    <tbody>
                        {analysisData.length > 0 ? (
                            analysisData.map((item) => (
                                <tr key={item.itemId}>
                                    <td className="fw-bold">{item.itemName}</td>
                                    <td>{item.currentStock.toLocaleString('fa-IR')}</td>
                                    <td>{item.dailyConsumption.toFixed(2)}</td>
                                    <td>{Math.ceil(item.recommendedStock).toLocaleString('fa-IR')}</td>
                                    <td className={item.difference >= 0 ? 'text-success' : 'text-danger'}>
                                        {Math.ceil(item.difference).toLocaleString('fa-IR')}
                                    </td>
                                    <td>
                                        <button
                                            className="btn btn-sm btn-secondary"
                                            onClick={() => onUpdateThreshold(item.itemId, Math.ceil(item.recommendedStock))}
                                            title="تنظیم حد آستانه هشدار به این مقدار"
                                        >
                                            <span className="icon">update</span> به‌روزرسانی آستانه
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr className="table-empty-row">
                                <td colSpan={6}>هیچ ماده اولیه‌ای برای تحلیل یافت نشد یا داده فروش کافی وجود ندارد.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
             <div className="modal-footer">
                <button type="button" className="btn btn-primary" onClick={onClose}>بستن</button>
            </div>
            </div>
        </Modal>
    );
};