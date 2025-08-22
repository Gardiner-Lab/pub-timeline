const timelineCache = {
    data: null,
    lastUpdated: null,
    ttl: 300000 // 5 minutes
};

document.addEventListener('DOMContentLoaded', function() {
    // Show loading state
    const container = d3.select('#timelineContainer');
    container.append('div')
        .attr('id', 'loadingMessage')
        .text('Loading timeline data...');

    // Check cache first
    if (timelineCache.data && 
        timelineCache.lastUpdated && 
        (Date.now() - timelineCache.lastUpdated) < timelineCache.ttl) {
        renderTimeline(timelineCache.data);
        updateLastUpdatedDisplay();
        return;
    }

    fetch('/api/papers/timeline?' + new Date().getTime())  // Cache busting
        .then(response => response.json())
        .then(data => {
            timelineCache.data = data;
            timelineCache.lastUpdated = Date.now();
            renderTimeline(data);
            updateLastUpdatedDisplay();
        })
        .catch(error => {
            console.error('Error fetching papers:', error);
            showMessage('Failed to load timeline data', 'error');
        });
});

function updateLastUpdatedDisplay() {
    const lastUpdatedEl = document.getElementById('lastUpdated');
    if (lastUpdatedEl && timelineCache.lastUpdated) {
        lastUpdatedEl.textContent = new Date(timelineCache.lastUpdated).toLocaleString();
    }
}


// WebSocket connection
const socket = io();

socket.on('paper_update', function(data) {
    showMessage('New data available', 'info');
    document.getElementById('refreshBtn').classList.add('highlight');
});

document.getElementById('refreshBtn').addEventListener('click', function() {
    this.classList.remove('highlight');
    timelineCache.data = null;
    fetch('/api/papers/timeline')
        .then(response => response.json())
        .then(data => {
            timelineCache.data = data;
            timelineCache.lastUpdated = Date.now();
            renderTimeline(data);
            updateLastUpdatedDisplay();
        });
});

function renderTimeline(response) {
    const container = d3.select('#timelineContainer');
    container.select('#loadingMessage').remove();
    
    // Filter and validate papers from response
    const papers = response.papers.filter(p => {
        if (!p.date) return false;
        try {
            const year = new Date(p.date).getFullYear();
            return !isNaN(year) && year > 1900 && year <= new Date().getFullYear();
        } catch (e) {
            console.warn('Invalid date format for paper:', p.doi, p.date);
            return false;
        }
    });
    
    if (!papers || papers.length === 0) {
        container.select('#loadingMessage').remove();
        container.append('div')
            .attr('class', 'message error')
            .text('No papers with valid publication dates found');
        return;
    }
    
    console.log('Rendering timeline with', papers.length, 'papers'); // Debug log
    
    // Create tooltip div
    const tooltip = d3.select('body').append('div')
        .attr('class', 'tooltip')
        .style('opacity', 0);
    
    const svg = d3.select('#timelineSVG')
        .style('display', 'block')
        .attr('xmlns', 'http://www.w3.org/2000/svg')
        .attr('version', '1.1');
    
    const margin = {top: 40, right: 120, bottom: 60, left: 60};
    const width = svg.node().getBoundingClientRect().width - margin.left - margin.right;
    const height = 500 - margin.top - margin.bottom;

    // Clear previous content
    svg.selectAll('*').remove();

    // Create main group
    const g = svg.append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);

    // Get year range from papers data
    const minYear = d3.min(papers, d => new Date(d.date).getFullYear());
    const maxYear = d3.max(papers, d => new Date(d.date).getFullYear()) || minYear;
    
    // Create scales
    const x = d3.scaleLinear()
        .domain([minYear - 0.5, maxYear + 0.5])
        .range([0, width]);


    // Create array of all years from minYear to 2025
    const years = d3.range(minYear, maxYear + 1);
    const grid = g.append('g')
        .attr('class', 'grid')
        .attr('transform', `translate(0,${height})`);
    
    grid.selectAll('.tick')
        .data(years)
        .enter()
        .append('line')
        .attr('x1', d => x(d))
        .attr('x2', d => x(d))
        .attr('y1', 0)
        .attr('y2', -height)
        .attr('stroke', '#e0e0e0')
        .attr('stroke-dasharray', '2,2');

    // Add x-axis with all years labeled
    const xAxis = g.append('g')
        .attr('transform', `translate(0,${height})`)
        .call(d3.axisBottom(x)
            .tickValues(years)
            .tickFormat(d => d.toString().replace(/,/g, ''))
            .tickSizeOuter(0));
    
    // Style x-axis labels
    xAxis.selectAll('text')
        .attr('font-size', '12px')
        .attr('dy', '0.5em')
        .style('text-anchor', 'middle');

    // Add enhanced year labels below axis
    const yearLabels = g.append('g')
        .attr('transform', `translate(0,${height + 35})`);

    // Add connecting lines between years
    yearLabels.selectAll('line')
        .data(years.slice(0, -1))
        .enter()
        .append('line')
        .attr('x1', d => x(d))
        .attr('x2', d => x(d + 1))
        .attr('y1', -5)
        .attr('y2', -5)
        .attr('stroke', '#ddd')
        .attr('stroke-width', 1);

    // Add year labels with improved styling
    yearLabels.selectAll('text')
        .data(years)
        .enter()
        .append('text')
        .attr('x', d => x(d))
        .attr('y', 0)
        .attr('text-anchor', 'middle')
        .attr('font-size', '16px')
        .attr('font-weight', 'bold')
        .attr('fill', '#2c3e50')
        .attr('class', 'year-label')
        .text(d => d.toString().replace(/,/g, ''));

    // Add enhanced background rectangles
    yearLabels.selectAll('rect')
        .data(years)
        .enter()
        .append('rect')
        .attr('x', d => x(d) - 25)
        .attr('y', -15)
        .attr('width', 50)
        .attr('height', 25)
        .attr('fill', '#f8f9fa')
        .attr('opacity', 0.9)
        .attr('rx', 6)
        .attr('ry', 6)
        .attr('stroke', '#e0e0e0')
        .attr('stroke-width', 1);

    // Add y-axis label
    svg.append('text')
        .attr('transform', 'rotate(-90)')
        .attr('y', 15)
        .attr('x', 0 - (height / 2))
        .attr('dy', '1em')
        .style('text-anchor', 'middle')
        .text('Papers');

    // Add title
    svg.append('text')
        .attr('x', (width / 2))             
        .attr('y', 20)
        .attr('text-anchor', 'middle')  
        .style('font-size', '16px') 
        .text('Epigenetic Papers Timeline');

    // Group papers by year with validation
    const yearGroups = {};
    papers.forEach(paper => {
        try {
            const date = new Date(paper.date);
            if (isNaN(date)) throw new Error('Invalid date');
            
            const year = date.getFullYear();
            if (!yearGroups[year]) {
                yearGroups[year] = [];
            }
            yearGroups[year].push(paper);
        } catch (e) {
            console.warn('Skipping paper with invalid date:', paper.doi, e);
        }
    });

    // Calculate dynamic spacing based on paper density
    const maxPapersPerYear = d3.max(Object.values(yearGroups).map(y => y.length));
    const rowHeight = Math.max(10, Math.min(30, height / (maxPapersPerYear * 1.5)));
    const maxRows = Math.floor(height / rowHeight);

    // Draw all papers with better distribution
    Object.entries(yearGroups).forEach(([year, yearPapers]) => {
        const xPos = x(parseInt(year));
        const paperCount = yearPapers.length;
        const spacing = Math.min(rowHeight, height / paperCount);
        
        yearPapers.forEach((paper, i) => {
            // Distribute papers vertically with jitter
            const row = i % maxRows;
            const yPos = height - 20 - (row * spacing);
            // Calculate jitter to prevent perfect alignment
            const jitter = (Math.random() - 0.5) * 5;
            
            g.append('circle')
                .attr('class', 'paper')
                .attr('cx', xPos + jitter)
                .attr('cy', yPos)
                .attr('r', 8)
                .attr('fill', getColorForPaper(paper))
                .attr('stroke', '#fff')
                .attr('stroke-width', 1.5)
                .attr('data-doi', paper.doi)
                .attr('data-title', paper.title)
                .on('mouseover', function(event) {
                    d3.select(this).attr('r', 10);
                    tooltip.transition()
                        .duration(200)
                        .style('opacity', 1);
                    
                    const marksHTML = paper.marks && paper.marks.length ? 
                        paper.marks.map(mark => 
                            `<span class="tooltip-mark" style="background-color: ${getColorForMark(mark)}">
                                ${mark}
                            </span>`
                        ).join('') : 'None';
                    
                    tooltip.html(`
                        <div class="tooltip-title">${paper.title}</div>
                        <div class="tooltip-doi">${paper.doi}</div>
                        <div>Year: ${new Date(paper.date).getFullYear()}</div>
                        <div class="tooltip-marks">${marksHTML}</div>
                    `)
                    .style('left', (event.pageX + 15) + 'px')
                    .style('top', (event.pageY - 15) + 'px');
                })
                .on('mouseout', function() {
                    d3.select(this).attr('r', 8);
                    tooltip.transition()
                        .duration(500)
                        .style('opacity', 0);
                })
                .on('click', function() {
                    window.open(`https://doi.org/${paper.doi}`, '_blank');
                });
        });
    });

    // Add export button
    const exportBtn = d3.select('#timelineContainer')
        .append('button')
        .attr('id', 'exportBtn')
        .text('Export as SVG')
        .on('click', exportAsSVG);
}

function exportAsSVG() {
    // Implementation for exporting SVG would go here
    console.log('Export SVG functionality to be implemented');
}

