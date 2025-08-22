function showMessage(text, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = text;
    document.querySelector('.container').prepend(messageDiv);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

function renderLegend() {
    const legendContainer = document.getElementById('legendContainer');
    const colors = {
        'H3K27me3': '#1f77b4',
        'H3K4me3': '#ff7f0e',
        'DNA methylation': '#2ca02c',
        'H3K9me2': '#d62728',
        'H3K36me3': '#9467bd',
        'H3': '#8c564b',
        'H3K9ac': '#e377c2',
        'H4K16ac': '#7f7f7f',
        'H3K27ac': '#bcbd22'
    };

    legendContainer.innerHTML = '';
    
    const columnsContainer = document.createElement('div');
    columnsContainer.style.display = 'flex';
    columnsContainer.style.flexWrap = 'wrap';
    columnsContainer.style.gap = '10px';
    
    const leftColumn = document.createElement('div');
    leftColumn.style.flex = '1';
    leftColumn.style.minWidth = '150px';
    
    const rightColumn = document.createElement('div');
    rightColumn.style.flex = '1';
    rightColumn.style.minWidth = '150px';
    
    const marks = Object.keys(colors);
    const halfIndex = Math.ceil(marks.length / 2);
    const leftMarks = marks.slice(0, halfIndex);
    const rightMarks = marks.slice(halfIndex);

    leftMarks.forEach(mark => {
        leftColumn.appendChild(createLegendItem(mark, colors[mark]));
    });
    
    rightMarks.forEach(mark => {
        rightColumn.appendChild(createLegendItem(mark, colors[mark]));
    });
    
    columnsContainer.appendChild(leftColumn);
    columnsContainer.appendChild(rightColumn);
    legendContainer.appendChild(columnsContainer);
}

function createLegendItem(mark, color) {
    const legendItem = document.createElement('div');
    legendItem.style.display = 'flex';
    legendItem.style.alignItems = 'center';
    legendItem.style.marginBottom = '10px';

    const colorBox = document.createElement('span');
    colorBox.style.width = '15px';
    colorBox.style.height = '15px';
    colorBox.style.backgroundColor = color;
    colorBox.style.borderRadius = '50%';
    colorBox.style.marginRight = '8px';

    const label = document.createElement('span');
    label.textContent = mark;
    label.style.fontSize = '0.9em';

    legendItem.appendChild(colorBox);
    legendItem.appendChild(label);
    return legendItem;
}

function getColorForMark(mark) {
    const colors = {
        'H3K27me3': '#1f77b4',
        'H3K4me3': '#ff7f0e',
        'DNA methylation': '#2ca02c',
        'H3K9me2': '#d62728',
        'H3K36me3': '#9467bd',
        'H3': '#8c564b',
        'H3K9ac': '#e377c2',
        'H4K16ac': '#7f7f7f',
        'H3K27ac': '#bcbd22'
    };
    return colors[mark] || '#7f7f7f';
}

function loadPapers() {
    if (typeof papersData !== 'undefined') {
        window.papers = papersData;
        renderTable(papersData);
        renderMiniTimeline(papersData);
        renderLegend();
    } else {
        showMessage('Papers data not loaded', 'error');
    }
}

function renderTable(papers) {
    const tbody = document.querySelector('#papersTable tbody');
    tbody.innerHTML = '';

    // Sort papers by publication year
    papers.sort((a, b) => {
        const yearA = new Date(a.publication_date).getFullYear();
        const yearB = new Date(b.publication_date).getFullYear();
        return yearA - yearB; // Ascending order
    });

    papers.forEach(paper => {
        const row = document.createElement('tr');
        row.dataset.id = paper.id;

        let geneTargetDisplay = 'N/A';
        if (paper.gene_target) {
            if (typeof paper.gene_target === 'string') {
                geneTargetDisplay = paper.gene_target.trim() !== '' ? paper.gene_target : 'N/A';
            } else if (Array.isArray(paper.gene_target)) {
                geneTargetDisplay = paper.gene_target.filter(g => g).join(', ');
            }
        }

        let constructsHTML = 'N/A';
        if (paper.constructs) {
            try {
                const constructs = typeof paper.constructs === 'string' 
                    ? JSON.parse(paper.constructs) 
                    : paper.constructs;
                
                if (constructs && constructs.length > 0) {
                    constructsHTML = `<div class="constructs-display">`;
                    constructs.forEach(construct => {
                        constructsHTML += `<div class="construct-item">
                            ${construct.name || 'Unnamed construct'}
                            ${construct.addgene_id ? `<a href="https://www.addgene.org/${construct.addgene_id}" target="_blank">(Addgene #${construct.addgene_id})</a>` : ''}
                        </div>`;
                    });
                    constructsHTML += `</div>`;
                }
            } catch (e) {
                constructsHTML = 'Invalid construct data';
            }
        }

        const marksArray = paper.epigenetic_marks ? paper.epigenetic_marks.split(',') : [];
        const marksHTML = marksArray.length > 0 ? 
            marksArray.map(mark => 
                `<span class="mark-badge" style="background-color: ${getColorForMark(mark.trim())};">${mark.trim()}</span>`
            ).join('') : 'N/A';

        row.innerHTML = `
            <td><a href="https://doi.org/${paper.doi}" target="_blank">${paper.doi}</a></td>
            <td>${paper.title}</td>
            <td>${paper.publication_date ? new Date(paper.publication_date).getFullYear() : 'N/A'}</td>
            <td>${paper.plant_species || 'N/A'}</td>
            <td>${geneTargetDisplay === 'N/A' ? 'N/A' : geneTargetDisplay}</td>
            <td>${constructsHTML || 'N/A'}</td>
            <td>${marksHTML}</td>
        `;
        tbody.appendChild(row);
    });
}

function exportTableToCSV() {
    const filename = 'papers.csv';
    const rows = [];
    const table = document.getElementById('papersTable');
    const headers = Array.from(table.querySelectorAll('thead th'))
        .map(th => th.innerText.trim());
    rows.push(headers.join(','));

    const trs = table.querySelectorAll('tbody tr');
    trs.forEach(tr => {
        const cells = Array.from(tr.querySelectorAll('td'))
            .map(td => {
                let text = td.innerText.trim();
                if (text.includes('"')) {
                    text = text.replace(/"/g, '""');
                }
                if (text.includes(',') || text.includes('"') || text.includes('\n')) {
                    text = `"${text}"`;
                }
                return text;
            });
        rows.push(cells.join(','));
    });

    const csvContent = rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function exportMiniTimelineSVG() {
    const filename = 'mini_timeline.svg';
    const timelineSvg = document.getElementById('miniTimelineSVG');
    if (!timelineSvg) return;
    
    const legendContainer = document.getElementById('legendContainer');
    if (!legendContainer) return;
    
    const combinedSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    combinedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    combinedSvg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
    combinedSvg.setAttribute('width', '100%');
    combinedSvg.setAttribute('height', '400');
    
    const timelineClone = document.importNode(timelineSvg.cloneNode(true), true);
    
    const legendGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    legendGroup.setAttribute('transform', 'translate(800, 50)');
    
    const foreignObject = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
    foreignObject.setAttribute('width', '300');
    foreignObject.setAttribute('height', '400');
    
    const legendClone = legendContainer.cloneNode(true);
    legendClone.style.width = '100%';
    foreignObject.appendChild(legendClone);
    legendGroup.appendChild(foreignObject);
    
    combinedSvg.appendChild(timelineClone);
    combinedSvg.appendChild(legendGroup);
    
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(combinedSvg);
    
    source = '<?xml version="1.0" standalone="no"?>\r\n' + source;
    
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function renderMiniTimeline(papers) {
    const container = document.getElementById('miniTimelineContainer');
    if (!container) return;
    
    const containerWidth = container.clientWidth;
    const containerHeight = 400;
    
    const miniTimelineSVG = d3.select('#miniTimelineSVG')
        .attr('width', containerWidth)
        .attr('height', containerHeight);
    miniTimelineSVG.selectAll("*").remove();
    
    const papersByYear = {};
    papers.forEach(paper => {
        const year = new Date(paper.publication_date).getFullYear();
        if (!papersByYear[year]) {
            papersByYear[year] = [];
        }
        papersByYear[year].push(paper);
    });

    const years = Object.keys(papersByYear).map(Number);
    const maxPapersInYear = Math.max(...years.map(year => papersByYear[year].length));

    const xScale = d3.scaleBand()
        .domain(years)
        .range([50, containerWidth - 50])
        .padding(0.1);

    const yScale = d3.scaleLinear()
        .domain([0, maxPapersInYear])
        .range([containerHeight - 50, 50]);

    miniTimelineSVG.append("g")
        .attr("transform", `translate(0, ${containerHeight - 50})`)
        .call(d3.axisBottom(xScale).tickFormat(d3.format("d")));

    const yAxis = d3.axisLeft(yScale).ticks(maxPapersInYear);
    miniTimelineSVG.append("g")
        .attr("transform", "translate(50, 0)")
        .call(yAxis);
    
    years.forEach((year) => {
        const yearPapers = papersByYear[year];
        yearPapers.forEach((paper, index) => {
            const centerX = xScale(year) + xScale.bandwidth() / 2;
            const centerY = yScale(index + 1);

            const marks = paper.epigenetic_marks.split(',').map(mark => mark.trim());
            marks.forEach((mark, markIndex) => {
                const radius = 5 + (markIndex * 3);
                miniTimelineSVG.append("circle")
                    .attr("cx", centerX)
                    .attr("cy", centerY)
                    .attr("r", radius)
                    .attr("fill", "none")
                    .attr("stroke", getColorForMark(mark))
                    .attr("stroke-opacity", 3)
                    .attr("stroke-width", 4);
            });
        });
    });
}

document.addEventListener('DOMContentLoaded', function() {
    loadPapers();
    
    document.getElementById('exportCsvBtn')?.addEventListener('click', exportTableToCSV);
    document.getElementById('exportSvgBtn')?.addEventListener('click', exportMiniTimelineSVG);

    window.addEventListener('resize', function() {
        if (window.papers) {
            renderMiniTimeline(window.papers);
            renderLegend();
        }
    });
});
