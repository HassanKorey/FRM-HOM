# Farm to Home (legacy PHP prototype)

> **Read-only reference.** This is the original PHP site, kept for history. The new
> FarmToHome app is the Next.js frontend in `frontend/` with the backend in `backend/`;
> see the root `README.md`. Do not extend this folder (see `docs/PLAN.md`, decision D2).

Farm to Home is a PHP marketplace that connects farmers and consumers, helping promote fair pricing and reduce deterioration of farm produce.

## Features

- Create and log in to customer accounts
- Browse a searchable, filterable product catalog
- View fresh produce and livestock categories
- Responsive desktop and mobile interface
- Password hashing and prepared database statements
- Database credentials supplied through environment variables

## Requirements

- PHP 8.1 or newer
- MySQL or MariaDB
- PHP MySQLi extension
- A local web server such as Apache or Nginx

## Setup

1. Clone the repository:

```bash
git clone https://github.com/kunmasin/FRM-HOM.git
cd FRM-HOM
```

2. Create a MySQL database and a `registered` table suitable for the fields used by the application:

```sql
CREATE DATABASE farm_to_home;
USE farm_to_home;

CREATE TABLE registered (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    pass_word VARCHAR(255) NOT NULL,
    nationality VARCHAR(80) NOT NULL,
    phoneno VARCHAR(40) NOT NULL,
    gender VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

3. Configure environment variables:

```bash
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=farm_to_home
```

4. Serve this folder with PHP (from the repository root):

```bash
php -S localhost:8000 -t legacy-php
```

5. Open `http://localhost:8000/Front_page.php`.

## Security notes

- Authentication uses PHP sessions and password hashing.
- Database queries use MySQLi prepared statements.
- Do not commit database credentials or expose sensitive server errors.
- Review and rotate credentials if they have been reused from a previous deployment.

## Project structure

- `Front_page.php` — landing page
- `Acoount_create.php` — account registration
- `Account_create_log.php` — account login
- `stocks.php` — product catalog
- `connections.php` — shared database connection
- `modern-ui.css` — shared responsive styles

## License

No license has been specified for this project.
