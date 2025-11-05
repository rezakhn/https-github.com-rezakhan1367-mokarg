import React from 'react';

// Fix: Make the 'children' prop optional to resolve TypeScript errors where the compiler fails to infer JSX children as a prop.
export const Modal = ({ title, children, onClose, size = 'md' }: { title: string, children?: React.ReactNode, onClose: () => void, size?: 'md' | 'lg' | 'xl' }) => {
    const sizeClass = {
        md: 'modal-md',
        lg: 'modal-lg',
        xl: 'modal-xl',
    }[size];

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className={`modal-content ${sizeClass}`} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{title}</h2>
                    <button onClick={onClose} className="close-btn"><span className="icon">close</span></button>
                </div>
                {children}
            </div>
        </div>
    );
};