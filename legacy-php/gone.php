<?php
http_response_code(404);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#f6f8f3">
    <title>Page not found — Farm to Home</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
    <link rel="stylesheet" href="modern-ui.css">
</head>
<body class="not-found-page">
<main class="container" style="min-height:100vh;display:grid;place-items:center;text-align:center">
    <section style="width:min(620px,100%);padding:clamp(30px,7vw,64px);border:1px solid var(--line);border-radius:24px;background:white;box-shadow:var(--shadow)">
        <span class="eyebrow"><i class="fa-solid fa-seedling"></i> Farm to Home</span>
        <h1 style="margin:14px 0 10px;font-size:clamp(34px,7vw,52px);letter-spacing:-2px">Page not found</h1>
        <p style="margin:0 0 24px;color:var(--muted)">The page you’re looking for may have moved or is no longer available.</p>
        <a class="btn btn-primary" href="Front_page.php"><i class="fa-solid fa-house"></i> Return home</a>
    </section>
</main>
</body>
</html>
