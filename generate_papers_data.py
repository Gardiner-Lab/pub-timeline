from datetime import datetime
from app import create_app
from app.models import Paper, db
import json

app = create_app()

def export_papers_to_js():
    with app.app_context():
        # Query all papers from the database
        papers = Paper.query.all()

        # Prepare the output data
        output = []
        for paper in papers:
            # Parse constructs if they exist
            constructs = []
            if paper.constructs:
                try:
                    constructs = json.loads(paper.constructs)
                except json.JSONDecodeError:
                    constructs = []

            # Prepare publication date
            pub_date = paper.publication_date.isoformat() if paper.publication_date else None

            output.append({
                "id": paper.id,
                "doi": paper.doi,
                "title": paper.title,
                "authors": paper.authors,
                "publication_date": pub_date,
                "plant_species": paper.plant_species,
                "epigenetic_marks": paper.epigenetic_marks or "",
                "gene_target": paper.gene_target or "",
                "constructs": constructs
            })

        # Write to JavaScript file
        with open("public_site/papers_data.js", "w", encoding='utf-8') as f:
            f.write("const papersData = ")
            json.dump(output, f, indent=2, ensure_ascii=False)
            f.write(";")

        print(f"Exported {len(papers)} papers to papers_data.js")

if __name__ == "__main__":
    export_papers_to_js()
