import { useState, useEffect } from 'react';
import { serviceInfo } from '../constants';

// Tipizzazione per gli slot orari (espressi in minuti dalla mezzanotte per calcoli facili)
interface TimeSlot {
  start: number;
  end: number;
}

interface DaySchedule {
  label: string;
  slots: TimeSlot[];
  display: string;
}

// Struttura dei dati degli orari (L'indice è il getDay() di JS: 0 = Domenica, 1 = Lunedì, ecc.)
const SCHEDULE: Record<number, DaySchedule> = {
  1: { label: 'MON', slots: [{ start: 16 * 60, end: 21* 60 + 30 }], display: '4:00 PM – 09:30 PM' },
  2: { label: 'TUE', slots: [{ start: 16 * 60, end: 21* 60 + 30 }], display: '4:00 PM – 09:30 PM' },
  3: { label: 'WED', slots: [{ start: 16 * 60, end: 21* 60 + 30 }], display: '4:00 PM – 09:30 PM' },
  4: { label: 'THU', slots: [{ start: 11 * 60 + 30, end: 21 * 60 + 30 }], display: '11:30 AM – 09:30 PM' },
  5: { label: 'FRI', slots: [{ start: 11 * 60 + 30, end: 22 * 60 }], display: '11:30 AM – 10:00 PM' },
  6: { label: 'SAT', slots: [{ start: 11 * 60 + 30, end: 22 * 60 }], display: '11:30 AM – 10:00 PM' },
  0: { label: 'SUN', slots: [{ start: 11 * 60 + 30, end: 21 * 60 }], display: '11:30 AM – 09:00 PM' }
};

// Ordine di visualizzazione dal Lunedì (1) alla Domenica (0)
const DISPLAY_ORDER: number[] = [1, 2, 3, 4, 5, 6, 0];

// Special hours for specific dates (Melbourne time). These override SCHEDULE.
interface SpecialDay {
  label: string;
  slots: TimeSlot[]; // empty = closed all day
  display: string;
}

const HOLIDAY_SLOT: TimeSlot[] = [{ start: 17 * 60, end: 22 * 60 }];

const SPECIAL_HOURS: Record<string, SpecialDay> = {
  '2026-12-24': { label: 'Thu 24 Dec – Christmas Eve', slots: [], display: 'Closed' },
  '2026-12-25': { label: 'Fri 25 Dec – Christmas Day', slots: [], display: 'Closed' },
  '2026-12-26': { label: 'Sat 26 Dec – Boxing Day', slots: HOLIDAY_SLOT, display: '5:00 PM – 10:00 PM' },
  '2026-12-31': { label: 'Thu 31 Dec – New Year’s Eve', slots: [], display: 'Closed' },
  '2027-01-01': { label: 'Fri 1 Jan – New Year’s Day', slots: HOLIDAY_SLOT, display: '5:00 PM – 10:00 PM' },
};

// YYYY-MM-DD for a Date already shifted to Melbourne time
const dateKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const getMelbNow = (): Date =>
  new Date(new Date().toLocaleString('en-US', { timeZone: 'Australia/Melbourne' }));
export function OpeningHours() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
   const [melbToday, setMelbToday] = useState<Date | null>(null);

  useEffect(() => {
  const checkStatus = () => {
      // Ottieni l'orario corrente specifico per Melbourne
    const melbDate = getMelbNow();

      const day = melbDate.getDay();
      const hours = melbDate.getHours();
      const minutes = melbDate.getMinutes();
      const currentMinutes = hours * 60 + minutes;

      setMelbToday(melbDate);

      // Controlla se l'orario attuale rientra negli slot del giorno corrente
      const todaySchedule = SPECIAL_HOURS[dateKey(melbDate)] ?? SCHEDULE[day];
      const isCurrentlyOpen = todaySchedule.slots.some(
        (slot) => currentMinutes >= slot.start && currentMinutes < slot.end
      );

    setIsOpen(serviceInfo.isOpenForBusiness && isCurrentlyOpen);
    };

    // Esegui subito e poi aggiorna ogni minuto
    checkStatus();
    const interval = setInterval(checkStatus, 60000);

    return () => clearInterval(interval);
  }, []);
  const currentMelbDay = melbToday?.getDay() ?? null;

  // Holiday notice: lists today's and future special dates, disappears after the last one
  const upcomingSpecials = melbToday
    ? Object.entries(SPECIAL_HOURS).filter(([key]) => key >= dateKey(melbToday))
    : [];

  // Special hours for this weekday's next occurrence (today + 6 days), if any
  const specialForDay = (dayIndex: number): SpecialDay | undefined => {
    if (!melbToday) return undefined;
    const date = new Date(melbToday);
    date.setDate(date.getDate() + ((dayIndex - date.getDay() + 7) % 7));
    return SPECIAL_HOURS[dateKey(date)];
  };
  return (
    <div className="w-full max-w-md mx-auto">
      {/* Status Indicator */}
      <div className="flex items-center gap-2 mb-6">
        <span className="relative flex h-3 w-3">
          {isOpen && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
          )}
          <span
            className={`relative inline-flex rounded-full h-3 w-3 ${
              !serviceInfo.isOpenForBusiness ? 'bg-amber-500' : isOpen ? 'bg-green-500' : 'bg-red-500'
            }`}
          ></span>
        </span>
        <span className="font-sans font-semibold text-sm text-testo uppercase tracking-wide">
          {!serviceInfo.isOpenForBusiness ? 'Opening Soon' : isOpen ? 'Open Now' : 'Closed'}
        </span>
      </div>
          
      {/* Holiday notice */}
      {upcomingSpecials.length > 0 && (
        <div className="mb-6 rounded-md border border-amber-500 bg-amber-50 p-3 font-sans text-sm text-testo">
          <p className="mb-2 font-semibold uppercase tracking-wide">Christmas &amp; New Year hours</p>
          {upcomingSpecials.map(([key, { label, display }]) => (
            <div key={key} className="flex justify-between gap-4 py-0.5">
              <span>{label}</span>
              <span className="whitespace-nowrap text-right font-medium">{display}</span>
            </div>
          ))}
        </div>
      )}
      {/* Hours List */}
      <div className="flex flex-col gap-3 font-sans text-testo">
        {DISPLAY_ORDER.map((dayIndex) => {
          const isToday = currentMelbDay === dayIndex;
          const { label } = SCHEDULE[dayIndex];
          const special = specialForDay(dayIndex);
          const display = special?.display ?? SCHEDULE[dayIndex].display;

          return (
            <div 
              key={dayIndex}
              className={`flex justify-between items-center py-1.5 px-3 rounded-md transition-colors ${
                isToday ? 'bg-crema-gray/60 font-medium text-testo shadow-sm' : ''
              }`}
            >
              <span className="w-12 text-left">{label}</span>
              <span className="text-right">
                {display}
                {special && <span className="ml-1 text-xs">(holiday)</span>}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
