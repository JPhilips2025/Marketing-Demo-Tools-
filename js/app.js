/**
 * App Module - Main Application Controller
 *
 * Purpose: Initializes all modules, handles view switching, and manages
 * the modal for adding new events. Coordinates between Calendar, Dashboard,
 * and Schedule modules.
 */

(function() {
    'use strict';

    // ============================================================
    // Application Initialization
    // ============================================================

    document.addEventListener('DOMContentLoaded', () => {
        initNavigation();
        initModal();

        // Initialize all modules
        CalendarModule.init();
        DashboardModule.init();
        ScheduleModule.init();
    });

    // ============================================================
    // View Navigation
    // ============================================================

    function initNavigation() {
        const tabs = document.querySelectorAll('.nav-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const viewName = tab.dataset.view;

                // Update tab active state
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                // Show the selected view
                document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
                document.getElementById(`view-${viewName}`).classList.add('active');
            });
        });
    }

    // ============================================================
    // Modal Management
    // ============================================================

    function initModal() {
        const overlay = document.getElementById('modal-overlay');
        const closeBtn = document.getElementById('btn-modal-close');
        const cancelBtn = document.getElementById('btn-cancel');
        const form = document.getElementById('event-form');
        const addEventBtn = document.getElementById('btn-add-event');
        const addToolBtn = document.getElementById('btn-add-tool');

        // Open modal
        if (addEventBtn) {
            addEventBtn.addEventListener('click', () => {
                document.getElementById('modal-title').textContent = 'Schedule New Demo / Event';
                overlay.classList.remove('hidden');
            });
        }

        if (addToolBtn) {
            addToolBtn.addEventListener('click', () => {
                document.getElementById('modal-title').textContent = 'Add New Demo Tool';
                overlay.classList.remove('hidden');
            });
        }

        // Close modal
        function closeModal() {
            overlay.classList.add('hidden');
            form.reset();
        }

        closeBtn.addEventListener('click', closeModal);
        cancelBtn.addEventListener('click', closeModal);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal();
        });

        // Handle Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !overlay.classList.contains('hidden')) {
                closeModal();
            }
        });

        // Form submission
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            handleFormSubmit();
            closeModal();
        });
    }

    function getFormValue(id, maxLength) {
        const value = document.getElementById(id).value.trim();
        return value.slice(0, maxLength);
    }
    /**
     * Handle new event form submission
     */
    function handleFormSubmit() {
        const title = getFormValue('event-title', 120);
        const date = document.getElementById('event-date').value;
        const time = document.getElementById('event-time').value;
        const type = document.getElementById('event-type').value;
        const tool = document.getElementById('event-tool').value;
        const audience = getFormValue('event-audience', 140);
        const owner = getFormValue('event-owner', 80);
        const notes = getFormValue('event-notes', 500);

        if (!title || !date || !time || !type) {
            showToast('Please complete all required fields');
            return;
        }

        // Create new event
        const newEvent = {
            id: 'evt-' + Date.now(),
            title: title,
            date: date,
            time: time,
            duration: 60,
            type: type,
            tool: tool,
            audience: audience,
            owner: owner,
            notes: notes,
            status: 'confirmed'
        };

        // Add to events array
        CALENDAR_EVENTS.push(newEvent);

        // Refresh all views
        CalendarModule.render();
        ScheduleModule.renderTimeline();
        ScheduleModule.renderEventCards();

        showToast(`Event "${title}" added successfully`);
    }

    /**
     * Show toast notification
     */
    function showToast(message) {
        const toast = document.getElementById('toast');
        const toastMsg = document.getElementById('toast-message');
        toastMsg.textContent = message;
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 3000);
    }

})();
