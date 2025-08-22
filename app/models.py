import logging
from datetime import datetime
from . import db

logger = logging.getLogger(__name__)

class Paper(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    doi = db.Column(db.String(255), unique=True, nullable=False)
    title = db.Column(db.Text, nullable=False)
    authors = db.Column(db.Text)
    publication_date = db.Column(db.Date, index=True)
    keywords = db.Column(db.Text)
    addgene_number = db.Column(db.String(100))
    plant_species = db.Column(db.String(100))
    epigenetic_marks = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    constructs = db.Column(db.Text)  # Will store JSON string of constructs
    gene_target = db.Column(db.String(255))

    def __repr__(self):
        logger.debug(f"Creating string representation for paper {self.id}")
        return f'<Paper {self.doi}>'

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        logger.debug(f"Initializing new Paper with DOI: {self.doi}")
