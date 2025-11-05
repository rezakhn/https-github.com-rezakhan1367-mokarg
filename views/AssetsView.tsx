import React from 'react';
import { Asset } from '../types';
import { formatDate, formatCurrency } from '../utils/helpers';
import { StatusBadge } from '../components/common';

interface AssetsViewProps {
    db: any;
    setModal: (modal: any) => void;
}

export const AssetsView = ({ db, setModal } : AssetsViewProps) => {

    if (db.assets.length === 0) {
        return (
            <div className="empty-state">
                <span className="icon">construction</span>
                <h3>هنوز دارایی ثبت نشده است</h3>
                <p>ماشین‌آلات، ابزارها و تجهیزات کارگاه خود را برای پیگیری نگهداری و تعمیرات ثبت کنید.</p>
                <button className="btn btn-primary" onClick={() => setModal({ type: 'assetForm', data: null })}>
                    <span className="icon">add</span> ثبت اولین دارایی
                </button>
            </div>
        );
    }

    return (
        <div className="card">
            <div className="d-flex justify-content-end mb-4">
                <button className="btn btn-primary" onClick={() => setModal({type: 'assetForm'})}>
                    <span className="icon">add</span> افزودن دارایی
                </button>
            </div>
            <div className="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>نام دارایی</th>
                            <th>تاریخ خرید</th>
                            <th>هزینه خرید</th>
                            <th>مکان</th>
                            <th>وضعیت</th>
                            <th>عملیات</th>
                        </tr>
                    </thead>
                    <tbody>
                        {db.assets.map((asset: Asset) => (
                            <tr key={asset.id}>
                                <td>{asset.name}</td>
                                <td>{formatDate(asset.purchaseDate)}</td>
                                <td>{formatCurrency(asset.purchaseCost)}</td>
                                <td>{asset.location || '-'}</td>
                                <td><StatusBadge type={asset.status} /></td>
                                <td>
                                    <button className="btn btn-sm" title="جزئیات و تاریخچه" onClick={() => setModal({ type: 'assetDetail', data: asset })}><span className="icon">visibility</span></button>
                                    <button className="btn btn-sm" title="ویرایش" onClick={() => setModal({ type: 'assetForm', data: asset })}><span className="icon">edit</span></button>
                                    <button className="btn btn-sm btn-danger" title="حذف" onClick={() => setModal({ type: 'confirmDelete', data: { item: asset, collection: 'assets' } })}><span className="icon">delete</span></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};