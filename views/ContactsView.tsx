import React, { useState } from 'react';
import { Contact } from '../types';

interface ContactsViewProps {
    db: any;
    setModal: (modal: any) => void;
    onDelete: (id: string) => void;
}

export const ContactsView = ({ db, setModal, onDelete } : ContactsViewProps) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredContacts = db.contacts.filter((contact: Contact) => {
        const term = searchTerm.toLowerCase();
        return (
            contact.name.toLowerCase().includes(term) ||
            (contact.phone && contact.phone.includes(term)) ||
            (contact.email && contact.email.toLowerCase().includes(term))
        );
    });

    if (db.contacts.length === 0) {
        return (
            <div className="empty-state">
                <span className="icon">contact_page</span>
                <h3>هنوز مخاطبی ثبت نشده است</h3>
                <p>مخاطبین شما می‌توانند مشتری یا تامین‌کننده باشند. اولین مخاطب خود را اضافه کنید.</p>
                <button className="btn btn-primary" onClick={() => setModal({ type: 'contactForm', data: null })}>
                    <span className="icon">add</span> افزودن اولین مخاطب
                </button>
            </div>
        );
    }

    return (
        <>
            <div className="card">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div className="form-group" style={{ maxWidth: '400px', marginBottom: 0, flexGrow: 1 }}>
                        <input
                            type="text"
                            placeholder="جستجو بر اساس نام، تلفن یا ایمیل..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button className="btn btn-primary" onClick={() => setModal({type: 'contactForm'})}>
                        <span className="icon">add</span> افزودن مخاطب
                    </button>
                </div>
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>نام</th>
                                <th>نوع</th>
                                <th>تلفن</th>
                                <th>ایمیل</th>
                                <th>عملیات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredContacts.length > 0 ? (
                                filteredContacts.map((contact: Contact) => (
                                    <tr key={contact.id}>
                                        <td><a href="#" className="link" onClick={(e) => { e.preventDefault(); setModal({ type: 'contactDetail', data: contact }); }}>{contact.name}</a></td>
                                        <td>{contact.type === 'customer' ? 'مشتری' : 'تامین‌کننده'}</td>
                                        <td>{contact.phone || '-'}</td>
                                        <td>{contact.email || '-'}</td>
                                        <td>
                                            <button className="btn btn-sm" title="ویرایش" onClick={() => setModal({ type: 'contactForm', data: contact })}><span className="icon">edit</span></button>
                                            <button className="btn btn-sm btn-danger" title="حذف" onClick={() => setModal({ type: 'confirmDelete', data: { item: contact, collection: 'contacts' } })}><span className="icon">delete</span></button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr className="table-empty-row">
                                    <td colSpan={5}>هیچ مخاطبی با این مشخصات یافت نشد.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};