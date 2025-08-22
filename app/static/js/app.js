document.addEventListener('DOMContentLoaded', function() {
    document.body.classList.add('ready');
    document.getElementById('editModal').style.display = 'none';
    fetchPapers();
    
    function closeEditModal() {
        document.getElementById('editModal').style.display = 'none';
        document.getElementById('editForm').reset();
    }

    // Initialize Add Construct button
    document.getElementById('addConstructBtn')?.addEventListener('click', function() {
        addConstructInput();
    });

    // Add close button handler
    document.querySelector('#editModal .close')?.addEventListener('click', closeEditModal);
    
    // Add cancel button handler
    document.getElementById('cancelEditBtn')?.addEventListener('click', closeEditModal);

    // Add DOI input field and button
    const addDoiBtn = document.getElementById('addDoiBtn');
    console.log(addDoiBtn); // Check if this logs null or the button element
    if (addDoiBtn) {
        addDoiBtn.addEventListener('click', function(event) {
            event.preventDefault(); // Prevent the form from submitting
            const doi = document.getElementById('doiInput').value.trim();
            if (!/^(10.\d{4,9}\/[-._;()/:A-Z0-9]+)$/i.test(doi)) {
                showMessage('Invalid DOI format', 'error');
                return;
            }
            console.log('Sending DOI:', doi); // Log the DOI being sent
            addPaperByDoi(doi);
        });
    } else {
        console.error('Button with ID "addDoiBtn" not found.');
    }

    function addPaperByDoi(doi) {
        fetch(`/api/papers`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ doi: doi })
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                showMessage(data.error, 'error');
            } else {
                showMessage('Paper added successfully', 'success');
                fetchPapers(); // Refresh the papers list
            }
        })
        .catch(error => {
            showMessage('Error adding paper: ' + error.message, 'error');
        });
    }

    // Fetch papers from the server
    function fetchPapers() {
        fetch('/api/papers')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok: ' + response.statusText);
                }
                return response.json();
            })
            .then(data => {
                console.log('Fetched papers:', data); // Log the fetched papers
                renderTable(data); // Call a function to render the table with the fetched data
            })
            .catch(error => {
                console.error('Error fetching papers:', error);
                showMessage('Failed to load papers', 'error');
            });
    }

    function deletePaper(paperId) {
        console.log('Attempting to delete paper with ID:', paperId); // Log the paper ID
        if (confirm('Are you sure you want to delete this paper?')) {
            fetch(`/api/papers/${paperId}`, {
                method: 'DELETE'
            })
            .then(response => {
                if (response.ok) {
                    showMessage('Paper deleted successfully', 'success');
                    fetchPapers(); // Refresh the papers list
                } else {
                    showMessage('Failed to delete paper', 'error');
                }
            })
            .catch(error => {
                showMessage('Error deleting paper: ' + error.message, 'error');
            });
        }
    }

    // Export table as CSV excluding Actions column
    function exportTableToCSV(filename = 'papers.csv') {
        const rows = [];
        const table = document.getElementById('papersTable');
        const headers = Array.from(table.querySelectorAll('thead th'))
            .map(th => th.innerText.trim())
            .filter(text => text !== 'Actions');  // Exclude Actions column
        rows.push(headers.join(','));

        const trs = table.querySelectorAll('tbody tr');
        trs.forEach(tr => {
            const cells = Array.from(tr.querySelectorAll('td'))
                .filter((td, index) => index !== tr.children.length - 1) // Exclude last cell (Actions)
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

    // Export mini timeline SVG
    function exportMiniTimelineSVG(filename = 'mini_timeline.svg') {
        const svg = document.getElementById('miniTimelineSVG');
        if (!svg) {
            alert('Mini timeline SVG not found.');
            return;
        }
        const serializer = new XMLSerializer();
        let source = serializer.serializeToString(svg);

        // Add namespaces if missing
        if(!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)){
            source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
        }
        if(!source.match(/^<svg[^>]+"http\:\/\/www\.w3\.org\/1999\/xlink"/)){
            source = source.replace(/^<svg/, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
        }

        // Add XML declaration
        source = '<?xml version="1.0" standalone="no"?>\r\n' + source;

        const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // Add event listeners for export buttons
    document.getElementById('exportCsvBtn').addEventListener('click', () => {
        exportTableToCSV();
    });

    document.getElementById('exportSvgBtn').addEventListener('click', () => {
        exportMiniTimelineSVG();
    });

});

// Function to render the legend for epigenetic marks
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

    // Clear previous legend content
    legendContainer.innerHTML = '';
    
    // Calculate responsive columns based on container width
    const containerWidth = legendContainer.clientWidth;
    const columns = containerWidth > 400 ? 2 : 1;
    
    // Create columns container
    const columnsContainer = document.createElement('div');
    columnsContainer.style.display = 'grid';
    columnsContainer.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
    columnsContainer.style.gap = '15px';
    
    // Split marks into groups
    const marks = Object.keys(colors);
    const itemsPerColumn = Math.ceil(marks.length / columns);
    
    for (let col = 0; col < columns; col++) {
        const columnDiv = document.createElement('div');
        const start = col * itemsPerColumn;
        const end = start + itemsPerColumn;
        const columnMarks = marks.slice(start, end);
        
        columnMarks.forEach(mark => {
            columnDiv.appendChild(createLegendItem(mark, colors[mark]));
        });
        columnsContainer.appendChild(columnDiv);
    }
    
    legendContainer.appendChild(columnsContainer);
}

// Helper function to create legend items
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

function showMessage(text, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    setTimeout(() => messageDiv.textContent = '', 3000);
}

function getColorForMark(mark) {
    const colors = {
        'H3K27me3': '#1f77b4',
        'H3K4me3': '#ff7f0e',
        'DNA methylation': '#2ca02c',
        'H3K9me2': '#d62728',
        'H3K36me3': '#9467bd'
    };
    return colors[mark] || '#7f7f7f'; // default gray
}

function renderTable(papers) {
    const tbody = document.querySelector('#papersTable tbody');
    tbody.innerHTML = '';

    papers.forEach(paper => {
        const row = document.createElement('tr');
        row.dataset.id = paper.id;

        // Handle gene_target display - simpler and more robust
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
                console.error('Error processing constructs:', e);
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
            <td class="actions-cell">
                <button class="edit-btn">Edit</button>
                <button class="delete-btn" onclick="deletePaper(${paper.id})">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    // Add event listeners for edit buttons
    document.querySelectorAll('.edit-btn').forEach(button => {
        button.addEventListener('click', e => {
            const paperId = e.target.closest('tr').dataset.id;
            openEditModal(paperId);
        });
    });
}

function renderMiniTimeline(papers) {
    const container = document.getElementById('miniTimelineContainer');
    if (!container) return;
    
    const containerWidth = container.clientWidth;
    const containerHeight = 600; // Increased height from 300 to 600
    
    const miniTimelineSVG = d3.select('#miniTimelineSVG')
        .attr('width', containerWidth)
        .attr('height', containerHeight);
    miniTimelineSVG.selectAll("*").remove();
    
    // Group papers by year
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

    // Set up scales
    const xScale = d3.scaleBand()
        .domain(years)
        .range([50, containerWidth - 50])
        .padding(0.1);

    const yScale = d3.scaleLinear()
        .domain([0, maxPapersInYear])
        .range([containerHeight - 50, 50]);

    // Draw x-axis
    miniTimelineSVG.append("g")
        .attr("transform", `translate(0, ${containerHeight - 50})`)
        .call(d3.axisBottom(xScale).tickFormat(d3.format("d")));

    // Draw y-axis
    const yAxis = d3.axisLeft(yScale).ticks(maxPapersInYear);
    miniTimelineSVG.append("g")
        .attr("transform", "translate(50, 0)")
        .call(yAxis);
    
    // Plot data points
    years.forEach((year) => {
        const yearPapers = papersByYear[year];
        yearPapers.forEach((paper, index) => {
            const centerX = xScale(year) + xScale.bandwidth() / 2;
            const centerY = yScale(index + 1);

            // Get epigenetic marks and draw concentric rings
            const marks = paper.epigenetic_marks.split(',').map(mark => mark.trim());
            marks.forEach((mark, markIndex) => {
                const radius = 4 + (markIndex * 2);
                miniTimelineSVG.append("circle")
                    .attr("cx", centerX)
                    .attr("cy", centerY)
                    .attr("r", radius)
                    .attr("fill", "none")
                    .attr("stroke", getColorForMark(mark))
                    .attr("stroke-opacity", 3)
                    .attr("stroke-width", 3);
            });
        });
    });
}
