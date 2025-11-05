import React, { useState, useEffect, useRef } from 'react';
import { shamsiMonthNames, parseISOToShamsi, shamsiToISO, getDaysInShamsiMonth, getShamsiDayOfWeek, formatDate } from '../../utils/helpers';

interface ShamsiDatePickerProps {
    value: string; // ISO date string "YYYY-MM-DD"
    onChange: (value: string) => void;
}

export const ShamsiDatePicker: React.FC<ShamsiDatePickerProps> = ({ value, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const today = parseISOToShamsi(new Date().toISOString());
    
    const [selectedDate, setSelectedDate] = useState(parseISOToShamsi(value));
    const [viewDate, setViewDate] = useState(parseISOToShamsi(value || new Date().toISOString()));

    useEffect(() => {
        setSelectedDate(parseISOToShamsi(value));
    }, [value]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef]);

    const handleDayClick = (day: number) => {
        onChange(shamsiToISO(viewDate.jy, viewDate.jm, day));
        setIsOpen(false);
    };
    
    const changeMonth = (amount: number) => {
        let newMonth = viewDate.jm + amount;
        let newYear = viewDate.jy;
        if (newMonth > 12) {
            newMonth = 1;
            newYear++;
        }
        if (newMonth < 1) {
            newMonth = 12;
            newYear--;
        }
        setViewDate({ ...viewDate, jy: newYear, jm: newMonth });
    };

    const renderCalendarGrid = () => {
        const daysInMonth = getDaysInShamsiMonth(viewDate.jy, viewDate.jm);
        const firstDayOfWeek = getShamsiDayOfWeek(viewDate.jy, viewDate.jm, 1);
        
        const days = [];
        for (let i = 0; i < firstDayOfWeek; i++) {
            days.push(<div key={`pad-${i}`} className="sdp-day is-disabled"></div>);
        }
        for (let day = 1; day <= daysInMonth; day++) {
             const isSelected = selectedDate.jd === day && selectedDate.jm === viewDate.jm && selectedDate.jy === viewDate.jy;
             const isToday = today.jd === day && today.jm === viewDate.jm && today.jy === viewDate.jy;
             
             days.push(
                <div 
                    key={day} 
                    className={`sdp-day ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''}`}
                    onClick={() => handleDayClick(day)}
                >
                    {day}
                </div>
            );
        }
        return days;
    }

    return (
        <div className={`shamsi-datepicker-wrapper ${isOpen ? 'focused' : ''}`} ref={wrapperRef}>
            <div className="shamsi-datepicker-input" onClick={() => setIsOpen(!isOpen)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setIsOpen(!isOpen)}>
                <span>{value ? formatDate(value) : 'تاریخ را انتخاب کنید'}</span>
                <span className="icon">calendar_month</span>
            </div>
            {isOpen && (
                <div className="shamsi-datepicker-popup">
                    <div className="sdp-header">
                        <button className="nav-btn" onClick={() => changeMonth(-1)}><span className="icon">chevron_right</span></button>
                        <span className="month-year">{shamsiMonthNames[viewDate.jm - 1]} {viewDate.jy}</span>
                        <button className="nav-btn" onClick={() => changeMonth(1)}><span className="icon">chevron_left</span></button>
                    </div>
                    <div className="sdp-grid">
                        {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map(d => <div key={d} className="sdp-weekday">{d}</div>)}
                        {renderCalendarGrid()}
                    </div>
                    <div className="sdp-footer">
                        <button className="today-btn" onClick={() => handleDayClick(today.jd)}>امروز</button>
                    </div>
                </div>
            )}
        </div>
    );
};
