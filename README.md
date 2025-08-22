# Plant Epigenetic Engineering Paper Database

A Flask-based web application for managing and visualizing epigenetic engineering papers.

## Features
- DOI-based paper metadata fetching
- Interactive timeline visualization
- CSV export functionality
- Responsive web interface
- Addgene construct tracking
- Epigenetic mark categorization

## Installation
1. Clone this repository: `git clone <your-repo-url>`
2. Create a virtual environment: `python -m venv venv`
3. Activate the virtual environment:
   - On Windows: `venv\Scripts\activate`
   - On macOS/Linux: `source venv/bin/activate`
4. Install dependencies: `pip install -r requirements.txt`
5. Run the application: `python run.py`
6. Access it at: http://localhost:5000

## Database Setup
The application will automatically create a SQLite database in the `instance` folder when first run.

## Usage
1. Add papers by entering their DOI in the input field
2. View all papers in the interactive table
3. Export data as CSV or timeline as SVG
4. Edit paper details through the edit modal

## File Structure
```
pub_timeline/
├── app/                 # Flask application
│   ├── __init__.py     # App factory
│   ├── models.py       # Database models
│   ├── routes.py       # API routes
│   └── main.py         # Main blueprint
├── static/             # Static files
│   ├── css/           # Stylesheets
│   ├── js/            # JavaScript files
│   └── favicon.svg    # Site icon
├── templates/          # HTML templates
├── public_site/        # Public-facing static site
├── instance/           # Instance folder (auto-created)
├── requirements.txt    # Python dependencies
├── run.py             # Application entry point
└── README.md          # This file
```

## License
This project is licensed under the MIT License.
