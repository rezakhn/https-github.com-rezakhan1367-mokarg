import React from 'react';
import { Modal } from '../common';

interface ConfirmDeleteModalProps {
    item: any;
    onConfirm: () => void;
    onClose: () => void;
}

export const ConfirmDeleteModal = ({ item, onConfirm, onClose }: ConfirmDeleteModalProps) => {
    const itemName = item.name || item.description || `آیتم #${item.id?.slice(-6)}`;
    
    return (
        <Modal title="تایید عملیات حذف" onClose={onClose}>
            <div className="text-center">
                <span className="icon" style={{ fontSize: '56px', color: 'var(--danger-color)', marginBottom: '16px', display: 'block' }}>
                    warning
                </span>
                <h3 style={{ marginBottom: '8px' }}>آیا از حذف این آیتم اطمینان دارید؟</h3>
                <p>
                    شما در حال حذف دائمی <strong style={{ color: 'var(--danger-color)' }}>"{itemName}"</strong> هستید.
                </p>
                <p className="text-light" style={{ fontSize: 'var(--font-size-sm)' }}>
                    این عمل غیرقابل بازگشت است و ممکن است بر داده‌های مرتبط دیگر (مانند سفارشات یا گزارش‌ها) تاثیر بگذارد.
                </p>
                <div className="modal-footer" style={{ justifyContent: 'center' }}>
                    <button type="button" className="btn btn-secondary" onClick={onClose}>
                        انصراف
                    </button>
                    <button type="button" className="btn btn-danger" onClick={onConfirm}>
                        <span className="icon">delete_forever</span> بله، حذف کن
                    </button>
                </div>
            </div>
        </Modal>
    );
};
