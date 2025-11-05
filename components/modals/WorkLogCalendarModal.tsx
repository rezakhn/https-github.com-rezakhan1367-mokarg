import React, { useState, useMemo } from 'react';
import { Employee, WorkLog } from '../../types';
import { formatDate, parseISOToShamsi, shamsiToISO, shamsiMonthNames, getDaysInShamsiMonth, getShamsiDayOfWeek } from '../../utils/helpers';
import { Modal } from '../common';

interface WorkLogCalendarModalProps {
    employee: Employee;
    workLogs: WorkLog[];
    onSave: (wl: WorkLog) => void;
    onClose: () => void;
}

export const WorkLogCalendarModal = ({ employee, workLogs, onSave, onClose }: WorkLogCalendarModalProps) => {
    const [currentShamsiDate, setCurrentShamsiDate] = useState(parseISOToShamsi(new Date().toISOString()));
    const [selectedDay, setSelectedDay] = useState<string | null>(null);
    const [logData, setLogData] = useState({ hoursWorked: 0, overtimeHours: 0 });

    const { monthLogs, maxHours } = useMemo(() => {
        const { jy, jm } = currentShamsiDate;
        let max = 0;
        const logs: { [date: string]: WorkLog } = {};

        workLogs.forEach(log => {
            const logDate = parseISOToShamsi(log.date);
            if (log.employeeId === employee.id && logDate.jy === jy && logDate.jm === jm) {
                logs[log.date] = log;
                const totalHours = log.hoursWorked + log.overtimeHours;
                if (totalHours > max) max = totalHours;
            }
        });
        return { monthLogs: logs, maxHours: Math.max(max, 8) };
    }, [workLogs, currentShamsiDate, employee.id]);

    const getHeatmapStyle = (dateStr: string) => {
        const log = monthLogs[dateStr];
        if (!log) return {};
        const totalHours = log.hoursWorked + log.overtimeHours;
        if (totalHours === 0) return { backgroundColor: 'var(--background-color)' };
        const intensity = Math.min(totalHours / maxHours, 1);
        const lightness = 90 - (intensity * 45); 
        return { backgroundColor: `hsl(145, 50%, ${lightness}%)` };
    };

    const handleDayClick = (day: number) => {
        const dateStr = shamsiToISO(currentShamsiDate.jy, currentShamsiDate.jm, day);
        setSelectedDay(dateStr);
        const existingLog = monthLogs[dateStr];
        setLogData({
            hoursWorked: existingLog?.hoursWorked || 0,
            overtimeHours: existingLog?.overtimeHours || 0,
        });
    };

    const handleSaveLog = () => {
        if (selectedDay) {
            onSave({
                id: '',
                employeeId: employee.id,
                date: selectedDay,
                ...logData
            });
            setSelectedDay(null);
        }
    };
    
     const changeMonth = (amount: number) => {
        let newMonth = currentShamsiDate.jm + amount;
        let newYear = currentShamsiDate.jy;
        if (newMonth > 12) {
            newMonth = 1;
            newYear++;
        }
        if (newMonth < 1) {
            newMonth = 12;
            newYear--;
        }
        setCurrentShamsiDate({ ...currentShamsiDate, jy: newYear, jm: newMonth });
    };

    const renderCalendar = () => {
        const { jy, jm } = currentShamsiDate;
        const daysInMonth = getDaysInShamsiMonth(jy, jm);
        const firstDayOfWeek = getShamsiDayOfWeek(jy, jm, 1); // Sat = 0, Fri = 6
        const todayShamsi = parseISOToShamsi(new Date().toISOString());
        
        const days = [];
        for (let i = 0; i < firstDayOfWeek; i++) {
            days.push(<div key={`pad-${i}`} className="calendar-day is-disabled"></div>);
        }
        
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = shamsiToISO(jy, jm, day);
            const hasLog = monthLogs[dateStr];
            const isToday = todayShamsi.jd === day && todayShamsi.jm === jm && todayShamsi.jy === jy;
            
            days.push(
                <div key={day} 
                     className={`calendar-day ${hasLog ? 'has-log' : ''} ${isToday ? 'is-today' : ''}`} 
                     onClick={() => handleDayClick(day)}
                     style={getHeatmapStyle(dateStr)}
                >
                    {day}
                </div>
            );
        }
        return <div className="calendar-grid">{days}</div>;
    };

    return (
        <Modal title={`تقویم کارکرد: ${employee.name}`} onClose={onClose} size="lg">
            {!selectedDay ? (
                <div>
                    <div className="calendar-controls">
                        <button className="btn btn-sm" onClick={() => changeMonth(-1)}><span className="icon">chevron_right</span></button>
                        <h3>{shamsiMonthNames[currentShamsiDate.jm - 1]} {currentShamsiDate.jy}</h3>
                        <button className="btn btn-sm" onClick={() => changeMonth(1)}><span className="icon">chevron_left</span></button>
                    </div>
                    <div className="calendar-header-grid">
                        <div>شنبه</div><div>۱ش</div><div>۲ش</div><div>۳ش</div><div>۴ش</div><div>۵ش</div><div>جمعه</div>
                    </div>
                    {renderCalendar()}
                     <div className="heatmap-legend">
                        <span>کم</span>
                        <div className="color-box" style={{backgroundColor: 'hsl(145, 50%, 85%)'}}></div>
                        <div className="color-box" style={{backgroundColor: 'hsl(145, 50%, 70%)'}}></div>
                        <div className="color-box" style={{backgroundColor: 'hsl(145, 50%, 55%)'}}></div>
                        <div className="color-box" style={{backgroundColor: 'hsl(145, 50%, 45%)'}}></div>
                        <span>زیاد</span>
                    </div>
                </div>
            ) : (
                <div>
                    <h4>ثبت کارکرد برای تاریخ {formatDate(selectedDay)}</h4>
                    <div className="form-group">
                        <label>ساعات کاری</label>
                        <input type="number" value={logData.hoursWorked} onChange={e => setLogData({...logData, hoursWorked: parseFloat(e.target.value) || 0})} />
                    </div>
                    <div className="form-group">
                        <label>ساعات اضافه‌کاری</label>
                        <input type="number" value={logData.overtimeHours} onChange={e => setLogData({...logData, overtimeHours: parseFloat(e.target.value) || 0})} />
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn btn-secondary" onClick={() => setSelectedDay(null)}>بازگشت</button>
                        <button type="button" className="btn btn-primary" onClick={handleSaveLog}>ذخیره</button>
                    </div>
                </div>
            )}
        </Modal>
    );
};