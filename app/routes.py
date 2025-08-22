import logging
from flask import Blueprint, render_template, request, jsonify, abort
from .models import Paper, db
from datetime import datetime
import requests
from bs4 import BeautifulSoup
import json
import time

# Set up logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

bp = Blueprint('api', __name__)

def parse_date(date_str):
    try:
        return datetime.strptime(date_str, '%Y-%m-%d').date()
    except ValueError:
        logger.error(f"Invalid date format: {date_str}")
        return None

def fetch_paper_metadata(doi, max_retries=5):
    # Check CrossRef API first
    crossref_url = f"https://api.crossref.org/works/{doi}"
    try:
        response = requests.get(crossref_url)
        if response.status_code == 200:
            data = response.json()
            title = data['message'].get('title', ['No title found'])[0]
            authors = [f"{author['given']} {author['family']}" for author in data['message'].get('author', [])]
            # Ensure date is a string
            date_parts = data['message'].get('published-print', data['message'].get('published-online', {})).get('date-parts', [[None]])[0]
            date = '-'.join(map(str, date_parts)) if date_parts and len(date_parts) > 0 else 'No date found'
            return {
                'title': title,
                'authors': authors,
                'date': date,
                'abstract': data['message'].get('abstract', 'No abstract available')
            }
        elif response.status_code == 404:
            logger.error(f"DOI {doi} not found in CrossRef.")
            return None
        else:
            logger.error(f"Error fetching DOI {doi} from CrossRef: {response.status_code}")
    except Exception as e:
        logger.error(f"Exception while fetching DOI {doi} from CrossRef: {e}")

    # Fallback to web scraping if CrossRef fails
    for attempt in range(max_retries):
        try:
            url = f"https://doi.org/{doi}"
            response = requests.get(url)
            if response.status_code == 200:
                soup = BeautifulSoup(response.content, 'html.parser')
                title = soup.find('title').text.strip() if soup.find('title') else 'No title found'
                authors = [author['content'].strip() for author in soup.find_all('meta', {'name': 'citation_author'})]
                date = soup.find('meta', {'name': 'citation_publication_date'})['content'] if soup.find('meta', {'name': 'citation_publication_date'}) else 'No date found'
                return {
                    'title': title,
                    'authors': authors,
                    'date': date,
                    'abstract': '...'  # You can extract the abstract if available
                }
            elif response.status_code == 429:
                wait_time = 2 ** attempt  # Exponential backoff
                logger.warning(f"Rate limit exceeded for DOI {doi}. Retrying in {wait_time} seconds...")
                time.sleep(wait_time)
            else:
                logger.error(f"Failed to fetch DOI {doi}: {response.status_code}")
                return None
        except Exception as e:
            logger.error(f"Error fetching metadata for DOI {doi}: {e}")
            return None
    return None  # Return None if all retries fail

@bp.route('/')
def index():
    logger.debug("Entering index route")
    papers = Paper.query.order_by(Paper.publication_date.desc()).limit(10).all()
    logger.debug(f"Found {len(papers)} papers to display")
    return render_template('index.html', papers=papers)

@bp.route('/api/papers/<int:paper_id>', methods=['GET'])
def get_paper(paper_id):
    paper = Paper.query.get(paper_id)
    if not paper:
        return jsonify({'error': 'Paper not found'}), 404

    return jsonify({
        'id': paper.id,
        'doi': paper.doi,
        'title': paper.title,
        'authors': paper.authors,
        'publication_date': paper.publication_date.isoformat() if paper.publication_date else None,
        'plant_species': paper.plant_species,
        'epigenetic_marks': paper.epigenetic_marks,
        'gene_target': paper.gene_target,
        'constructs': paper.constructs or '[]'  # Ensure constructs is a valid JSON string
    })

@bp.route('/api/papers', methods=['GET', 'POST'])
def handle_papers():
    logger.debug(f"Handling papers request with method: {request.method}")
    if request.method == 'POST':
        doi = request.json.get('doi')
        if not doi:
            return jsonify({'error': 'DOI is required'}), 400
        
        # Fetch metadata from the web
        metadata = fetch_paper_metadata(doi)
        if not metadata:
            logger.error(f"Failed to fetch metadata for DOI: {doi}")
            return jsonify({'error': 'Failed to fetch metadata'}), 400
        
        # Create a new Paper instance
        new_paper = Paper(
            doi=doi,
            title=metadata['title'],
            authors=', '.join(metadata['authors']),
            publication_date=parse_date(metadata['date']) if 'date' in metadata else None,
            plant_species='N/A',  # Placeholder, implement extraction if needed
            epigenetic_marks='N/A',  # Placeholder, implement extraction if needed
            gene_target='N/A',  # Placeholder, implement extraction if needed
            constructs=json.dumps([])  # Initialize with empty constructs
        )
        
        db.session.add(new_paper)
        db.session.commit()
        
        return jsonify({
            'message': 'Paper added successfully',
            'paper': {
                'id': new_paper.id,
                'doi': new_paper.doi,
                'title': new_paper.title
            }
        }), 201
        
    # GET method - return all papers
    papers = Paper.query.order_by(Paper.publication_date).all()
    return jsonify([{
        'id': p.id,
        'doi': p.doi,
        'title': p.title,
        'authors': p.authors,
        'publication_date': p.publication_date.isoformat() if p.publication_date else None,
        'plant_species': p.plant_species,
        'epigenetic_marks': p.epigenetic_marks,
        'gene_target': p.gene_target,
        'constructs': p.constructs
    } for p in papers])

@bp.route('/api/papers/<int:paper_id>', methods=['PUT'])
def update_paper(paper_id):
    paper = Paper.query.get(paper_id)
    if not paper:
        return jsonify({'error': 'Paper not found'}), 404

    data = request.get_json()
    
    # Update paper fields
    paper.title = data.get('title', paper.title)
    paper.doi = data.get('doi', paper.doi)
    paper.authors = data.get('authors', paper.authors)
    
    # Handle publication date
    pub_date = data.get('publication_date')
    if pub_date:
        try:
            paper.publication_date = datetime.strptime(pub_date, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'error': 'Invalid date format'}), 400
    
    paper.plant_species = data.get('plant_species', paper.plant_species)
    paper.gene_target = data.get('gene_target', paper.gene_target)
    paper.epigenetic_marks = data.get('epigenetic_marks', paper.epigenetic_marks)
    
    # Handle constructs
    constructs = data.get('constructs')
    if constructs is not None:
        paper.constructs = json.dumps(constructs)

    try:
        db.session.commit()
        return jsonify({
            'message': 'Paper updated successfully',
            'paper': {
                'id': paper.id,
                'title': paper.title
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        logger.error(f"Error updating paper {paper_id}: {e}")
        return jsonify({'error': 'Failed to update paper'}), 500

@bp.route('/api/papers/<int:paper_id>', methods=['DELETE'])
def delete_paper(paper_id):
    paper = Paper.query.get(paper_id)
    if not paper:
        return jsonify({'error': 'Paper not found'}), 404

    try:
        db.session.delete(paper)
        db.session.commit()
        return jsonify({'message': 'Paper deleted successfully'}), 200
    except Exception as e:
        logger.error(f"Error deleting paper {paper_id}: {e}")
        return jsonify({'error': 'Failed to delete paper'}), 500
