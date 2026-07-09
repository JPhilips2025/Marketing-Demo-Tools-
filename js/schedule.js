/**
 * Schedule Module - Demo Schedule & Timeline View
 *
 * Purpose: Renders the upcoming demo schedule as a timeline and event card grid,
 * allowing users to view, filter, and manage scheduled coronary demos and events.
 */

const ScheduleModule = (function() {
    let currentFilter = 'all';

    /**
     * Initialize the schedule view
     */
    function init() {
        renderTimeline();
        renderEventCards();
        bindControls();
    }

    /**
     * Bind schedule controls
     */
    function bindControls() {
        document.getElementById('schedule-filter').addEventListener('change', (e) => {
            currentFilter = e.target.value;
            renderTimeline();
            renderEventCards();
        });
    }

    function createEmptyState(message, useGridSpan = false) {
        return DOMUtils.create('p', {
            classes: useGridSpan ? ['empty-state', 'empty-state-grid'] : 'empty-state',
            text: message
        });
    }

    /**
     * Render the upcoming timeline
     */
    function renderTimeline() {
        const container = document.getElementById('schedule-timeline');
        const events = getFilteredEvents().slice(0, 10);

        DOMUtils.clear(container);
        container.appendChild(DOMUtils.create('div', {
            classes: 'timeline-header',
            text: 'Next 10 Upcoming Events'
        }));

        if (events.length === 0) {
            container.appendChild(createEmptyState('No upcoming events match the selected filter.'));
            return;
        }

        events.forEach(evt => {
            const toolName = getToolName(evt.tool);
            const row = DOMUtils.create('div', { classes: 'timeline-row' });

            const dateCell = DOMUtils.create('div', { classes: 'timeline-date' });
            DOMUtils.appendText(dateCell, formatDateShort(evt.date));
            dateCell.appendChild(document.createElement('br'));
            dateCell.appendChild(DOMUtils.create('small', { text: formatTime(evt.time) }));
            row.appendChild(dateCell);

            const content = DOMUtils.create('div', { classes: 'timeline-content' });
            content.appendChild(DOMUtils.create('span', {
                classes: ['timeline-badge', getSafeEventType(evt.type)]
            }));
            content.appendChild(DOMUtils.create('span', {
                classes: 'timeline-title',
                text: evt.title
            }));
            row.appendChild(content);

            const meta = DOMUtils.create('div', { classes: 'timeline-meta' });
            if (toolName) {
                meta.appendChild(DOMUtils.icon('tools'));
                DOMUtils.appendText(meta, ` ${toolName.split(' ').slice(0, 2).join(' ')}`);
            }
            if (evt.status === 'tentative') {
                meta.appendChild(DOMUtils.create('span', {
                    classes: ['status-badge', 'in-testing', 'status-badge-inline'],
                    text: 'Tentative'
                }));
            }
            row.appendChild(meta);

            container.appendChild(row);
        });
    }

    function createEventDetail(iconName, text) {
        const detail = DOMUtils.create('div', { classes: 'event-card-detail' });
        detail.appendChild(DOMUtils.icon(iconName));
        DOMUtils.appendText(detail, text);
        return detail;
    }

    /**
     * Render event cards
     */
    function renderEventCards() {
        const container = document.getElementById('events-list');
        const events = getFilteredEvents();

        DOMUtils.clear(container);

        if (events.length === 0) {
            container.appendChild(createEmptyState('No events found for the selected filter.', true));
            return;
        }

        events.forEach(evt => {
            const toolName = getToolName(evt.tool);
            const card = DOMUtils.create('div', {
                classes: ['event-card', getSafeEventType(evt.type)]
            });

            const header = DOMUtils.create('div', { classes: 'event-card-header' });
            header.appendChild(DOMUtils.create('span', {
                classes: 'event-card-title',
                text: evt.title
            }));
            header.appendChild(DOMUtils.create('span', {
                classes: 'event-card-type',
                text: formatEventType(evt.type)
            }));
            card.appendChild(header);

            const details = DOMUtils.create('div', { classes: 'event-card-details' });
            details.appendChild(createEventDetail('calendar', formatDate(evt.date)));
            details.appendChild(createEventDetail('clock', `${formatTime(evt.time)} (${evt.duration} min)`));
            if (evt.audience) {
                details.appendChild(createEventDetail('users', evt.audience));
            }
            if (toolName) {
                details.appendChild(createEventDetail('tools', toolName));
            }
            details.appendChild(createEventDetail('user', evt.owner));
            card.appendChild(details);

            container.appendChild(card);
        });
    }

    /**
     * Get events filtered by current selection
     */
    function getFilteredEvents() {
        let events = getUpcomingEvents(20);
        if (currentFilter !== 'all') {
            events = events.filter(evt => evt.type === currentFilter);
        }
        return events;
    }

    /**
     * Format event type for display
     */
    function formatEventType(type) {
        const labels = {
            'product-demo': 'Product Demo',
            'webinar': 'Webinar',
            'training': 'Training',
            'hands-on': 'Hands-on',
            'conference': 'Conference',
            'campaign': 'Campaign'
        };
        return labels[type] || type;
    }

    /**
     * Format date short (for timeline)
     */
    function formatDateShort(dateStr) {
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    }

    return { init, renderTimeline, renderEventCards };
})();