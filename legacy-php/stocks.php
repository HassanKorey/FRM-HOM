<?php
include __DIR__ . '/connections.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (!isset($_SESSION['user_email'])) {
    header('Location: Account_create_log.php');
    exit;
}

$statement = $conn->prepare('SELECT full_name, email FROM registered WHERE email = ? LIMIT 1');
$statement->bind_param('s', $_SESSION['user_email']);
$statement->execute();
$result = $statement->get_result();
$user = $result->fetch_assoc();

if (!$user) {
    session_destroy();
    header('Location: Account_create_log.php');
    exit;
}

$statement->close();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Browse fresh farm products at Farm to Home.">
    <title>Products — Farm to Home</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
    <link rel="stylesheet" href="modern-ui.css">
</head>
<body class="products-page">
<header class="site-header">
    <nav class="navbar container" aria-label="Main navigation">
        <a class="brand" href="Front_page.php" aria-label="Farm to Home home"><span class="brand-mark"><i class="fa-solid fa-leaf"></i></span><span><strong>Farm</strong> to Home</span></a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-links" aria-label="Open navigation"><i class="fa-solid fa-bars"></i></button>
        <div class="nav-links" id="nav-links"><a href="Front_page.php">Home</a><a class="active" href="stocks.php">Products</a><a href="Front_page.php#categories">Categories</a><a href="Front_page.php#about">About</a></div>
        <div class="nav-actions"><span class="account-chip"><i class="fa-solid fa-user"></i><?= htmlspecialchars($user['full_name']) ?></span><a class="btn btn-primary" href="Front_page.php"><i class="fa-solid fa-house"></i> Home</a></div>
    </nav>
</header>
<main>
    <section class="catalog-hero"><div class="container catalog-hero-grid"><div><span class="eyebrow"><i class="fa-solid fa-basket-shopping"></i> Fresh marketplace</span><h1>Farm-fresh products</h1><p>Good morning, <?= htmlspecialchars($user['full_name']) ?>. Find fresh produce for your next meal.</p></div><div class="catalog-summary"><span><strong>Fresh</strong><small>Daily selection</small></span><span><strong>Fast</strong><small>Quick delivery</small></span></div></div></section>
    <section class="catalog-section"><div class="container">
        <?php
        $products = [
            ['Fresh potato','images/potatto 2.jpg','Vegetables'], ['Sweet onion','images/onion in basket.jpg','Vegetables'], ['Fresh yam','images/ysm.jpg','Tubers'], ['Fresh pepper','images/rgb colored pepper.jpg','Vegetables'], ['Red potato','images/potatto 1.jpg','Vegetables'], ['Neat beans','images/beans.jpg','Grains'], ['Premium rice','images/rice.jpg','Grains'], ['Rodo pepper','images/rodo pepper.webp','Vegetables'], ['Fresh mango','images/mango 1.jpeg','Fruits'], ['Sweet orange','images/orange 2.webp','Fruits'], ['Coconut','images/COCONUT.jpg','Fruits'], ['Ripe banana','images/banana 2.jpg','Fruits'], ['Cassava','images/cassava (2).jpg','Tubers'], ['Fresh apple','images/apple 2.jpg','Fruits'], ['Healthy cow','images/cow 1.jpeg','Livestock'], ['Whole chicken','images/chicken 1.jpg','Poultry'], ['Ram','images/ram 2.jpg','Livestock'], ['Cucumber','images/cucumber.jpeg','Vegetables'], ['Fresh corn','images/corn 1.jpg','Grains'], ['Garden corn','images/corn 3.jpeg','Grains'], ['Pack of eggs','images/pack of egg.webp','Poultry'], ['Pineapple','images/pineapple.webp','Fruits'], ['Turkey','images/turkey 1.webp','Poultry'], ['Watermelon','images/watermelon 2.webp','Fruits'], ['Tomatoes','images/tomato.jpg','Vegetables'], ['Dates','images/date 1.jpeg','Fruits']
        ];
        ?>
        <div class="catalog-toolbar"><label class="search-box" for="product-search"><i class="fa-solid fa-magnifying-glass"></i><input id="product-search" type="search" placeholder="Search products" autocomplete="off"></label><div class="filter-buttons" aria-label="Filter products"><button class="filter-button active" type="button" data-filter="All">All</button><button class="filter-button" type="button" data-filter="Vegetables">Vegetables</button><button class="filter-button" type="button" data-filter="Fruits">Fruits</button><button class="filter-button" type="button" data-filter="Grains">Grains</button><button class="filter-button" type="button" data-filter="Poultry">Poultry</button></div></div>
        <div class="catalog-grid" id="catalog-grid"><?php foreach ($products as $product): ?><article class="catalog-card" data-name="<?= htmlspecialchars(strtolower($product[0])) ?>" data-category="<?= htmlspecialchars($product[2]) ?>"><a class="catalog-image" href="<?= htmlspecialchars($product[1]) ?>"><img src="<?= htmlspecialchars($product[1]) ?>" alt="<?= htmlspecialchars($product[0]) ?>" loading="lazy"><span class="category-badge"><i class="fa-solid fa-seedling"></i><?= htmlspecialchars($product[2]) ?></span></a><div class="catalog-card-info"><div><h2><?= htmlspecialchars($product[0]) ?></h2><p><i class="fa-solid fa-location-dot"></i> Sourced locally</p></div><button class="cart-button" type="button" aria-label="Add <?= htmlspecialchars($product[0]) ?> to cart" title="Add to cart"><i class="fa-solid fa-plus"></i></button></div></article><?php endforeach; ?></div>
        <div class="no-results" id="no-results" hidden><i class="fa-solid fa-magnifying-glass"></i><h2>No products found</h2><p>Try another name or category.</p></div>
    </div></section>
</main>
<footer class="site-footer"><div class="container footer-bottom"><p>&copy; <?= date('Y') ?> Farm to Home. Fresh produce, carefully delivered.</p></div></footer>
<script>
const toggle=document.querySelector('.nav-toggle'),navLinks=document.querySelector('.nav-links');toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));navLinks.classList.toggle('open');});
const search=document.querySelector('#product-search'),filterButtons=document.querySelectorAll('.filter-button'),cards=document.querySelectorAll('.catalog-card'),noResults=document.querySelector('#no-results');let activeFilter='All';
function filterProducts(){const term=search.value.trim().toLowerCase();let visible=0;cards.forEach(card=>{const show=card.dataset.name.includes(term)&&(activeFilter==='All'||card.dataset.category===activeFilter);card.hidden=!show;if(show)visible++;});noResults.hidden=visible!==0;}search.addEventListener('input',filterProducts);
filterButtons.forEach(button=>button.addEventListener('click',()=>{filterButtons.forEach(item=>item.classList.remove('active'));button.classList.add('active');activeFilter=button.dataset.filter;filterProducts();}));
document.querySelectorAll('.cart-button').forEach(button=>button.addEventListener('click',()=>{button.classList.toggle('added');button.innerHTML=button.classList.contains('added')?' <i class="fa-solid fa-check"></i>':'<i class="fa-solid fa-plus"></i>';button.setAttribute('aria-pressed',String(button.classList.contains('added')));}));
</script>
</body>
</html>
