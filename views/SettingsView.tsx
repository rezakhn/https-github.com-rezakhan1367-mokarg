import React, { useRef, useState, useEffect } from 'react';
import { createMockData } from '../data/mockData';
import { calculateRecipeCost } from '../utils/helpers';
import { AppSettings } from '../types';

interface SettingsViewProps {
    db: any;
    settings: AppSettings;
    onUpdateSettings: (settings: AppSettings) => void;
    setModal: (modal: any) => void;
    onSetDbAndSettings: (fullData: any) => boolean;
    onReset: () => void;
}

const moduleLabels: { [key: string]: string } = {
    sales: 'فروش',
    inventory: 'انبار و خرید',
    production: 'تولید',
    employees: 'کارکنان',
    contacts: 'مخاطبین',
    financials: 'امور مالی',
    assets: 'دارایی‌ها',
};

export const SettingsView = ({ db, settings, onUpdateSettings, setModal, onSetDbAndSettings, onReset }: SettingsViewProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [testResults, setTestResults] = useState<any[]>([]);
    const [notificationPermission, setNotificationPermission] = useState('default');

    useEffect(() => {
        if ("Notification" in window) {
            setNotificationPermission(Notification.permission);
        }
    }, []);

    const handleBackup = () => {
        try {
            const fullData = { ...db, settings };
            const data = JSON.stringify(fullData);
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `mokarg-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            alert('پشتیبان‌گیری با موفقیت انجام شد.');
        } catch (error) {
            alert('خطا در پشتیبان‌گیری.');
            console.error(error);
        }
    };

    const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (!confirm('آیا مطمئن هستید؟ تمام داده‌های فعلی با داده‌های فایل پشتیبان جایگزین خواهند شد.')) {
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const content = e.target?.result;
                    if (typeof content === 'string') {
                        const parsedData = JSON.parse(content);
                        const success = onSetDbAndSettings(parsedData);
                        if(success) {
                           alert('بازیابی با موفقیت انجام شد.');
                        } else {
                           alert('فایل پشتیبان معتبر نیست.');
                        }
                    }
                } catch (error) {
                     alert('خطا در بازیابی اطلاعات.');
                     console.error(error);
                }
            };
            reader.readAsText(file);
        }
    };
    
    const handleReset = () => {
        if (confirm('آیا از بازنشانی تمام داده‌ها به حالت اولیه اطمینان دارید؟ این عمل غیرقابل بازگشت است.')) {
            onReset();
            alert('داده ها با موفقیت بازنشانی شدند.');
        }
    };
    
    const runTests = () => {
        const results = [];
        const testDb = createMockData();

        // Test 1: Cost Calculation
        try {
            const product = testDb.products[0];
            const cost = calculateRecipeCost(product.recipe, testDb.parts, testDb.inventoryItems);
            // Expected: (p3: 1 * ((p1: 0.5 * 150000) + (p2: 4 * 500))) + (p1: 1 * 150000) + (p2: 8 * 500)
            // = (75000 + 2000) + 150000 + 4000 = 77000 + 154000 = 231000
            const expectedCost = 231000;
             if (Math.abs(cost - expectedCost) < 0.01) {
                results.push({ name: 'محاسبه بهای تمام شده', status: 'PASS', message: `موفق (${cost})` });
            } else {
                results.push({ name: 'محاسبه بهای تمام شده', status: 'FAIL', message: `نتیجه ${cost}، مورد انتظار ${expectedCost}` });
            }
        } catch (e: any) {
             results.push({ name: 'محاسبه بهای تمام شده', status: 'FAIL', message: e.message });
        }

        setTestResults(results);
    };

     const handleRequestNotification = () => {
        if (!("Notification" in window)) {
            alert("این مرورگر از اعلان‌های دسکتاپ پشتیبانی نمی‌کند.");
        } else if (Notification.permission === "granted") {
            new Notification("اعلان‌ها فعال هستند!");
        } else if (Notification.permission !== "denied") {
            Notification.requestPermission().then((permission) => {
                setNotificationPermission(permission);
                if (permission === "granted") {
                    new Notification("اعلان‌ها با موفقیت فعال شدند!");
                }
            });
        }
    };

    const handleModuleToggle = (moduleKey: keyof AppSettings['modules']) => {
        onUpdateSettings({
            ...settings,
            modules: {
                ...settings.modules,
                [moduleKey]: !settings.modules[moduleKey],
            },
        });
    };

    const handleThemeChange = (theme: AppSettings['theme']) => {
        onUpdateSettings({ ...settings, theme });
    };

    return (
        <>
        <div className="card">
            <h2>شخصی‌سازی ظاهر</h2>
            <p>قالب رنگی برنامه را انتخاب کنید.</p>
            <div className="d-flex gap-2 mt-4">
                <button className={`btn ${settings.theme === 'light' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleThemeChange('light')}>
                    <span className="icon">light_mode</span> روشن
                </button>
                <button className={`btn ${settings.theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleThemeChange('dark')}>
                    <span className="icon">dark_mode</span> تیره
                </button>
                 <button className={`btn ${settings.theme === 'forest' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleThemeChange('forest')}>
                    <span className="icon">forest</span> جنگل
                </button>
            </div>
        </div>
        <div className="card">
            <h2>مدیریت ماژول‌ها</h2>
            <p>ماژول‌هایی را که در نوار کناری و پیشخوان نمایش داده می‌شوند فعال یا غیرفعال کنید.</p>
            {settings?.modules && (
                 <ul className="settings-module-list">
                    {Object.keys(settings.modules).map((key) => (
                        <li key={key} className="settings-module-item">
                            <span className="module-label">{moduleLabels[key]}</span>
                            <label className="toggle-switch">
                                <input
                                    type="checkbox"
                                    id={`toggle-${key}`}
                                    checked={settings.modules[key as keyof AppSettings['modules']]}
                                    onChange={() => handleModuleToggle(key as keyof AppSettings['modules'])}
                                />
                                <span className="toggle-slider"></span>
                            </label>
                        </li>
                    ))}
                </ul>
            )}
        </div>
        <div className="card">
            <h2>تنظیمات هوش مصنوعی</h2>
            <p>این پرامپت ثابت به هوش مصنوعی کمک می‌کند تا تغییرات درخواستی شما را با حفظ ساختار و ظاهر برنامه اعمال کند.</p>
            <div className="form-group mt-4">
                <label htmlFor="system-prompt">پرامپت سیستم</label>
                <textarea
                    id="system-prompt"
                    value={settings.systemPrompt || ''}
                    onChange={(e) => onUpdateSettings({ ...settings, systemPrompt: e.target.value })}
                    rows={15}
                    style={{ direction: 'rtl', textAlign: 'right', resize: 'vertical' }}
                />
            </div>
        </div>
        <div className="card">
            <h2>مدیریت داده‌ها</h2>
            <p>از داده‌های برنامه خود پشتیبان تهیه کرده یا آن‌ها را بازیابی کنید.</p>
            <div className="d-flex gap-2 mt-4">
                <button className="btn btn-primary" onClick={handleBackup}>
                    <span className="icon">download</span> تهیه پشتیبان
                </button>
                <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
                     <span className="icon">upload</span> بازیابی از پشتیبان
                </button>
                <input type="file" ref={fileInputRef} onChange={handleRestore} style={{ display: 'none' }} accept=".json" />
                <button className="btn btn-danger" onClick={handleReset}>
                     <span className="icon">restart_alt</span> بازنشانی داده‌ها
                </button>
            </div>
        </div>
        <div className="card">
            <h2>بهینه‌سازی موجودی</h2>
            <p>با تحلیل داده‌های فروش گذشته، سطوح بهینه برای موجودی مواد اولیه را پیدا کرده و حد آستانه هشدار را به‌روز کنید.</p>
            <div className="d-flex gap-2 mt-4">
                <button className="btn btn-primary" onClick={() => setModal({type: 'inventoryOptimization'})}>
                    <span className="icon">auto_graph</span> اجرای تحلیل
                </button>
            </div>
        </div>
        <div className="card">
            <h2>سلامت سیستم</h2>
            <p>برای اطمینان از عملکرد صحیح محاسبات اصلی برنامه، تست‌های داخلی را اجرا کنید.</p>
            <div className="d-flex gap-2 mt-4 align-items-center">
                <button className="btn btn-primary" onClick={runTests}>
                    <span className="icon">science</span> اجرای تست‌ها
                </button>
                 {testResults.length > 0 && <button className="btn btn-secondary" onClick={() => setTestResults([])}>پاک کردن نتایج</button>}
            </div>
            {testResults.length > 0 && (
                <div className="mt-4">
                    <ul>
                        {testResults.map((r, i) => (
                            <li key={i} className={`d-flex align-items-center gap-2 ${r.status === 'PASS' ? 'text-success' : 'text-danger'}`}>
                                <span className="icon">{r.status === 'PASS' ? 'check_circle' : 'cancel'}</span>
                                <strong>{r.name}:</strong>
                                <span>{r.status}</span>
                                <span className="text-light">- {r.message}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
        <div className="card">
            <h2>اعلان‌ها</h2>
            <p>برای دریافت هشدارهای حیاتی (مانند کمبود موجودی) به صورت اعلان‌های دسکتاپ، مجوز لازم را بدهید.</p>
            <div className="d-flex gap-2 mt-4 align-items-center">
                <button className="btn btn-primary" onClick={handleRequestNotification} disabled={notificationPermission === 'granted' || notificationPermission === 'denied'}>
                    <span className="icon">notifications_active</span> فعال‌سازی اعلان‌ها
                </button>
                <span>وضعیت فعلی: {notificationPermission === 'granted' ? 'فعال' : notificationPermission === 'denied' ? 'مسدود' : 'در انتظار'}</span>
            </div>
        </div>
        </>
    );
};