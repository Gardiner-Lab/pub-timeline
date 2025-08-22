from flask import (
    Blueprint, request, jsonify, render_template,
    send_from_directory, current_app, abort
)
from jinja2 import TemplateNotFound
from app import socketio
from flask_socketio import emit
from app.models import Paper, db
from datetime import datetime
import requests
from bs4 import BeautifulSoup
from dateutil import parser
import os
import json

bp = Blueprint('main', __name__)

def fetch_paper_metadata(doi):
    # Simulated function to fetch paper metadata based on DOI
    # In a real implementation, this would query an external API
    return {
        'title': 'Sample Paper Title',
        'authors': ['Author One', 'Author Two'],
        'date': '2023-01-01',
        'keywords': ['keyword1', 'keyword2'],
        'abstract': 'This is a sample abstract for the paper.'
    }

def extract_addgene(abstract):
    # Simulated function to extract Addgene number from the abstract
    return 'Addgene12345'

def extract_plant_species(abstract):
    # Simulated function to extract plant species from the abstract
    return 'Arabidopsis thaliana'

def extract_epigenetic_marks(abstract):
    # Simulated function to extract epigenetic marks from the abstract
    return ['H3K27me3', 'H3K4me3']

@bp.route('/')
def index():
    try:
        return render_template('index.html')
    except TemplateNotFound:
        abort(404)

@bp.route('/api/papers', methods=['GET'])
def get_papers():
    papers = Paper.query.order_by(Paper.publication_date).all()
    result = []
    for p in papers:
        try:
            gene_target = json.loads(p.gene_target) if p.gene_target else []
        except Exception:
            gene_target = []
        try:
            constructs = p.constructs or ''
            # Validate if constructs is a valid JSON string
            json.loads(constructs)
        except Exception:
            constructs = '[]'
        result.append({
            'id': p.id,
            'doi': p.doi,
            'title': p.title,
            'authors': p.authors,
            'publication_date': p.publication_date.isoformat() if p.publication_date else None,
            'plant_species': p.plant_species,
            'epigenetic_marks': p.epigenetic_marks or '',
            'gene_target': gene_target,
            'constructs': constructs
        })
    return jsonify(result)
