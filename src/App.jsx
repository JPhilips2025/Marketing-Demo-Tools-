<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'none'; object-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'self'; frame-src 'none'; upgrade-insecure-requests">
    <meta name="referrer" content="no-referrer">
    <title>Coronary Education Marketing Calendar & Demo Tool Tracker</title>
    <link rel="stylesheet" href="css/styles.css">
    <link rel="stylesheet" href="css/icons.css">
</head>
<body>
    <!-- Header -->
    <header class="header">
        <div class="header-left">
            <div class="logo">
                <i class="fas fa-heartbeat"></i>
                <span>Coronary Education Marketing</span>
            </div>
        </div>
        <div class="header-center">
            <nav class="nav-tabs">
                <button class="nav-tab active" data-view="calendar">
                    <i class="fas fa-calendar-alt"></i> Marketing Calendar
                </button>
                <button class="nav-tab" data-view="dashboard">
                    <i class="fas fa-chart-bar"></i> Demo Tool Dashboard
                </button>
                <button class="nav-tab" data-view="schedule">
                    <i class="fas fa-clock"></i> Demo Schedule
                </button>
            </nav>
        </div>
        <div class="header-right">
            <a href="https://share.philips.com/:f:/r/sites/CoronaryEducationMarketingCalendar/Shared%20Documents/General?csf=1&web=1&e=EpZocS"
               target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" class="btn btn-sharepoint">
                <i class="fas fa-external-link-alt"></i> SharePoint Source
            </a>
        </div>
    </header>

    <!-- Main Content -->
    <main class="main-content">
        <!-- Calendar View -->
        <section id="view-calendar" class="view active">
            <div class="view-header">
                <h2>Marketing Calendar</h2>
                <div class="calendar-controls">
                    <button id="btn-prev-month" class="btn btn-icon"><i class="fas fa-chevron-left"></i></button>
                    <span id="current-month-label" class="month-label">July 2026</span>
                    <button id="btn-next-month" class="btn btn-icon"><i class="fas fa-chevron-right"></i></button>
                    <button id="btn-today" class="btn btn-sm">Today</button>
                    <div class="view-toggle">
                        <button class="btn btn-sm active" data-cal-view="month">Month</button>
                        <button class="btn btn-sm" data-cal-view="week">Week</button>
                    </div>
                </div>
            </div>
            <div class="calendar-legend">
                <span class="legend-item"><span class="legend-dot campaign"></span> Campaign</span>
                <span class="legend-item"><span class="legend-dot demo"></span> Product Demo</span>
                <span class="legend-item"><span class="legend-dot webinar"></span> Webinar</span>
                <span class="legend-item"><span class="legend-dot training"></span> Training</span>
                <span class="legend-item"><span class="legend-dot conference"></span> Conference</span>
            </div>
            <div id="calendar-grid" class="calendar-grid">
                <!-- Calendar rendered by JS -->
            </div>
        </section>

        <!-- Dashboard View -->
        <section id="view-dashboard" class="view">
            <div class="view-header">
                <h2>Demo Tool Tracking Dashboard</h2>
                <div class="dashboard-controls">
                    <select id="dashboard-period" class="select-control">
                        <option value="month">This Month</option>
                        <option value="quarter">This Quarter</option>
                        <option value="year">This Year</option>
                    </select>
                    <button id="btn-refresh-data" class="btn btn-sm"><i class="fas fa-sync-alt"></i> Refresh</button>
                </div>
            </div>

            <!-- KPI Cards -->
            <div class="kpi-grid">
                <div class="kpi-card">
                    <div class="kpi-icon"><i class="fas fa-tools"></i></div>
                    <div class="kpi-content">
                        <span class="kpi-value" id="kpi-active-tools">12</span>
                        <span class="kpi-label">Active Demo Tools</span>
                    </div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon"><i class="fas fa-calendar-check"></i></div>
                    <div class="kpi-content">
                        <span class="kpi-value" id="kpi-scheduled-demos">24</span>
                        <span class="kpi-label">Scheduled Demos</span>
                    </div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon"><i class="fas fa-check-circle"></i></div>
                    <div class="kpi-content">
                        <span class="kpi-value" id="kpi-completed-demos">18</span>
                        <span class="kpi-label">Completed This Month</span>
                    </div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon"><i class="fas fa-percentage"></i></div>
                    <div class="kpi-content">
                        <span class="kpi-value" id="kpi-conversion-rate">67%</span>
                        <span class="kpi-label">Demo-to-Lead Rate</span>
                    </div>
                </div>
            </div>

            <!-- Charts Row -->
            <div class="charts-grid">
                <div class="chart-card">
                    <h3>Tool Usage Frequency</h3>
                    <div class="chart-container" id="chart-tool-usage">
                        <!-- Bar chart rendered by JS -->
                    </div>
                </div>
                <div class="chart-card">
                    <h3>Demo Activity Trend</h3>
                    <div class="chart-container" id="chart-demo-trend">
                        <!-- Line chart rendered by JS -->
                    </div>
                </div>
            </div>

            <!-- Tool Inventory Table -->
            <div class="table-card">
                <div class="table-header">
                    <h3>Demo Tools Inventory</h3>
                    <div class="table-actions">
                        <input type="text" id="tool-search" placeholder="Search tools..." class="input-search">
                        <button id="btn-add-tool" class="btn btn-primary btn-sm"><i class="fas fa-plus"></i> Add Tool</button>
                    </div>
                </div>
                <div class="table-wrapper">
                    <table id="tools-table" class="data-table">
                        <thead>
                            <tr>
                                <th>Tool Name</th>
                                <th>Category</th>
                                <th>Status</th>
                                <th>Usage (Month)</th>
                                <th>Last Used</th>
                                <th>Assigned Team</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="tools-table-body">
                            <!-- Populated by JS -->
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <!-- Schedule View -->
        <section id="view-schedule" class="view">
            <div class="view-header">
                <h2>Upcoming Demo Schedule</h2>
                <div class="schedule-controls">
                    <select id="schedule-filter" class="select-control">
                        <option value="all">All Types</option>
                        <option value="product-demo">Product Demo</option>
                        <option value="webinar">Webinar</option>
                        <option value="training">Training Session</option>
                        <option value="hands-on">Hands-on Workshop</option>
                    </select>
                    <button id="btn-add-event" class="btn btn-primary btn-sm"><i class="fas fa-plus"></i> Schedule Demo</button>
                </div>
            </div>

            <!-- Timeline View -->
            <div class="schedule-timeline" id="schedule-timeline">
                <!-- Populated by JS -->
            </div>

            <!-- Upcoming Events List -->
            <div class="events-list" id="events-list">
                <!-- Populated by JS -->
            </div>
        </section>
    </main>

    <!-- Modal for Adding/Editing Events -->
    <div id="modal-overlay" class="modal-overlay hidden">
        <div class="modal">
            <div class="modal-header">
                <h3 id="modal-title">Add New Event</h3>
                <button class="btn-close" id="btn-modal-close"><i class="fas fa-times"></i></button>
            </div>
            <div class="modal-body">
                <form id="event-form">
                    <div class="form-group">
                        <label for="event-title">Event Title</label>
                        <input type="text" id="event-title" required maxlength="120" autocomplete="off" placeholder="e.g., iFR Demo - Regional Hospital">
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="event-date">Date</label>
                            <input type="date" id="event-date" required>
                        </div>
                        <div class="form-group">
                            <label for="event-time">Time</label>
                            <input type="time" id="event-time" required>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="event-type">Event Type</label>
                            <select id="event-type" required>
                                <option value="">Select type...</option>
                                <option value="product-demo">Product Demo</option>
                                <option value="webinar">Webinar</option>
                                <option value="training">Training Session</option>
                                <option value="hands-on">Hands-on Workshop</option>
                                <option value="conference">Conference</option>
                                <option value="campaign">Campaign Launch</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="event-tool">Demo Tool</label>
                            <select id="event-tool">
                                <option value="">Select tool...</option>
                                <option value="ifr-demo">iFR Demo System</option>
                                <option value="ivus-sim">IVUS Simulator</option>
                                <option value="azurion-demo">Azurion Demo Suite</option>
                                <option value="stellarex-kit">Stellarex Demo Kit</option>
                                <option value="heartmodel">HeartModel A.I.</option>
                                <option value="incisive-ct">Incisive CT Demo</option>
                                <option value="epiq-echo">EPIQ Echo Demo</option>
                                <option value="philips-hue">Philips Hue Cath Lab</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="event-audience">Target Audience</label>
                        <input type="text" id="event-audience" maxlength="140" autocomplete="off" placeholder="e.g., Interventional Cardiologists, Cath Lab Staff">
                    </div>
                    <div class="form-group">
                        <label for="event-owner">Event Owner</label>
                        <input type="text" id="event-owner" maxlength="80" autocomplete="off" placeholder="e.g., John Smith">
                    </div>
                    <div class="form-group">
                        <label for="event-notes">Notes</label>
                        <textarea id="event-notes" rows="3" maxlength="500" placeholder="Additional details..."></textarea>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" id="btn-cancel">Cancel</button>
                        <button type="submit" class="btn btn-primary">Save Event</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- Toast Notification -->
    <div id="toast" class="toast hidden">
        <span id="toast-message"></span>
    </div>

    <script src="js/data.js"></script>
    <script src="js/calendar.js"></script>
    <script src="js/dashboard.js"></script>
    <script src="js/schedule.js"></script>
    <script src="js/app.js"></script>
</body>
</html>
