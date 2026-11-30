import sqlite3
from pathlib import Path
from datetime import datetime

DB_PATH = Path(__file__).resolve().parent / "fbc.db"

def run_migration():
    if not DB_PATH.exists():
        print(f"Database not found at {DB_PATH}")
        return

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    columns_to_add = [
        # Table, Column, SQL Type, Default
        ("business_sectors", "show_in_registration", "BOOLEAN DEFAULT 1"),
        ("business_sectors", "updated_at", "TIMESTAMP"),
        ("assessment_sections", "is_active", "BOOLEAN DEFAULT 1"),
        ("assessment_sections", "created_at", "TIMESTAMP"),
        ("assessment_sections", "updated_at", "TIMESTAMP"),
        ("assessment_questions", "options_json", "TEXT"),
        ("assessment_questions", "status_options_enabled", "BOOLEAN DEFAULT 1"),
        ("assessment_questions", "created_at", "TIMESTAMP"),
        ("assessment_questions", "updated_at", "TIMESTAMP"),
        ("assessment_answers", "answer_status", "VARCHAR(30)"),
        ("assessment_answers", "question_version", "INTEGER DEFAULT 1"),
        ("assessment_answers", "created_at", "TIMESTAMP")
    ]

    for table, col_name, col_def in columns_to_add:
        # Check if column already exists
        cursor.execute(f"PRAGMA table_info({table})")
        existing_cols = [row[1] for row in cursor.fetchall()]
        if col_name not in existing_cols:
            try:
                cursor.execute(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}")
                print(f"[OK] Added column '{col_name}' to '{table}'")
            except Exception as e:
                print(f"[ERROR] Adding '{col_name}' to '{table}': {e}")
        else:
            print(f"[SKIP] Column '{col_name}' already exists in '{table}'")

    # Migrate existing response_state to answer_status if answer_status is null
    try:
        cursor.execute("""
            UPDATE assessment_answers 
            SET answer_status = UPPER(response_state) 
            WHERE (answer_status IS NULL OR answer_status = '') AND response_state IS NOT NULL
        """)
        # Normalize zero to ZERO, confirmed to CONFIRMED, etc.
        cursor.execute("UPDATE assessment_answers SET answer_status = 'ZERO' WHERE answer_status = 'ZERO' OR answer_status = 'zero'")
        cursor.execute("UPDATE assessment_answers SET answer_status = 'CONFIRMED' WHERE answer_status = 'CONFIRMED' OR answer_status = 'confirmed'")
        cursor.execute("UPDATE assessment_answers SET answer_status = 'ESTIMATED' WHERE answer_status = 'ESTIMATED' OR answer_status = 'estimated'")
        cursor.execute("UPDATE assessment_answers SET answer_status = 'UNAVAILABLE' WHERE answer_status = 'UNAVAILABLE' OR answer_status = 'unavailable'")
        cursor.execute("UPDATE assessment_answers SET answer_status = 'NOT_APPLICABLE' WHERE answer_status = 'NOT_APPLICABLE' OR answer_status = 'not_applicable'")
        print("[OK] Synced and normalized existing answer_status records")
    except Exception as e:
        print(f"[NOTE] Answer status sync: {e}")

    conn.commit()
    conn.close()
    print("[SUCCESS] Safe migration completed without data loss.")

if __name__ == "__main__":
    run_migration()
