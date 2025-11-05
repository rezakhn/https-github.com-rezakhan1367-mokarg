import React, { useState } from 'react';

const steps = [
    {
        icon: 'waving_hand',
        title: 'به موکارگ خوش آمدید!',
        description: 'این راهنمای سریع به شما کمک می‌کند تا با ویژگی‌های اصلی برنامه برای مدیریت کارگاه خود آشنا شوید.',
    },
    {
        icon: 'inventory_2',
        title: '۱. انبار و تولید',
        description: 'از بخش "انبار" مواد اولیه خود را تعریف کنید. سپس در بخش "تولید"، محصولات نهایی را با دستور ساخت (BOM) دقیق بسازید.',
    },
    {
        icon: 'point_of_sale',
        title: '۲. فروش و مشتریان',
        description: 'سفارشات مشتریان را در بخش "فروش" ثبت کنید. پس از آماده‌سازی، موجودی انبار به طور خودکار کسر و بهای تمام شده محاسبه می‌شود.',
    },
    {
        icon: 'assessment',
        title: '۳. کارکنان و گزارش‌ها',
        description: 'کارکرد روزانه کارکنان را ثبت کرده و حقوق آن‌ها را محاسبه کنید. در بخش "مالی" گزارش‌های دقیقی مانند سود و زیان را مشاهده نمایید.',
    },
    {
        icon: 'rocket_launch',
        title: 'شروع به کار!',
        description: 'شما آماده‌اید! برای شروع، داده‌های نمونه را بررسی کنید یا داده‌های واقعی کسب‌وکار خود را وارد نمایید.',
    },
];


export const OnboardingModal = ({ onComplete }: { onComplete: () => void }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const totalSteps = steps.length;
    const isLastStep = currentStep === totalSteps - 1;

    const handleNext = () => {
        if (!isLastStep) {
            setCurrentStep(prev => prev + 1);
        } else {
            onComplete();
        }
    };
    const handlePrev = () => setCurrentStep(prev => Math.max(prev - 1, 0));

    const currentStepData = steps[currentStep];

    return (
        <div className="modal-overlay">
            <div className="modal-content modal-md onboarding-modal" onClick={e => e.stopPropagation()}>
                <button onClick={onComplete} className="close-btn" title="بستن راهنما"><span className="icon">close</span></button>
                <div className="modal-header">
                     <h2>راهنمای شروع سریع</h2>
                </div>
               
                <div className="onboarding-progress">
                    {Array.from({ length: totalSteps }).map((_, index) => (
                        <div key={index} className={`onboarding-progress-step ${index === currentStep ? 'active' : ''}`}></div>
                    ))}
                </div>

                <div className="onboarding-step-content">
                    <span className="icon">{currentStepData.icon}</span>
                    <h3>{currentStepData.title}</h3>
                    <p>{currentStepData.description}</p>
                </div>

                <div className="modal-footer">
                    {currentStep > 0 ? (
                        <button type="button" className="btn btn-secondary" onClick={handlePrev}>
                            <span className="icon">arrow_forward</span> قبلی
                        </button>
                    ) : <div></div> /* Placeholder to keep "next" button on the right */}
                    
                    <button type="button" className="btn btn-primary" onClick={handleNext}>
                        {isLastStep ? 'شروع کنیم!' : 'بعدی'}
                        {!isLastStep && <span className="icon">arrow_back</span>}
                    </button>
                </div>
            </div>
        </div>
    );
};