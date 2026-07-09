/**
 * Dashboard Module - Demo Tool Tracking Dashboard
 *
 * Purpose: Renders KPI cards, usage charts, and the tool inventory table
 * for monitoring coronary demo tool performance and utilization.
 */

const DashboardModule = (function() {
    const SVG_NS = 'http://www.w3.org/2000/svg';

    /**
     * Initialize the dashboard
     */
    function init() {
        renderKPIs();
        renderToolUsageChart();
        renderDemoTrendChart();
        renderToolsTable();
        bindControls();
    }

    /**
     * Bind dashboard controls
     */
    function bindControls() {
        // Search filter
        document.getElementById('tool-search').addEventListener('input', (e) => {
            filterTable(e.target.value);
        });

        // Refresh button
        document.getElementById('btn-refresh-data').addEventListener('click', () => {
            renderKPIs();
            renderToolUsageChart();
            renderDemoTrendChart();
            renderToolsTable();
            showToast('Dashboard data refreshed');
        });

        // Period selector
        document.getElementById('dashboard-period').addEventListener('change', () => {
            renderKPIs();
            renderToolUsageChart();
            showToast('Period updated');
        });
    }

    /**
     * Render KPI cards with current values
     */
    function renderKPIs() {
        const kpis = calculateKPIs();
        document.getElementById('kpi-active-tools').textContent = kpis.activeTools;
        document.getElementById('kpi-scheduled-demos').textContent = kpis.scheduledDemos;
        document.getElementById('kpi-completed-demos').textContent = kpis.completedDemos;
        document.getElementById('kpi-conversion-rate').textContent = kpis.conversionRate;
    }

    function getBarHeightClass(heightPercent) {
        const rounded = Math.max(0, Math.min(100, Math.round(heightPercent / 5) * 5));
        return `bar-height-${rounded}`;
    }

    /**
     * Render the tool usage bar chart
     */
    function renderToolUsageChart() {
        const container = document.getElementById('chart-tool-usage');
        const data = getToolUsageData().slice(0, 8); // Top 8 tools
        const maxUsage = Math.max(1, ...data.map(d => d.usageThisMonth));

        DOMUtils.clear(container);

        const chart = DOMUtils.create('div', { classes: 'bar-chart' });
        data.forEach(tool => {
            const heightPercent = (tool.usageThisMonth / maxUsage) * 85;
            const shortName = tool.name.split(' ').slice(0, 2).join(' ');

            const item = DOMUtils.create('div', { classes: 'bar-item' });
            const bar = DOMUtils.create('div', {
                classes: ['bar', getBarHeightClass(heightPercent)],
                title: `${tool.name}: ${tool.usageThisMonth} uses`
            });
            bar.appendChild(DOMUtils.create('span', {
                classes: 'bar-value',
                text: tool.usageThisMonth
            }));

            item.appendChild(bar);
            item.appendChild(DOMUtils.create('span', {
                classes: 'bar-label',
                text: shortName,
                title: tool.name
            }));
            chart.appendChild(item);
        });

        container.appendChild(chart);
    }

    function createSvgElement(tagName, attrs = {}) {
        const element = document.createElementNS(SVG_NS, tagName);
        Object.entries(attrs).forEach(([name, value]) => {
            element.setAttribute(name, String(value));
        });
        return element;
    }

    /**
     * Render the demo activity trend line chart using SVG
     */
    function renderDemoTrendChart() {
        const container = document.getElementById('chart-demo-trend');
        const data = DEMO_TREND_DATA;
        const width = 100; // SVG viewBox percentage
        const height = 100;
        const padding = { top: 10, right: 5, bottom: 25, left: 10 };

        const maxVal = Math.max(1, ...data.map(d => Math.max(d.scheduled, d.completed)));
        const chartWidth = width - padding.left - padding.right;
        const chartHeight = height - padding.top - padding.bottom;

        function getX(index) {
            return padding.left + (index / (data.length - 1)) * chartWidth;
        }

        function getY(value) {
            return padding.top + chartHeight - (value / maxVal) * chartHeight;
        }

        const lineChart = DOMUtils.create('div', { classes: 'line-chart' });
        const svg = createSvgElement('svg', {
            viewBox: `0 0 ${width} ${height}`,
            preserveAspectRatio: 'none'
        });

        svg.appendChild(createSvgElement('line', {
            x1: padding.left,
            y1: padding.top,
            x2: padding.left,
            y2: padding.top + chartHeight,
            stroke: '#E2E8F0',
            'stroke-width': '0.3'
        }));
        svg.appendChild(createSvgElement('line', {
            x1: padding.left,
            y1: padding.top + chartHeight,
            x2: width - padding.right,
            y2: padding.top + chartHeight,
            stroke: '#E2E8F0',
            'stroke-width': '0.3'
        }));

        let scheduledPath = '';
        let completedPath = '';

        data.forEach((d, i) => {
            const x = getX(i);
            const yScheduled = getY(d.scheduled);
            const yCompleted = getY(d.completed);
            scheduledPath += `${i === 0 ? 'M' : ' L'} ${x} ${yScheduled}`;
            completedPath += `${i === 0 ? 'M' : ' L'} ${x} ${yCompleted}`;
        });

        svg.appendChild(createSvgElement('path', {
            d: scheduledPath,
            fill: 'none',
            stroke: '#0B5ED7',
            'stroke-width': '0.8'
        }));

        svg.appendChild(createSvgElement('path', {
            d: completedPath,
            fill: 'none',
            stroke: '#059669',
            'stroke-width': '0.8',
            'stroke-dasharray': '2,1'
        }));

        data.forEach((d, i) => {
            const x = getX(i);
            const scheduledDot = createSvgElement('circle', {
                cx: x,
                cy: getY(d.scheduled),
                r: '1.5',
                fill: '#0B5ED7'
            });
            const completedDot = createSvgElement('circle', {
                cx: x,
                cy: getY(d.completed),
                r: '1.5',
                fill: '#059669'
            });
            const label = createSvgElement('text', {
                x,
                y: height - 5,
                'text-anchor': 'middle',
                'font-size': '3.5',
                fill: '#64748B'
            });
            label.textContent = d.month;

            svg.appendChild(scheduledDot);
            svg.appendChild(completedDot);
            svg.appendChild(label);
        });

        svg.appendChild(createSvgElement('line', {
            x1: '25',
            y1: '3',
            x2: '32',
            y2: '3',
            stroke: '#0B5ED7',
            'stroke-width': '0.8'
        }));
        const scheduledLegend = createSvgElement('text', {
            x: '34',
            y: '4.5',
            'font-size': '3',
            fill: '#0B5ED7'
        });
        scheduledLegend.textContent = 'Scheduled';
        svg.appendChild(scheduledLegend);

        svg.appendChild(createSvgElement('line', {
            x1: '55',
            y1: '3',
            x2: '62',
            y2: '3',
            stroke: '#059669',
            'stroke-width': '0.8',
            'stroke-dasharray': '2,1'
        }));
        const completedLegend = createSvgElement('text', {
            x: '64',
            y: '4.5',
            'font-size': '3',
            fill: '#059669'
        });
        completedLegend.textContent = 'Completed';
        svg.appendChild(completedLegend);

        DOMUtils.clear(container);
        lineChart.appendChild(svg);
        container.appendChild(lineChart);
    }

    /**
     * Render the tools inventory table
     */
    function renderToolsTable(filter = '') {
        const tbody = document.getElementById('tools-table-body');
        let tools = DEMO_TOOLS;

        if (filter) {
            const f = filter.toLowerCase();
            tools = tools.filter(t =>
                t.name.toLowerCase().includes(f) ||
                t.category.toLowerCase().includes(f) ||
                t.assignedTeam.toLowerCase().includes(f)
            );
        }

        DOMUtils.clear(tbody);

        if (tools.length === 0) {
            const row = DOMUtils.create('tr');
            row.appendChild(DOMUtils.create('td', {
                classes: 'table-empty',
                text: 'No tools found',
                attrs: { colspan: '7' }
            }));
            tbody.appendChild(row);
            return;
        }

        tools.forEach(tool => {
            const row = DOMUtils.create('tr');

            const nameCell = DOMUtils.create('td');
            nameCell.appendChild(DOMUtils.create('strong', { text: tool.name }));
            row.appendChild(nameCell);

            row.appendChild(DOMUtils.create('td', { text: tool.category }));

            const statusCell = DOMUtils.create('td');
            statusCell.appendChild(DOMUtils.create('span', {
                classes: ['status-badge', getSafeToolStatus(tool.status)],
                text: formatStatus(tool.status)
            }));
            row.appendChild(statusCell);

            row.appendChild(DOMUtils.create('td', { text: tool.usageThisMonth }));
            row.appendChild(DOMUtils.create('td', { text: formatDate(tool.lastUsed) }));
            row.appendChild(DOMUtils.create('td', { text: tool.assignedTeam }));

            const actionsCell = DOMUtils.create('td');
            const detailButton = DOMUtils.create('button', {
                classes: ['btn', 'btn-icon'],
                title: 'View details',
                attrs: { type: 'button' }
            });
            detailButton.dataset.toolId = tool.id;
            detailButton.appendChild(DOMUtils.icon('eye'));
            detailButton.addEventListener('click', () => showToolDetails(tool.id));
            actionsCell.appendChild(detailButton);
            row.appendChild(actionsCell);

            tbody.appendChild(row);
        });
    }

    /**
     * Filter the tools table
     */
    function filterTable(query) {
        renderToolsTable(query);
    }

    /**
     * Format status for display
     */
    function formatStatus(status) {
        const labels = {
            'active': 'Active',
            'in-testing': 'In Testing',
            'deprecated': 'Deprecated',
            'archived': 'Archived'
        };
        return labels[status] || status;
    }

    /**
     * Show tool details (toast for now)
     */
    function showToolDetails(toolId) {
        const tool = DEMO_TOOLS.find(t => t.id === toolId);
        if (tool) {
            showToast(`${tool.name} - ${tool.description}`);
        }
    }

    /**
     * Show toast notification
     */
    function showToast(message) {
        const toast = document.getElementById('toast');
        const toastMsg = document.getElementById('toast-message');
        toastMsg.textContent = message;
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 4000);
    }

    return { init, renderToolsTable, showToolDetails };
})();