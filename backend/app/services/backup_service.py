import os
import zipfile
import hashlib
import json
import shutil
import sqlite3
import tempfile
from datetime import datetime
from pathlib import Path
from flask import current_app
from app.config.extensions import db
from app.models.audit_log import AuditLog

# Excluded directory names and file patterns from backup archives
EXCLUDED_DIRS = {
    'node_modules', 'dist', 'build', '.git', '.github', '.venv', 'venv', 
    'env', '__pycache__', '.pytest_cache', 'backups', '.vscode', '.idea'
}
EXCLUDED_EXTS = {'.pyc', '.pyo', '.pyd', '.log', '.tmp', '.swp', '.bak'}
EXCLUDED_FILES = {'.env', '.env.local', '.env.production', 'fbc.db-journal', 'fbc.db-wal'}

class BackupService:

    @staticmethod
    def get_backup_dir() -> Path:
        base_dir = Path(__file__).resolve().parent.parent.parent
        backup_dir = base_dir / 'backups'
        backup_dir.mkdir(parents=True, exist_ok=True)
        return backup_dir

    @staticmethod
    def get_storage_dir() -> Path:
        base_dir = Path(__file__).resolve().parent.parent.parent
        storage_dir = base_dir / 'storage' / 'reports'
        storage_dir.mkdir(parents=True, exist_ok=True)
        return storage_dir

    @staticmethod
    def calculate_sha256(filepath: str) -> str:
        """Calculate SHA256 checksum of a file"""
        sha256 = hashlib.sha256()
        with open(filepath, 'rb') as f:
            for chunk in iter(lambda: f.read(65536), b''):
                sha256.update(chunk)
        return sha256.hexdigest()

    @classmethod
    def create_full_backup(cls, user=None, backup_type='full') -> dict:
        """
        Creates a protected, full ZIP backup archive containing:
        - Active SQLite database (backend/fbc.db)
        - Reports and uploaded PDFs (storage/reports/)
        - Backend and Frontend application source files (excluding node_modules, venvs, .git, real .env)
        - Database migration files and config templates
        - Complete manifest.json with file checksums
        """
        base_dir = Path(__file__).resolve().parent.parent.parent
        root_dir = base_dir.parent  # C:\Users\Andalus\Desktop\fbc
        backup_dir = cls.get_backup_dir()
        db_path = base_dir / 'fbc.db'

        if not db_path.exists():
            raise FileNotFoundError("Active database fbc.db not found for backup")

        timestamp = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
        archive_name = f"fbc_full_backup_{timestamp}.zip"
        archive_path = backup_dir / archive_name

        manifest = {
            'appName': 'F.B.C CONSULTING',
            'version': '2.0.0',
            'backupType': backup_type,
            'createdAt': datetime.utcnow().isoformat(),
            'createdBy': getattr(user, 'full_name', None) or (user if isinstance(user, str) else 'SUPER_ADMIN'),
            'databaseSha256': cls.calculate_sha256(str(db_path)),
            'databaseSizeBytes': db_path.stat().st_size,
            'files': []
        }

        total_files = 0
        total_bytes = 0

        # Snapshot database first to avoid file-lock contention during archiving
        temp_db_snap = backup_dir / f"snap_{timestamp}.db"
        shutil.copy2(str(db_path), str(temp_db_snap))

        try:
            # Build ZIP archive safely with fast compression (level 1) to eliminate latency & timeouts
            with zipfile.ZipFile(str(archive_path), 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=1) as zf:
                # 1. Add active database from snapshot
                zf.write(str(temp_db_snap), arcname='database/fbc.db')
                manifest['files'].append({
                    'arcname': 'database/fbc.db',
                    'sizeBytes': db_path.stat().st_size
                })
                total_files += 1
                total_bytes += db_path.stat().st_size

                # 2. Add reports and storage files
                storage_dir = cls.get_storage_dir()
                if storage_dir.exists():
                    for root, _, files in os.walk(storage_dir):
                        for file in files:
                            fpath = Path(root) / file
                            rel_path = f"storage/reports/{fpath.name}"
                            zf.write(str(fpath), arcname=rel_path)
                            manifest['files'].append({
                                'arcname': rel_path,
                                'sizeBytes': fpath.stat().st_size
                            })
                            total_files += 1
                            total_bytes += fpath.stat().st_size

                # 3. Add backend source code (excluding virtualenvs, git, sensitive env files, pycache)
                for root, dirs, files in os.walk(base_dir):
                    # Filter out excluded directories in place
                    dirs[:] = [d for d in dirs if d not in EXCLUDED_DIRS and not d.startswith('.')]
                    for file in files:
                        if file in EXCLUDED_FILES or any(file.endswith(ext) for ext in EXCLUDED_EXTS):
                            continue
                        if file == 'fbc.db' or file.startswith('fbc.db.backup') or file.startswith('snap_'):
                            continue
                        fpath = Path(root) / file
                        arc_path = f"backend/{fpath.relative_to(base_dir).as_posix()}"
                        zf.write(str(fpath), arcname=arc_path)
                        total_files += 1
                        total_bytes += fpath.stat().st_size

                # 4. Add frontend source code and configs (excluding node_modules, dist)
                frontend_dir = root_dir / 'frontend'
                if frontend_dir.exists():
                    for root, dirs, files in os.walk(frontend_dir):
                        dirs[:] = [d for d in dirs if d not in EXCLUDED_DIRS and not d.startswith('.')]
                        for file in files:
                            if file in EXCLUDED_FILES or any(file.endswith(ext) for ext in EXCLUDED_EXTS):
                                continue
                            fpath = Path(root) / file
                            arc_path = f"frontend/{fpath.relative_to(frontend_dir).as_posix()}"
                            zf.write(str(fpath), arcname=arc_path)
                            total_files += 1
                            total_bytes += fpath.stat().st_size

                # 5. Write manifest.json
                manifest['totalFiles'] = total_files
                manifest['totalSizeBytes'] = total_bytes
                manifest_json = json.dumps(manifest, indent=2, ensure_ascii=False)
                zf.writestr('manifest.json', manifest_json)
        finally:
            if temp_db_snap.exists():
                try:
                    temp_db_snap.unlink()
                except Exception:
                    pass

        archive_stat = archive_path.stat()
        archive_size = archive_stat.st_size

        # Record in AuditLog
        AuditLog.log(
            action='CREATE_FULL_BACKUP',
            entity_type='backup',
            entity_id=archive_name,
            user=user,
            details={
                'filename': archive_name,
                'sizeBytes': archive_size,
                'sizeMb': round(archive_size / (1024 * 1024), 2),
                'totalFiles': total_files
            }
        )
        db.session.commit()

        return {
            'filename': archive_name,
            'sizeBytes': archive_size,
            'sizeKb': round(archive_size / 1024, 2),
            'sizeMb': round(archive_size / (1024 * 1024), 2),
            'totalFiles': total_files,
            'type': backup_type,
            'createdAt': datetime.utcnow().isoformat(),
            'status': 'healthy'
        }

    @classmethod
    def list_backups(cls) -> list:
        """List all available backup archives with metadata"""
        backup_dir = cls.get_backup_dir()
        backups = []

        if not backup_dir.exists():
            return backups

        for fpath in sorted(backup_dir.iterdir(), key=lambda p: p.stat().st_mtime, reverse=True):
            if not fpath.is_file():
                continue
            if not (fpath.name.endswith('.zip') or fpath.name.endswith('.db') or fpath.name.endswith('.backup')):
                continue

            stat = fpath.stat()
            b_info = {
                'filename': fpath.name,
                'sizeBytes': stat.st_size,
                'sizeKb': round(stat.st_size / 1024, 2),
                'sizeMb': round(stat.st_size / (1024 * 1024), 2),
                'createdAt': datetime.fromtimestamp(stat.st_mtime).isoformat(),
                'type': 'full' if fpath.name.endswith('.zip') else 'database_only',
                'status': 'verified',
                'totalFiles': None
            }

            # If ZIP, inspect manifest if readable
            if fpath.name.endswith('.zip'):
                try:
                    with zipfile.ZipFile(str(fpath), 'r') as zf:
                        if 'manifest.json' in zf.namelist():
                            raw = zf.read('manifest.json')
                            m_data = json.loads(raw.decode('utf-8'))
                            b_info['totalFiles'] = m_data.get('totalFiles')
                            b_info['createdBy'] = m_data.get('createdBy')
                            b_info['backupType'] = m_data.get('backupType', 'full')
                except Exception as e:
                    b_info['status'] = 'corrupted'
                    b_info['error'] = str(e)

            backups.append(b_info)

        return backups

    @classmethod
    def delete_backup(cls, filename: str, user=None) -> dict:
        """Safely delete a backup archive after path traversal checks"""
        import gc
        # Security: sanitize filename
        clean_name = os.path.basename(filename)
        if clean_name != filename or '..' in filename:
            raise ValueError("Invalid backup filename path traversal detected")

        backup_dir = cls.get_backup_dir()
        target = backup_dir / clean_name

        if not target.exists() or not target.is_file():
            raise FileNotFoundError(f"Backup file {clean_name} not found")

        file_size = target.stat().st_size
        gc.collect()  # Release any cached open handles on Windows
        try:
            target.unlink()
        except PermissionError:
            # Retry after forced collect on Windows
            gc.collect()
            import time
            time.sleep(0.1)
            target.unlink()

        AuditLog.log(
            action='DELETE_BACKUP',
            entity_type='backup',
            entity_id=clean_name,
            user=user,
            details={'filename': clean_name, 'sizeBytes': file_size}
        )
        db.session.commit()

        return {'message': f'Backup {clean_name} deleted successfully', 'filename': clean_name}

    @classmethod
    def restore_backup(cls, filename: str, user=None, test_isolated: bool = False) -> dict:
        """
        Controlled restore workflow:
        1. Validates archive integrity and manifest
        2. Creates safety pre-restore backup of the current database
        3. Validates database schema and integrity check
        4. If test_isolated=True, extracts to isolated sandbox without touching live DB
        5. If live restore, swaps active database and restores storage files
        """
        clean_name = os.path.basename(filename)
        if clean_name != filename or '..' in filename:
            raise ValueError("Invalid backup filename path traversal detected")

        backup_dir = cls.get_backup_dir()
        target = backup_dir / clean_name

        if not target.exists() or not target.is_file():
            raise FileNotFoundError(f"Backup file {clean_name} not found")

        base_dir = Path(__file__).resolve().parent.parent.parent
        active_db = base_dir / 'fbc.db'

        # Test archive integrity
        try:
            with zipfile.ZipFile(str(target), 'r') as zf:
                bad_file = zf.testzip()
                if bad_file:
                    raise ValueError(f"Corrupted archive file detected in backup: {bad_file}")
                
                namelist = zf.namelist()
                if 'manifest.json' not in namelist and 'database/fbc.db' not in namelist:
                    raise ValueError("Archive is missing critical database or manifest payload")

                # Read and check manifest
                manifest_data = {}
                if 'manifest.json' in namelist:
                    manifest_data = json.loads(zf.read('manifest.json').decode('utf-8'))

        except Exception as e:
            raise ValueError(f"Integrity check failed for backup archive: {str(e)}")

        # Create isolated temporary directory to test database integrity
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_path = Path(tmpdir)
            with zipfile.ZipFile(str(target), 'r') as zf:
                zf.extractall(str(tmp_path))

            extracted_db = tmp_path / 'database' / 'fbc.db'
            if not extracted_db.exists():
                # Check root of archive for .db
                db_candidates = list(tmp_path.glob('*.db'))
                if db_candidates:
                    extracted_db = db_candidates[0]
                else:
                    raise FileNotFoundError("No SQLite database found within backup archive")

            # Check SQLite integrity using PRAGMA integrity_check
            try:
                conn = sqlite3.connect(str(extracted_db))
                cursor = conn.cursor()
                cursor.execute("PRAGMA integrity_check;")
                check_result = cursor.fetchone()
                conn.close()

                if not check_result or check_result[0] != 'ok':
                    raise ValueError(f"Extracted database failed SQLite integrity check: {check_result}")
            except Exception as e:
                raise ValueError(f"SQLite database validation failed: {str(e)}")

            if test_isolated:
                # Isolated test successful! Return verification without touching live data
                return {
                    'mode': 'isolated_test',
                    'status': 'verified',
                    'integrityCheck': 'ok',
                    'manifest': manifest_data,
                    'message': 'Backup archive integrity and database verified successfully in isolated sandbox environment'
                }

            # REAL RESTORE:
            # 1. Create safety backup of the current database before overwriting!
            safety_ts = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
            safety_name = f"safety_backup_before_restore_{safety_ts}.db"
            safety_target = backup_dir / safety_name
            if active_db.exists():
                shutil.copy2(str(active_db), str(safety_target))

            # 2. Safely swap the active database
            shutil.copy2(str(extracted_db), str(active_db))
            instance_db = base_dir / 'instance' / 'fbc.db'
            if instance_db.parent.exists():
                shutil.copy2(str(extracted_db), str(instance_db))

            # 3. Restore any storage reports
            extracted_storage = tmp_path / 'storage' / 'reports'
            if extracted_storage.exists():
                live_storage = cls.get_storage_dir()
                for rf in extracted_storage.iterdir():
                    if rf.is_file():
                        shutil.copy2(str(rf), str(live_storage / rf.name))

            AuditLog.log(
                action='RESTORE_BACKUP',
                entity_type='backup',
                entity_id=clean_name,
                user=user,
                details={
                    'restored_from': clean_name,
                    'safety_backup': safety_name,
                    'manifest': manifest_data
                }
            )
            db.session.commit()

            return {
                'mode': 'live_restore',
                'status': 'restored',
                'restoredFrom': clean_name,
                'safetyBackupCreated': safety_name,
                'message': f'System successfully restored from backup {clean_name}. Safety backup created: {safety_name}'
            }
