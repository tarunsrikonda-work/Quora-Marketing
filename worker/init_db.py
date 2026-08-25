from worker.database import DB_PATH, initialize_database


if __name__ == "__main__":
    initialize_database()
    print(f"Initialized SQLite database at {DB_PATH}")
