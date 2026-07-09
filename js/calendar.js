/**
 * Calendar Module - Coronary Education Marketing Calendar
 *
 * Purpose: Renders and manages the marketing calendar view with month/week navigation
 * and event display for coronary education campaigns and demos.
 */

const CalendarModule = (function() {
    let currentYear = 2026;
    let currentMonth = 6; // 0-indexed (6 = July)
    let currentView = 'month'; // 'month' or 'week'
    let currentWeekStart = null;

    const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const MONTHS = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    /**
     * Initialize the calendar with today's date
     */
    function init() {
        const today = new Date();
        currentYear = today.getFullYear();
        currentMonth = today.getMonth();
        currentWeekStart = getWeekStart(today);

        bindControls();
        render();
    }

    /**
     * Bind calendar navigation controls
     */
    function bindControls() {
        document.getElementById('btn-prev-month').addEventListener('click', () => {
            if (currentView === 'month') {
                navigateMonth(-1);
            } else {
                navigateWeek(-1);
            }
        });

        document.getElementById('btn-next-month').addEventListener('click', () => {
            if (currentView === 'month') {
                navigateMonth(1);
            } else {
                navigateWeek(1);
            }
        });

        document.getElementById('btn-today').addEventListener('click', () => {
            const today = new Date();
            currentYear = today.getFullYear();
            currentMonth = today.getMonth();
            currentWeekStart = getWeekStart(today);
            render();
        });

        document.querySelectorAll('[data-cal-view]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('[data-cal-view]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentView = btn.dataset.calView;
                render();
            });
        });
    }

    /**
     * Navigate month forward or backward
     */
    function navigateMonth(direction) {
        currentMonth += direction;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        } else if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        render();
    }

    /**
     * Navigate week forward or backward
     */
    function navigateWeek(direction) {
        const days = direction * 7;
        currentWeekStart = new Date(currentWeekStart);
        currentWeekStart.setDate(currentWeekStart.getDate() + days);
        currentYear = currentWeekStart.getFullYear();
        currentMonth = currentWeekStart.getMonth();
        render();
    }

    /**
     * Get the start of the week (Sunday) for a given date
     */
    function getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        d.setDate(d.getDate() - day);
        return d;
    }

    /**
     * Main render function
     */
    function render() {
        updateLabel();
        if (currentView === 'month') {
            renderMonthView();
        } else {
            renderWeekView();
        }
    }

    /**
     * Update the month/week label
     */
    function updateLabel() {
        const label = document.getElementById('current-month-label');
        if (currentView === 'month') {
            label.textContent = `${MONTHS[currentMonth]} ${currentYear}`;
        } else {
            const weekEnd = new Date(currentWeekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);
            const startStr = currentWeekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const endStr = weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            label.textContent = `${startStr} - ${endStr}`;
        }
    }

    function createHeaderCell(dayLabel) {
        return DOMUtils.create('div', {
            classes: 'cal-header-cell',
            text: dayLabel
        });
    }

    function createEventButton(evt, includeTime) {
        const eventType = getSafeEventType(evt.type);
        const title = includeTime ? `${formatTime(evt.time)} ${evt.title}` : evt.title;
        const eventButton = DOMUtils.create('button', {
            classes: ['cal-event', eventType],
            title: `${evt.title} - ${formatTime(evt.time)}`,
            attrs: { type: 'button' }
        });

        if (includeTime) {
            eventButton.appendChild(DOMUtils.create('strong', { text: formatTime(evt.time) }));
            DOMUtils.appendText(eventButton, ` ${evt.title}`);
        } else {
            eventButton.textContent = title;
        }

        eventButton.addEventListener('click', (e) => {
            e.stopPropagation();
            showToast(`${evt.title} - ${formatTime(evt.time)}`);
        });

        return eventButton;
    }

    function createCalendarCell(dateStr, dayNum, classNames, events, includeTime) {
        const cell = DOMUtils.create('div', {
            classes: classNames,
            attrs: { 'data-date': dateStr }
        });

        cell.appendChild(DOMUtils.create('div', {
            classes: 'cal-date',
            text: dayNum
        }));

        events.forEach(evt => {
            cell.appendChild(createEventButton(evt, includeTime));
        });

        return cell;
    }

    /**
     * Render the month view calendar grid
     */
    function renderMonthView() {
        const grid = document.getElementById('calendar-grid');
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];

        DOMUtils.clear(grid);

        const header = DOMUtils.create('div', { classes: 'cal-header' });
        DAYS.forEach(day => header.appendChild(createHeaderCell(day)));
        grid.appendChild(header);

        const body = DOMUtils.create('div', { classes: 'cal-body' });

        // First day of month
        const firstDay = new Date(currentYear, currentMonth, 1);
        const startDay = firstDay.getDay(); // 0=Sun

        // Days in month
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

        // Days in previous month
        const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

        // Calculate total cells needed (6 weeks max)
        const totalCells = Math.ceil((startDay + daysInMonth) / 7) * 7;

        for (let i = 0; i < totalCells; i++) {
            let dayNum;
            let dateStr;
            let isOtherMonth = false;

            if (i < startDay) {
                // Previous month
                dayNum = daysInPrevMonth - startDay + i + 1;
                const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
                const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
                dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                isOtherMonth = true;
            } else if (i - startDay >= daysInMonth) {
                // Next month
                dayNum = i - startDay - daysInMonth + 1;
                const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
                const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
                dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                isOtherMonth = true;
            } else {
                // Current month
                dayNum = i - startDay + 1;
                dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            }

            const classes = ['cal-cell'];
            if (isOtherMonth) classes.push('other-month');
            if (dateStr === todayStr) classes.push('today');

            body.appendChild(createCalendarCell(dateStr, dayNum, classes, getEventsForDate(dateStr), false));
        }

        grid.appendChild(body);
    }

    /**
     * Render the week view
     */
    function renderWeekView() {
        const grid = document.getElementById('calendar-grid');
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];

        DOMUtils.clear(grid);

        const header = DOMUtils.create('div', { classes: 'cal-header' });
        const body = DOMUtils.create('div', { classes: 'cal-body' });

        for (let i = 0; i < 7; i++) {
            const d = new Date(currentWeekStart);
            d.setDate(d.getDate() + i);
            const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
            header.appendChild(createHeaderCell(dayLabel));
        }

        for (let i = 0; i < 7; i++) {
            const d = new Date(currentWeekStart);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];

            const classes = ['cal-cell', 'week-cell'];
            if (dateStr === todayStr) classes.push('today');

            body.appendChild(createCalendarCell(dateStr, d.getDate(), classes, getEventsForDate(dateStr), true));
        }

        grid.appendChild(header);
        grid.appendChild(body);
    }

    /**
     * Show a toast notification
     */
    function showToast(message) {
        const toast = document.getElementById('toast');
        const toastMsg = document.getElementById('toast-message');
        toastMsg.textContent = message;
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 3000);
    }

    return { init, render };
})();