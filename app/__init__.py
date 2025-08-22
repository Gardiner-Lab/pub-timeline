import os
import logging
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_socketio import SocketIO
import json

db = SQLAlchemy()
socketio = SocketIO(cors_allowed_origins="*")  # Simplified initialization

def create_app():
    app = Flask(__name__,
                template_folder=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'templates'),
                static_folder=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'static'))
    
    # Verify folders exist
    print(f"Template folder: {app.template_folder}")
    print(f"Static folder: {app.static_folder}")
    
    # Register blueprints/routes
    from . import main, routes
    
    app.register_blueprint(routes.bp, name='api_routes')
    
    # Add custom Jinja filters
    @app.template_filter('fromjson')
    def fromjson_filter(value):
        if not value:
            return []
        try:
            return json.loads(value)
        except:
            return []
    
    # Configure logging
    logging.basicConfig(level=logging.DEBUG)
    logger = logging.getLogger(__name__)
    logger.debug("Initializing application")
    
    if not app.debug:
        from logging.handlers import RotatingFileHandler
        
        # Ensure logs directory exists
        logs_dir = os.path.join(app.instance_path, 'logs')
        os.makedirs(logs_dir, exist_ok=True)
        logger.debug(f"Logs directory: {logs_dir}")
        
        # Create file handler
        file_handler = RotatingFileHandler(
            os.path.join(logs_dir, 'app.log'),
            maxBytes=1024 * 1024 * 10,  # 10MB
            backupCount=5
        )
        file_handler.setFormatter(logging.Formatter(
            '%(asctime)s %(levelname)s: %(message)s [in %(pathname)s:%(lineno)d]'
        ))
        file_handler.setLevel(logging.DEBUG)
        app.logger.addHandler(file_handler)
        
        app.logger.setLevel(logging.DEBUG)
        app.logger.debug('Application startup')
    
    # Configure database
    app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{os.path.join(app.instance_path, "papers.db")}'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    # Ensure instance folder exists
    try:
        os.makedirs(app.instance_path)
    except OSError:
        pass

    # Initialize extensions
    db.init_app(app)
    socketio.init_app(app)
    
    return app
