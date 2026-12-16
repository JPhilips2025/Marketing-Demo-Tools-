/**
 * Data Module - Coronary Education Marketing Calendar & Demo Tool Dashboard
 *
 * Purpose: Central data store for demo tools, calendar events, and configuration.
 * This module provides sample data representative of the Coronary Education Marketing
 * Calendar SharePoint source. In production, this would be replaced with API calls
 * to SharePoint or a data backend.
 *
 * Data Source Reference:
 * https://share.philips.com/:f:/r/sites/CoronaryEducationMarketingCalendar/Shared%20Documents/General
 */

const DATA_SOURCE_URL = 'https://share.philips.com/:f:/r/sites/CoronaryEducationMarketingCalendar/Shared%20Documents/General?csf=1&web=1&e=EpZocS';

// ============================================================
// DOM utility helpers for safe rendering
// ============================================================
const EVENT_TYPE_CLASSES = new Set(['campaign', 'product-demo', 'webinar', 'training', 'conference', 'hands-on']);
const TOOL_STATUS_CLASSES = new Set(['active', 'in-testing', 'deprecated', 'archived']);

const DOMUtils = (function() {
    function clear(node) {
        node.replaceChildren();
    }

    function create(tagName, options = {}) {
        const node = document.createElement(tagName);
        const classes = options.classes || [];
        const classList = Array.isArray(classes) ? classes : String(classes).split(' ');

        classList.filter(Boolean).forEach(className => node.classList.add(className));

        if (options.text !== undefined && options.text !== null) {
            node.textContent = String(options.text);
        }

        if (options.title !== undefined && options.title !== null) {
            node.setAttribute('title', String(options.title));
        }

        if (options.attrs) {
            Object.entries(options.attrs).forEach(([name, value]) => {
                if (value !== undefined && value !== null) {
                    node.setAttribute(name, String(value));
                }
            });
        }

        return node;
    }

    function icon(name) {
        return create('span', {
            classes: ['fas', `fa-${name}`],
            attrs: { 'aria-hidden': 'true' }
        });
    }

    function appendText(parent, text) {
        parent.appendChild(document.createTextNode(String(text)));
    }

    function safeToken(value, allowedValues, fallback) {
        return allowedValues.has(value) ? value : fallback;
    }

    return { clear, create, icon, appendText, safeToken };
})();

function getSafeEventType(type) {
    return DOMUtils.safeToken(type, EVENT_TYPE_CLASSES, 'product-demo');
}

function getSafeToolStatus(status) {
    return DOMUtils.safeToken(status, TOOL_STATUS_CLASSES, 'archived');
}

// ============================================================
// Demo Tools Inventory
// ============================================================
const DEMO_TOOLS = [
    {
        id: 'ifr-demo',
        name: 'iFR (Instant Wave-Free Ratio) Demo',
        category: 'Hemodynamic Assessment',
        status: 'active',
        usageThisMonth: 14,
        lastUsed: '2026-07-07',
        assignedTeam: 'Coronary Interventions',
        description: 'Interactive demo showing iFR wire-free ratio measurement for coronary physiology assessment'
    },
    {
        id: 'ivus-sim',
        name: 'IVUS Imaging Simulator',
        category: 'Intravascular Imaging',
        status: 'active',
        usageThisMonth: 11,
        lastUsed: '2026-07-08',
        assignedTeam: 'Imaging Solutions',
        description: 'Virtual IVUS catheter simulation for plaque characterization and vessel assessment training'
    },
    {
        id: 'azurion-demo',
        name: 'Azurion Platform Demo Suite',
        category: 'Cath Lab Systems',
        status: 'active',
        usageThisMonth: 18,
        lastUsed: '2026-07-09',
        assignedTeam: 'Image Guided Therapy',
        description: 'Full Azurion interventional platform demonstration including FlexVision and ClarityIQ'
    },
    {
        id: 'stellarex-kit',
        name: 'Stellarex DCB Demo Kit',
        category: 'Drug-Coated Balloons',
        status: 'active',
        usageThisMonth: 8,
        lastUsed: '2026-07-05',
        assignedTeam: 'Peripheral Interventions',
        description: 'Hands-on demo kit for Stellarex drug-coated balloon EnduraCoat technology'
    },
    {
        id: 'heartmodel',
        name: 'HeartModel A.I. Demo',
        category: 'AI / Clinical Decision Support',
        status: 'active',
        usageThisMonth: 6,
        lastUsed: '2026-07-03',
        assignedTeam: 'Ultrasound Cardiology',
        description: 'AI-based automated cardiac chamber quantification demonstration'
    },
    {
        id: 'incisive-ct',
        name: 'Incisive CT Cardiac Demo',
        category: 'CT Imaging',
        status: 'active',
        usageThisMonth: 5,
        lastUsed: '2026-07-02',
        assignedTeam: 'CT & AMI',
        description: 'Cardiac CT demonstration with spectral imaging and AI-Rad Companion'
    },
    {
        id: 'epiq-echo',
        name: 'EPIQ CVx Cardiac Echo Demo',
        category: 'Echocardiography',
        status: 'active',
        usageThisMonth: 9,
        lastUsed: '2026-07-06',
        assignedTeam: 'Ultrasound Cardiology',
        description: 'Premium cardiac echo system demonstration with TrueVue and Dynamic HeartModel'
    },
    {
        id: 'smartct-ffr',
        name: 'SmartCT FFR Demo',
        category: 'CT-derived FFR',
        status: 'in-testing',
        usageThisMonth: 3,
        lastUsed: '2026-06-28',
        assignedTeam: 'Coronary Interventions',
        description: 'CT-derived fractional flow reserve computational demo'
    },
    {
        id: 'coronary-suite',
        name: 'Coronary Suite VR Experience',
        category: 'Virtual Reality',
        status: 'in-testing',
        usageThisMonth: 4,
        lastUsed: '2026-07-01',
        assignedTeam: 'Marketing Innovation',
        description: 'VR-based immersive experience of the cath lab and coronary intervention workflow'
    },
    {
        id: 'pci-simulator',
        name: 'PCI Procedure Simulator',
        category: 'Simulation Training',
        status: 'active',
        usageThisMonth: 7,
        lastUsed: '2026-07-04',
        assignedTeam: 'Education & Training',
        description: 'High-fidelity PCI procedural simulator for guide catheter, wire, and stent deployment'
    },
    {
        id: 'stentboost-demo',
        name: 'StentBoost Live Demo',
        category: 'Stent Visualization',
        status: 'active',
        usageThisMonth: 10,
        lastUsed: '2026-07-07',
        assignedTeam: 'Image Guided Therapy',
        description: 'Real-time stent enhancement imaging during PCI procedures'
    },
    {
        id: 'old-angio-demo',
        name: 'Legacy Angiography Demo',
        category: 'Cath Lab Systems',
        status: 'deprecated',
        usageThisMonth: 0,
        lastUsed: '2026-03-15',
        assignedTeam: 'Image Guided Therapy',
        description: 'Previous generation angiography platform demo - replaced by Azurion'
    }
];

// ============================================================
// Calendar Events
// ============================================================
const CALENDAR_EVENTS = [
    // July 2026
    {
        id: 'evt-001',
        title: 'iFR Clinical Education Webinar',
        date: '2026-07-10',
        time: '14:00',
        duration: 60,
        type: 'webinar',
        tool: 'ifr-demo',
        audience: 'Interventional Cardiologists',
        owner: 'Dr. Sarah Mitchell',
        notes: 'Monthly iFR physiology webinar series - Episode 7: Complex Lesion Assessment',
        status: 'confirmed'
    },
    {
        id: 'evt-002',
        title: 'Azurion Platform Demo - AMC Hospital',
        date: '2026-07-11',
        time: '09:00',
        duration: 180,
        type: 'product-demo',
        tool: 'azurion-demo',
        audience: 'Cath Lab Directors, Hospital IT',
        owner: 'Mark van der Berg',
        notes: 'Full platform demonstration including FlexVision, ClarityIQ, and integration capabilities',
        status: 'confirmed'
    },
    {
        id: 'evt-003',
        title: 'IVUS Training Workshop - Region North',
        date: '2026-07-14',
        time: '08:30',
        duration: 240,
        type: 'training',
        tool: 'ivus-sim',
        audience: 'Fellows, Cath Lab Technicians',
        owner: 'Dr. James Chen',
        notes: 'Hands-on IVUS interpretation and acquisition technique workshop',
        status: 'confirmed'
    },
    {
        id: 'evt-004',
        title: 'Stellarex DCB Lunch & Learn',
        date: '2026-07-15',
        time: '12:00',
        duration: 60,
        type: 'product-demo',
        tool: 'stellarex-kit',
        audience: 'Interventional Radiologists',
        owner: 'Lisa Thompson',
        notes: 'EnduraCoat technology overview and clinical evidence review',
        status: 'confirmed'
    },
    {
        id: 'evt-005',
        title: 'Coronary Education Campaign Launch',
        date: '2026-07-16',
        time: '10:00',
        duration: 120,
        type: 'campaign',
        tool: '',
        audience: 'Internal Marketing Team',
        owner: 'Regional Marketing Lead',
        notes: 'Q3 coronary education campaign kickoff - multi-channel strategy review',
        status: 'confirmed'
    },
    {
        id: 'evt-006',
        title: 'HeartModel AI Demo - University Hospital',
        date: '2026-07-17',
        time: '14:00',
        duration: 90,
        type: 'product-demo',
        tool: 'heartmodel',
        audience: 'Echocardiography Department',
        owner: 'Dr. Anna Kowalski',
        notes: 'AI-based cardiac quantification workflow demonstration',
        status: 'confirmed'
    },
    {
        id: 'evt-007',
        title: 'EuroPCR Satellite Symposium Prep',
        date: '2026-07-18',
        time: '09:00',
        duration: 180,
        type: 'conference',
        tool: '',
        audience: 'Marketing & Medical Affairs',
        owner: 'Conference Planning Team',
        notes: 'Preparation meeting for EuroPCR satellite symposium on coronary physiology',
        status: 'confirmed'
    },
    {
        id: 'evt-008',
        title: 'PCI Simulator Training - New Hires',
        date: '2026-07-21',
        time: '09:00',
        duration: 360,
        type: 'training',
        tool: 'pci-simulator',
        audience: 'New Clinical Specialists',
        owner: 'Education & Training Team',
        notes: 'Full-day PCI simulation training for new clinical application specialists',
        status: 'confirmed'
    },
    {
        id: 'evt-009',
        title: 'StentBoost Live Case Webinar',
        date: '2026-07-22',
        time: '16:00',
        duration: 90,
        type: 'webinar',
        tool: 'stentboost-demo',
        audience: 'Interventional Cardiologists, Fellows',
        owner: 'Dr. Michael Torres',
        notes: 'Live case transmission demonstrating StentBoost optimization during complex PCI',
        status: 'confirmed'
    },
    {
        id: 'evt-010',
        title: 'Coronary VR Experience - Sales Team Demo',
        date: '2026-07-23',
        time: '13:00',
        duration: 120,
        type: 'hands-on',
        tool: 'coronary-suite',
        audience: 'Sales Representatives',
        owner: 'Innovation Lab',
        notes: 'Internal demo of new VR cath lab experience for sales enablement',
        status: 'tentative'
    },
    {
        id: 'evt-011',
        title: 'FFR/iFR Decision-Making Masterclass',
        date: '2026-07-24',
        time: '18:00',
        duration: 90,
        type: 'webinar',
        tool: 'ifr-demo',
        audience: 'Interventional Cardiologists',
        owner: 'Dr. Sarah Mitchell',
        notes: 'Advanced physiology masterclass: when to use iFR vs FFR in clinical practice',
        status: 'confirmed'
    },
    {
        id: 'evt-012',
        title: 'Incisive CT Cardiac Imaging Workshop',
        date: '2026-07-25',
        time: '08:00',
        duration: 480,
        type: 'training',
        tool: 'incisive-ct',
        audience: 'Cardiac Radiologists, CT Technologists',
        owner: 'CT Clinical Team',
        notes: 'Full-day cardiac CT protocol optimization and AI-Rad Companion training',
        status: 'confirmed'
    },
    {
        id: 'evt-013',
        title: 'EPIQ CVx Echo Demo - Private Cardiology',
        date: '2026-07-28',
        time: '10:00',
        duration: 120,
        type: 'product-demo',
        tool: 'epiq-echo',
        audience: 'Private Practice Cardiologists',
        owner: 'Ultrasound Sales Team',
        notes: 'Premium echo platform demonstration with focus on strain imaging and TrueVue',
        status: 'confirmed'
    },
    {
        id: 'evt-014',
        title: 'SmartCT FFR Beta Testing Feedback',
        date: '2026-07-29',
        time: '15:00',
        duration: 60,
        type: 'hands-on',
        tool: 'smartct-ffr',
        audience: 'Beta Test Sites',
        owner: 'Product Development',
        notes: 'Feedback session with beta testing sites on SmartCT FFR workflow',
        status: 'tentative'
    },
    {
        id: 'evt-015',
        title: 'Monthly Marketing Review - Coronary',
        date: '2026-07-30',
        time: '09:00',
        duration: 60,
        type: 'campaign',
        tool: '',
        audience: 'Marketing Leadership',
        owner: 'VP Marketing Coronary',
        notes: 'Monthly review of campaign performance, demo metrics, and Q3 planning',
        status: 'confirmed'
    },
    // August 2026 (partial)
    {
        id: 'evt-016',
        title: 'Azurion 2.0 Launch Event',
        date: '2026-08-05',
        time: '10:00',
        duration: 240,
        type: 'campaign',
        tool: 'azurion-demo',
        audience: 'Key Opinion Leaders, Press',
        owner: 'Global Marketing',
        notes: 'Major product launch event for Azurion platform update with new AI features',
        status: 'confirmed'
    },
    {
        id: 'evt-017',
        title: 'Coronary Physiology Workshop - ESC Prep',
        date: '2026-08-12',
        time: '09:00',
        duration: 360,
        type: 'training',
        tool: 'ifr-demo',
        audience: 'Speaker Faculty',
        owner: 'Medical Education',
        notes: 'ESC preparation workshop for coronary physiology faculty speakers',
        status: 'confirmed'
    },
    {
        id: 'evt-018',
        title: 'TCT Conference Booth Planning',
        date: '2026-08-20',
        time: '14:00',
        duration: 120,
        type: 'conference',
        tool: '',
        audience: 'Conference & Events Team',
        owner: 'Events Manager',
        notes: 'TCT booth layout and demo station planning meeting',
        status: 'confirmed'
    },
    // June 2026 (past events)
    {
        id: 'evt-019',
        title: 'iFR Webinar Series - Episode 6',
        date: '2026-06-12',
        time: '14:00',
        duration: 60,
        type: 'webinar',
        tool: 'ifr-demo',
        audience: 'Interventional Cardiologists',
        owner: 'Dr. Sarah Mitchell',
        notes: 'Episode 6: Tandem Lesion Assessment with iFR Co-Registration',
        status: 'completed'
    },
    {
        id: 'evt-020',
        title: 'EuroPCR 2026 - Philips Booth',
        date: '2026-06-17',
        time: '08:00',
        duration: 600,
        type: 'conference',
        tool: 'azurion-demo',
        audience: 'Interventional Cardiology Community',
        owner: 'Conference Team',
        notes: 'EuroPCR main congress - Philips booth with live demos and presentations',
        status: 'completed'
    }
];

// 2026 events imported from the Education & Events Calendar. Operational shipping
// details, personal contacts, and tracking numbers are deliberately not included.
CALENDAR_EVENTS.unshift(
    { id: 'sp-2026-arch-hawaii', title: 'ARCH Hawaii', date: '2026-01-12', time: '09:00', duration: 480, type: 'conference', tool: 'ivus-sim', audience: 'ARCH program attendees', owner: 'Events Team', notes: '15 tablets, 1 SyncVision system, pop-up banners and tablecloths allocated.', status: 'completed' },
    { id: 'sp-2026-pit-pv-ivus', title: 'PIT Fellows – PV IVUS Workshop', date: '2026-02-19', time: '09:00', duration: 480, type: 'training', tool: 'ivus-sim', audience: 'PIT fellows', owner: 'Education & Training Team', notes: '10 tablets scheduled for the workshop.', status: 'completed' },
    { id: 'sp-2026-pit-pci-ny', title: 'PIT Fellows – PCI Planning, New York', date: '2026-02-24', time: '09:00', duration: 480, type: 'training', tool: 'pci-simulator', audience: 'PIT fellows', owner: 'Education & Training Team', notes: 'Tablets, 5 SyncVision systems, 2 VR units, pop-ups and tablecloths allocated.', status: 'completed' },
    { id: 'sp-2026-cv-ivus-workshop', title: 'CV IVUS Workshop', date: '2026-02-28', time: '09:00', duration: 480, type: 'training', tool: 'ivus-sim', audience: 'CV workshop attendees', owner: 'Education & Training Team', notes: '30 tablets scheduled for onsite use.', status: 'completed' },
    { id: 'sp-2026-pit-pci-scottsdale', title: 'PIT PCI Planning Excellence – Scottsdale', date: '2026-03-12', time: '09:00', duration: 480, type: 'training', tool: 'pci-simulator', audience: 'PIT program attendees', owner: 'Education & Training Team', notes: 'PCI planning education program.', status: 'completed' },
    { id: 'sp-2026-acc', title: 'ACC 2026', date: '2026-03-28', time: '09:00', duration: 480, type: 'conference', tool: 'azurion-demo', audience: 'ACC attendees', owner: 'Conference Team', notes: 'Conference demo presence.', status: 'completed' },
    { id: 'sp-2026-arch-symposium', title: 'ARCH Symposium', date: '2026-04-07', time: '09:00', duration: 480, type: 'conference', tool: 'ivus-sim', audience: 'ARCH symposium attendees', owner: 'Events Team', notes: 'Tablets, 5 SyncVision systems and marketing materials allocated.', status: 'completed' },
    { id: 'sp-2026-dallas-nsm', title: 'Dallas NSM', date: '2026-04-14', time: '09:00', duration: 480, type: 'conference', tool: 'azurion-demo', audience: 'NSM attendees', owner: 'Events Team', notes: 'National sales meeting.', status: 'completed' },
    { id: 'sp-2026-pnec', title: 'PNEC – Seattle', date: '2026-04-21', time: '09:00', duration: 480, type: 'conference', tool: 'azurion-demo', audience: 'PNEC attendees', owner: 'Events Team', notes: 'Education and events calendar entry.', status: 'completed' },
    { id: 'sp-2026-pit-graduation', title: 'PIT Graduation Program', date: '2026-04-28', time: '09:00', duration: 480, type: 'training', tool: 'pci-simulator', audience: 'PIT graduates', owner: 'Education & Training Team', notes: 'All tablets, SyncVision systems, pop-ups and tablecloths allocated.', status: 'completed' },
    { id: 'sp-2026-crf-pit', title: 'CRF (PIT)', date: '2026-05-12', time: '09:00', duration: 480, type: 'conference', tool: 'ivus-sim', audience: 'CRF program attendees', owner: 'Events Team', notes: '20 tablets and all SyncVision systems allocated.', status: 'completed' },
    { id: 'sp-2026-ncvh-pit', title: 'NCVH (PIT)', date: '2026-05-22', time: '09:00', duration: 480, type: 'conference', tool: 'ivus-sim', audience: 'NCVH attendees', owner: 'Events Team', notes: '20 tablets and pop-up banners allocated.', status: 'completed' },
    { id: 'sp-2026-baystate-pit', title: 'Baystate (PIT)', date: '2026-05-29', time: '09:00', duration: 480, type: 'training', tool: 'ivus-sim', audience: 'Baystate program attendees', owner: 'Education & Training Team', notes: '20 tablets and pop-up banners allocated.', status: 'completed' },
    { id: 'sp-2026-hypervue', title: 'HyperVue Training', date: '2026-07-13', time: '09:00', duration: 480, type: 'training', tool: 'azurion-demo', audience: 'HyperVue training attendees', owner: 'Education & Training Team', notes: 'Education and events calendar entry.', status: 'completed' },
    { id: 'sp-2026-cict', title: 'CICT 2026', date: '2026-07-20', time: '09:00', duration: 480, type: 'conference', tool: 'azurion-demo', audience: 'CICT attendees', owner: 'Conference Team', notes: '2 tablets and 2 laptops allocated for the Philips booth.', status: 'completed' },
    { id: 'sp-2026-pit-pci-west', title: 'PIT PCI Planning Excellence – West', date: '2026-08-13', time: '09:00', duration: 480, type: 'training', tool: 'pci-simulator', audience: 'PIT program attendees', owner: 'Education & Training Team', notes: 'All tablets, laptops and banners allocated.', status: 'confirmed' },
    { id: 'sp-2026-pit-i360', title: 'PIT Intervention360', date: '2026-08-20', time: '09:00', duration: 480, type: 'hands-on', tool: 'coronary-suite', audience: 'PIT program attendees', owner: 'Education & Training Team', notes: 'All tablets, laptops and banners allocated.', status: 'confirmed' },
    { id: 'sp-2026-ir-iep', title: 'Interventional Radiology IEP Conference', date: '2026-08-25', time: '09:00', duration: 480, type: 'conference', tool: 'azurion-demo', audience: 'IR IEP conference attendees', owner: 'Conference Team', notes: 'Tablets, remaining laptops and banners allocated.', status: 'confirmed' },
    { id: 'sp-2026-detroit-bootcamp', title: 'Detroit Bootcamp', date: '2026-08-26', time: '09:00', duration: 480, type: 'hands-on', tool: 'pci-simulator', audience: 'Detroit Bootcamp attendees', owner: 'Education & Training Team', notes: '12 CV tablets, 5 laptops, 1 PIT banner and 1 tablecloth allocated.', status: 'confirmed' },
    { id: 'sp-2026-dallas-pci', title: 'Dallas PCI', date: '2026-09-10', time: '09:00', duration: 480, type: 'conference', tool: 'pci-simulator', audience: 'Dallas PCI attendees', owner: 'Shaun Simmons / Doreen Paquette', notes: 'All tablets (arrive 9/10) and all SyncVision laptops. Venue: The Renaissance Dallas at Plano Legacy West Hotel, 6007 Legacy Drive, Plano, TX 75024. Attn: Shaun Simmons/Doreen Paquette – Dallas PCI; Philips.', status: 'confirmed' },
    { id: 'sp-2026-pit-ivus-miami', title: 'PIT IVUS Bootcamp – Miami', date: '2026-09-17', time: '09:00', duration: 480, type: 'hands-on', tool: 'ivus-sim', audience: 'PIT Bootcamp attendees', owner: 'Education & Training Team', notes: 'All tablets allocated; equipment transitions to NYEVS after the event.', status: 'confirmed' },
    { id: 'sp-2026-nyevs', title: 'NYEVS', date: '2026-09-21', time: '09:00', duration: 480, type: 'conference', tool: 'ivus-sim', audience: 'NYEVS attendees', owner: 'Conference Team', notes: '20 tablets scheduled from the Miami program.', status: 'confirmed' },
    { id: 'sp-2026-i360-houston', title: 'PIT Intervention360 – Houston', date: '2026-10-08', time: '09:00', duration: 480, type: 'hands-on', tool: 'coronary-suite', audience: 'PIT program attendees', owner: 'Education & Training Team', notes: '20 tablets and all laptops allocated.', status: 'confirmed' },
    { id: 'sp-2026-tct', title: 'TCT', date: '2026-10-31', time: '09:00', duration: 480, type: 'conference', tool: 'azurion-demo', audience: 'TCT attendees', owner: 'Conference Team', notes: 'Conference demo presence.', status: 'confirmed' },
    { id: 'sp-2026-arch-elite', title: 'ARCH ELITE', date: '2026-11-19', time: '09:00', duration: 480, type: 'conference', tool: 'ivus-sim', audience: 'ARCH ELITE attendees', owner: 'Events Team', notes: '20 tablets and all laptops allocated.', status: 'confirmed' },
    { id: 'sp-2026-scai-fall-fellows', title: 'SCAI Fall Fellows', date: '2026-12-08', time: '09:00', duration: 480, type: 'conference', tool: 'ivus-sim', audience: 'SCAI Fall Fellows attendees', owner: 'Conference Team', notes: '20 tablets and all laptops allocated.', status: 'confirmed' }
);

// ============================================================
// Demo Activity Trend Data (monthly)
// ============================================================
const DEMO_TREND_DATA = [
    { month: 'Jan', scheduled: 15, completed: 12 },
    { month: 'Feb', scheduled: 18, completed: 16 },
    { month: 'Mar', scheduled: 22, completed: 19 },
    { month: 'Apr', scheduled: 20, completed: 17 },
    { month: 'May', scheduled: 25, completed: 22 },
    { month: 'Jun', scheduled: 28, completed: 24 },
    { month: 'Jul', scheduled: 24, completed: 18 }
];

// ============================================================
// Utility Functions
// ============================================================

/**
 * Get events for a specific date
 * @param {string} dateStr - Date in YYYY-MM-DD format
 * @returns {Array} Events on that date
 */
function getEventsForDate(dateStr) {
    return CALENDAR_EVENTS.filter(evt => evt.date === dateStr);
}

/**
 * Get events for a specific month
 * @param {number} year
 * @param {number} month - 0-indexed
 * @returns {Array} Events in that month
 */
function getEventsForMonth(year, month) {
    const monthStr = String(month + 1).padStart(2, '0');
    const prefix = `${year}-${monthStr}`;
    return CALENDAR_EVENTS.filter(evt => evt.date.startsWith(prefix));
}

/**
 * Get upcoming events from today
 * @param {number} limit - Maximum events to return
 * @returns {Array} Upcoming events sorted by date
 */
function getUpcomingEvents(limit = 10) {
    const today = new Date().toISOString().split('T')[0];
    return CALENDAR_EVENTS
        .filter(evt => evt.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
        .slice(0, limit);
}

/**
 * Get tool usage data sorted by usage
 * @returns {Array} Tools sorted by usage descending
 */
function getToolUsageData() {
    return DEMO_TOOLS
        .filter(t => t.status !== 'deprecated')
        .sort((a, b) => b.usageThisMonth - a.usageThisMonth);
}

/**
 * Calculate KPI values
 * @returns {Object} KPI metrics
 */
function calculateKPIs() {
    const activeTools = DEMO_TOOLS.filter(t => t.status === 'active').length;
    const today = new Date().toISOString().split('T')[0];
    const scheduledDemos = CALENDAR_EVENTS.filter(e => e.date >= today && e.status !== 'completed').length;
    const completedThisMonth = CALENDAR_EVENTS.filter(e => {
        const eventMonth = e.date.substring(0, 7);
        const currentMonth = today.substring(0, 7);
        return eventMonth === currentMonth && e.status === 'completed';
    }).length;
    // For demo purposes, using the completed count from trend data
    const currentMonthTrend = DEMO_TREND_DATA[DEMO_TREND_DATA.length - 1];
    const conversionRate = Math.round((currentMonthTrend.completed / currentMonthTrend.scheduled) * 100);

    return {
        activeTools,
        scheduledDemos,
        completedDemos: currentMonthTrend.completed,
        conversionRate: conversionRate + '%'
    };
}

/**
 * Format date for display
 * @param {string} dateStr - YYYY-MM-DD format
 * @returns {string} Formatted date
 */
function formatDate(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

/**
 * Format time for display
 * @param {string} timeStr - HH:MM format
 * @returns {string} Formatted time
 */
function formatTime(timeStr) {
    const [hours, minutes] = timeStr.split(':');
    const h = parseInt(hours);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayHour = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${displayHour}:${minutes} ${ampm}`;
}

/**
 * Get tool name by ID
 * @param {string} toolId
 * @returns {string} Tool name or empty string
 */
function getToolName(toolId) {
    const tool = DEMO_TOOLS.find(t => t.id === toolId);
    return tool ? tool.name : '';
}

export { DATA_SOURCE_URL, DEMO_TOOLS, CALENDAR_EVENTS, DEMO_TREND_DATA, formatDate, formatTime, getToolName };
